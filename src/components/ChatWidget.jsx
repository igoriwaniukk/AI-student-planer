import { Fragment, useEffect, useRef, useState } from 'react';
import { useChat } from '../hooks/useChat';
import { buildChatContext, OPEN_CHAT_EVENT, CLOSE_CHAT_EVENT, DOG_ASK_EVENT } from '../lib/chatContext';
import { upcomingExams, hm, toMinutes, checkBlockConflict, taskShortLabel, daysPill, planFor, localDateKey } from '../lib/plannerLogic';
import { NUM_TODAY, REFERENCE_DAY } from '../lib/plannerData';
import { VALUE_KEY, DAY_KEY } from '../lib/i18n';
import { useLang } from '../lib/useLang';
import { AppShellPortal, BackButton, Chip } from './ui';
import { PugImg, PugLive } from './PugMascot';
import { openPaywall } from '../lib/premium';
import { showAdded, taskItem, examItem, weekItem, whenLabel } from '../lib/addedFx';
import Dog2D from './pugWorld/Dog2D';
import { activeEvent } from '../lib/pugWorld/logic';
import { DOG_BY_ID } from '../lib/pugWorld/catalog.js';
import { DogAskPanel } from './DogAsk';

// What the dog's quick-add box may add by itself, without the confirm card
// (anything else goes to the chat to be confirmed there).
const AUTO_ACTIONS = new Set(['add_task', 'add_exam', 'add_recurring_activity']);

// Claude's replies use light Markdown (bold, line breaks) — render that
// instead of showing literal "**...**" and losing paragraph breaks.
function renderMarkdownLite(text) {
  return text.split('\n').map((line, i, arr) => (
    <span key={i}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={j}>{part.slice(2, -2)}</strong> : part
      )}
      {i < arr.length - 1 && <br />}
    </span>
  ));
}

function initialsOf(name) {
  const parts = (name || 'Ty').trim().split(/\s+/);
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

const HELLO_OFF_KEY = 'sp_pugHelloOffDate';
const HELLO_EVERY_MS = 3 * 60 * 1000;
const HELLO_SHOW_MS = 4500;
// Screens with the tab bar (same set as TAB_SCREENS in App.jsx).
const TAB_SCREENS = new Set(['home', 'calendar', 'tasks', 'profile', 'pets', 'missions', 'event']);

function Avatar({ role, studentName }) {
  if (role !== 'user') {
    return <div style={{ flex: 'none', borderRadius: '50%', boxShadow: '0 0 0 1.5px rgba(139,109,255,.55)' }}><PugImg size={26} /></div>;
  }
  return (
    <div
      style={{
        width: 26, height: 26, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 10.5, fontWeight: 700, background: 'linear-gradient(150deg,#8b6dff,#6d4dff)', color: '#fff',
      }}
    >
      {initialsOf(studentName)}
    </div>
  );
}

function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function helloOffToday() {
  try { return localStorage.getItem(HELLO_OFF_KEY) === todayKey(); } catch { return false; }
}

// Turns a Claude tool-use proposal into a human-readable summary and
// the planner call that actually applies it, once the student confirms.
function describeAction(action, planner, deps, t) {
  const { name, args } = action;
  const subj = (s) => t(VALUE_KEY[s]) || s;
  const day = (d) => t(DAY_KEY[d]) || d;
  if (name === 'add_exam') {
    const label = subj(args.subject) + (args.title ? ' — ' + args.title : '');
    return {
      summary: t('chat.actionAddExam', { label, when: daysPill(t, args.daysUntil).toLowerCase(), grade: subj(args.grade), importance: subj(args.importance), time: hm(args.studyMinutes) }),
      confirmedSummary: t('chat.actionAddExamDone', { label, when: daysPill(t, args.daysUntil).toLowerCase() }),
      run: () => {
        planner.addCustomExam(args);
        return examItem({ subject: args.subject, title: args.title, day: NUM_TODAY + (args.daysUntil || 0) });
      },
    };
  }
  if (name === 'add_task') {
    const when = whenLabel(NUM_TODAY + (Number.isInteger(args.daysUntil) && args.daysUntil >= 0 ? args.daysUntil : 0), true);
    return {
      summary: t('chat.actionAddTask', { title: args.title, when }),
      confirmedSummary: t('chat.actionAddTaskDone', { title: args.title, when }),
      run: () => taskItem(planner.addTask(args)),
    };
  }
  if (name === 'update_exam_goal') {
    const exam = upcomingExams(planner.state).find((e) => e.id === args.examId);
    const label = exam ? subj(exam.subject) + (exam.title ? ' — ' + subj(exam.title) : '') : args.examId;
    const changes = [];
    if (args.grade) changes.push(t('chat.changeGrade', { grade: subj(args.grade) }));
    if (args.importance) changes.push(t('chat.changeImportance', { importance: subj(args.importance) }));
    if (args.studyMinutes != null) changes.push(t('chat.changeStudyTime', { time: hm(args.studyMinutes) }));
    return {
      summary: t('chat.actionUpdateGoal', { label, changes: changes.join(', ') }),
      confirmedSummary: t('chat.actionUpdateGoalDone', { label }),
      run: () => {
        if (args.grade) planner.setExamGrade(args.examId, args.grade);
        if (args.importance) planner.setExamImportance(args.examId, args.importance);
        if (args.studyMinutes != null) planner.setExamStudyMinutes(args.examId, args.studyMinutes);
      },
    };
  }
  if (name === 'complete_session') {
    const d = planner.def(args.sessionId);
    const label = d ? taskShortLabel(t, d) : args.sessionId;
    return {
      summary: t('chat.actionComplete', { label, time: args.actualMinutes != null ? ' (' + hm(args.actualMinutes) + ')' : '' }),
      confirmedSummary: t('chat.actionCompleteDone', { label }),
      run: () => planner.completeSession(args.sessionId, args.actualMinutes ?? undefined),
    };
  }
  if (name === 'reschedule_session') {
    const d = planner.def(args.sessionId);
    const label = d ? taskShortLabel(t, d) : args.sessionId;
    const startMin = toMinutes(args.newStart);
    // The plan (today's or tomorrow's) that has this session; today's otherwise.
    const planDay = [NUM_TODAY, REFERENCE_DAY].find((day) => planFor(planner.state, day)?.[args.sessionId]) ?? NUM_TODAY;
    const sched = planFor(planner.state, planDay) || {};
    const dur = (sched[args.sessionId] || {}).dur || d?.dur || 30;
    const conflict = checkBlockConflict(args.sessionId, startMin, dur, sched, planner.def, planner.constraintsFor(planDay));
    const conflictText = conflict ? t(conflict.key, { ...conflict.vars, subject: conflict.vars?.subject ? subj(conflict.vars.subject) : '' }) : '';
    return {
      summary: t('chat.actionReschedule', { label, time: args.newStart }),
      confirmedSummary: conflict ? t('chat.actionRescheduleFailed', { label, reason: conflictText }) : t('chat.actionRescheduleDone', { label, time: args.newStart }),
      run: () => {
        if (conflict) return;
        planner.update((s) => ({
          plans: { ...s.plans, [planDay]: { ...(planFor(s, planDay) || {}), [args.sessionId]: { start: startMin, dur } } },
          durOverride: { ...s.durOverride, [args.sessionId]: dur },
        }));
      },
    };
  }
  if (name === 'add_recurring_activity') {
    return {
      summary: t('chat.actionAddRecurring', { name: args.name, day: day(args.day), start: args.start, min: args.durationMinutes }),
      confirmedSummary: t('chat.actionAddRecurringDone', { name: args.name, day: day(args.day), start: args.start }),
      run: () => {
        // Functional, so several added at once don't overwrite each other.
        deps.setRecurringActivities((prev) => (prev || []).concat({ id: Date.now() + Math.floor(Math.random() * 1000), name: args.name, day: args.day, start: args.start, dur: args.durationMinutes }));
        const end = toMinutes(args.start) + (args.durationMinutes || 0);
        return weekItem({ name: args.name, day: args.day, start: args.start, end: args.durationMinutes ? String(Math.floor(end / 60) % 24).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0') : null });
      },
    };
  }
  return null;
}

// One card for everything AI Pulgo proposes in a reply (several things
// from one message are confirmed together).
function ActionConfirmCard({ actions, planner, deps, onResolve }) {
  const { t } = useLang();
  const described = actions.map((a) => describeAction(a, planner, deps, t)).filter(Boolean);
  if (!described.length) return null;
  const many = described.length > 1;
  return (
    <div style={{ padding: 14, borderRadius: 16, background: 'rgba(124,92,255,.1)', border: '1.5px solid rgba(124,92,255,.4)', animation: 'fadeUp .25s ease both' }}>
      <div style={{ fontSize: 11, fontWeight: 750, letterSpacing: '.06em', color: '#c9baff', marginBottom: 7 }}>{t('chat.aiProposes')}</div>
      {described.map((d, i) => (
        <div key={i} style={{ display: 'flex', gap: 7, fontSize: 13, lineHeight: 1.5, color: '#f4f4f7', marginTop: i ? 6 : 0 }}>
          {many && <span style={{ color: '#a58cff', fontWeight: 800, flex: 'none' }}>{i + 1}.</span>}
          <span>{d.summary}</span>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 9, marginTop: 13 }}>
        <div
          onClick={() => onResolve(false)}
          style={{ flex: 1, height: 40, borderRadius: 12, background: 'rgba(255,255,255,.055)', border: '1px solid rgba(255,255,255,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 650, cursor: 'pointer' }}
        >
          {t('chat.cancel')}
        </div>
        <div
          onClick={() => onResolve(true, described)}
          style={{ flex: 1.3, height: 40, borderRadius: 12, background: 'linear-gradient(155deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
        >
          {many ? t('chat.confirmAll') : t('chat.confirm')}
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, alignSelf: 'flex-start', animation: 'fadeUp .25s ease both' }}>
      <Avatar role="assistant" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '12px 14px', borderRadius: '4px 16px 16px 16px', background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)' }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#8a8a99', animation: 'typingBounce 1.1s ease-in-out infinite', animationDelay: i * 0.15 + 's' }} />
        ))}
      </div>
    </div>
  );
}

// The part of the screen the keyboard leaves free. On iPhones the page keeps
// its full height and the keyboard slides over it, so the chat page sizes
// itself to this instead and its message box stays above the keyboard.
function useVisibleArea(active) {
  const [area, setArea] = useState(null);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!active || !vv) return undefined;
    const update = () => setArea({ top: vv.offsetTop, height: vv.height, keyboard: window.innerHeight - vv.height > 120 });
    const first = requestAnimationFrame(update);
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => { cancelAnimationFrame(first); vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update); };
  }, [active]);
  return active ? area : null;
}

// Copies text, also inside the iPhone app's web view where the clipboard
// API can be missing.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

const FLAG_ICON = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 21V4m0 0h12l-2 4 2 4H4" /></svg>;
const COPY_ICON = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>;

function ActionPill({ icon, label, onClick }) {
  return (
    <div
      role="button"
      onClick={onClick}
      style={{ height: 28, padding: '0 10px', borderRadius: 14, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#a9a9b8', cursor: 'pointer' }}
    >
      {icon}{label}
    </div>
  );
}

// Under every AI answer: Copy, and Report (or "Reported" once it's sent).
function MessageActions({ message, onReport }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);
  const canReport = !message.local && !message.limit;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: -6, paddingLeft: 34 }}>
      {message.reported ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#f5a524' }}>{FLAG_ICON}{t('chat.reported')}</div>
      ) : (
        <>
          <ActionPill icon={COPY_ICON} label={copied ? t('chat.copied') : t('chat.copy')} onClick={async () => setCopied(await copyText(message.content))} />
          {canReport && <ActionPill icon={FLAG_ICON} label={t('chat.report')} onClick={onReport} />}
        </>
      )}
    </div>
  );
}

const REPORT_OPTIONS = [
  { reason: 'harmful', icon: '⚠️', key: 'chat.reportHarmful' },
  { reason: 'wrong', icon: '❌', key: 'chat.reportWrong' },
  { reason: 'other', icon: '💬', key: 'chat.reportOther' },
];

function ReportSheet({ onPick, onClose }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function pick(reason) {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const ok = await onPick(reason);
    setBusy(false);
    if (ok) onClose();
    else setFailed(true);
  }
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 90 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(4,4,8,.6)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, borderRadius: '28px 28px 0 0', background: '#14121c', borderTop: '1px solid rgba(255,255,255,.1)', padding: '12px 18px calc(var(--safe-bottom) + 18px)', animation: 'fadeUp .25s ease both' }}>
        <div style={{ width: 38, height: 5, borderRadius: 3, background: 'rgba(255,255,255,.18)', margin: '0 auto 16px' }} />
        <div style={{ fontSize: 18, fontWeight: 800 }}>{t('chat.reportTitle')}</div>
        <div style={{ fontSize: 13, color: '#a9a9b8', marginTop: 5, lineHeight: 1.45 }}>{t('chat.reportDesc')}</div>
        {REPORT_OPTIONS.map((o) => (
          <div
            key={o.reason}
            role="button"
            onClick={() => pick(o.reason)}
            style={{ height: 54, borderRadius: 15, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.09)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', fontSize: 15, fontWeight: 600, marginTop: 9, cursor: 'pointer', opacity: busy ? 0.5 : 1 }}
          >
            <span>{o.icon}</span>{t(o.key)}
          </div>
        ))}
        {failed && <div style={{ marginTop: 12, fontSize: 12.5, color: '#f7c46c', textAlign: 'center' }}>{t('chat.reportFailed')}</div>}
        <div role="button" onClick={onClose} style={{ textAlign: 'center', fontSize: 14, color: '#a9a9b8', marginTop: 16, padding: 6, cursor: 'pointer' }}>{t('chat.cancel')}</div>
      </div>
    </div>
  );
}

export default function ChatWidget({ planner, weeklyCapacity, profileDefaults, studyHistory, studentName, recurringActivities, setRecurringActivities, raised = false, pw = null, onAddTask, onAddExam, onAddActivity }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const { messages, sending, error, send, actions, clearAction, appendAssistantMessage, clearChat, reportMessage } = useChat();
  const [reporting, setReporting] = useState(null);
  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const deps = { recurringActivities, setRecurringActivities };
  // The bubble above the dog (tap the dog in the corner) and whether the
  // dog is adding what was typed there.
  const [ask, setAsk] = useState(false);
  const [askBusy, setAskBusy] = useState(false);
  const [askTyping, setAskTyping] = useState(false);
  const area = useVisibleArea(open || ask);
  // Typing in the message box means the keyboard is up. (Inside the iPhone
  // app the page itself shrinks with the keyboard, so sizes alone can't
  // tell.) Then the home-bar room below the box isn't needed.
  const [typing, setTyping] = useState(false);
  const keyboardOpen = typing || !!area?.keyboard;

  // Newest message in view: on open, on every new message, and when the
  // keyboard opens and the page gets shorter. Scrolls only the chat itself,
  // never the page behind it.
  useEffect(() => {
    const el = scrollRef.current;
    if (open && el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, sending, error, actions, open, area?.height]);

  function handleSend(text) {
    const toSend = text ?? input;
    if (!toSend.trim() || sending) return;
    const context = buildChatContext({ state: planner.state, weeklyCapacity, profileDefaults, studyHistory, aboutMe: planner.aboutMe });
    send(toSend, context);
    setInput('');
  }

  // Runs everything confirmed; whatever got added (tasks, exams, weekly
  // activities) then shows on the "Added!" stamp screen.
  function runConfirmed(list, described) {
    const added = described.map((d) => d.run()).filter((x) => x && x.kind);
    appendAssistantMessage(described.map((d) => d.confirmedSummary).join('\n'));
    // An exam among them earns the dog game's exam chest (once a day).
    const exam = list.find((a) => a.name === 'add_exam' && a.args?.daysUntil >= 1);
    if (added.length) showAdded(added, exam ? { earn: { kind: 'exam', daysUntil: exam.args.daysUntil } } : {});
  }

  // The dog's quick-add box: the AI turns the text into things to add and
  // they're added right away ("Added!" screen). If it only answers (asks
  // something back, or wants to change something else), the chat opens
  // with that answer.
  async function quickAsk(text) {
    if (!text.trim() || sending || askBusy) return;
    setAsk(true);
    setAskBusy(true);
    const context = { ...buildChatContext({ state: planner.state, weeklyCapacity, profileDefaults, studyHistory, aboutMe: planner.aboutMe }), quickAdd: true };
    const r = await send(text, context);
    setAskBusy(false);
    setAsk(false);
    const list = r?.actions || [];
    const described = list.map((a) => describeAction(a, planner, deps, t)).filter(Boolean);
    if (list.length && described.length === list.length && list.every((a) => AUTO_ACTIONS.has(a.name))) {
      clearAction();
      runConfirmed(list, described);
    } else {
      openChat();
    }
  }

  function handleResolveAction(confirmed, described) {
    if (confirmed && described?.length) {
      runConfirmed(actions, described);
    } else {
      appendAssistantMessage(t('chat.cancelledMessage'));
    }
    clearAction();
  }

  // Rescue is a long, dense form ending in a sticky footer button — between
  // that footer and the FAB's own fixed footprint there's no vertical room
  // left for whatever naturally lands there (energy picker, time chips)
  // without covering one or the other. Simplest reliable fix: park the FAB
  // off-screen for this one screen rather than fight the layout with it.
  // My dogs (the dog game) is a page of its own: the button would only
  // cover its cards there.
  const fabHidden = ['rescue', 'pets', 'event'].includes(planner.state.screen) && !open;
  // Once the dog game has started, your main dog stands there instead of
  // the round pug, and tapping it opens the quick-add bubble.
  const dogId = pw?.enabled && pw.started ? pw.state.favorite : null;
  // During a holiday event it wears a free festive hat (Santa hat at
  // Christmas, party hat at New Year) unless it already wears a hat.
  const festive = activeEvent(localDateKey())?.theme;
  const dogWorn = dogId ? pw.state.outfits.worn[dogId] || {} : {};
  const companionWorn = festive && !dogWorn.head && !DOG_BY_ID[dogId]?.costume ? { ...dogWorn, head: festive === 'xmas' ? 'santahat' : 'partyhat' } : dogWorn;

  // Tab screens: just above the tab bar (higher while the running-task bar
  // shows). Every other screen has no tab bar but often a big button at the
  // bottom (sticky footers, Focus's Finish), so sit clear above that.
  const fabBottom = !TAB_SCREENS.has(planner.state.screen)
    ? 'calc(var(--safe-bottom) + 120px)'
    : raised ? 'calc(var(--tabbar-h) + 74px)' : 'calc(var(--tabbar-h) + 12px)';

  // "Hi! Ask me anything" bubble: once shortly after the app opens, then
  // every few minutes while on Home — never over an open chat, and not
  // again today once the student has actually opened the chat.
  const [hello, setHello] = useState(false);
  const [helloIdx, setHelloIdx] = useState(-1);
  const onHome = planner.state.screen === 'home';
  useEffect(() => {
    if (open || !onHome || helloOffToday()) return undefined;
    let hideTimer;
    const say = () => {
      if (helloOffToday()) return;
      setHelloIdx((i) => i + 1);
      setHello(true);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setHello(false), HELLO_SHOW_MS);
    };
    const first = setTimeout(say, 1500);
    const every = setInterval(say, HELLO_EVERY_MS);
    return () => { clearTimeout(first); clearInterval(every); clearTimeout(hideTimer); setHello(false); };
  }, [open, onHome]);

  function openChat() {
    try { localStorage.setItem(HELLO_OFF_KEY, todayKey()); } catch { /* storage blocked — the bubble just keeps its schedule */ }
    setHello(false);
    setOpen(true);
  }
  // Other screens open the chat by firing OPEN_CHAT_EVENT (Home's tip card),
  // and hand the dog something to add with DOG_ASK_EVENT (the + screen).
  useEffect(() => {
    const onOpen = () => { setAsk(false); openChat(); };
    const onClose = () => setOpen(false);
    const onAsk = (e) => quickAsk(e.detail?.text || '');
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    window.addEventListener(CLOSE_CHAT_EVENT, onClose);
    window.addEventListener(DOG_ASK_EVENT, onAsk);
    return () => { window.removeEventListener(OPEN_CHAT_EVENT, onOpen); window.removeEventListener(CLOSE_CHAT_EVENT, onClose); window.removeEventListener(DOG_ASK_EVENT, onAsk); };
  });
  // Above the keyboard while typing in the bubble (it slides over the page in
  // Safari), otherwise just above the dog.
  const keyboardGap = area?.keyboard ? Math.max(0, window.innerHeight - area.top - area.height) : 0;
  const askBottom = keyboardGap ? keyboardGap + 12 + 'px' : `calc(${fabBottom} + 86px)`;
  const closeAsk = (then) => { setAsk(false); then?.(); };
  const helloText = t('chat.pugHello' + (helloIdx % 3));

  return (
    <>
      {!fabHidden && hello && !open && (
        <div
          onClick={openChat}
          style={{
            position: 'absolute', right: 18, bottom: `calc(${fabBottom} + ${dogId ? 84 : 62}px)`, zIndex: 45, maxWidth: 200, padding: '9px 12px', borderRadius: '14px 14px 4px 14px',
            background: '#15112b', border: '1px solid rgba(139,109,255,.5)', boxShadow: '0 8px 22px rgba(0,0,0,.45)',
            fontSize: 12.5, fontWeight: 650, lineHeight: 1.35, color: '#e6dfff', cursor: 'pointer',
            animation: 'pugBubbleIn .28s cubic-bezier(.34,1.56,.64,1) both',
          }}
        >
          {helloText}
        </div>
      )}
      {ask && !open && (
        <DogAskPanel
          busy={askBusy}
          bottom={askBottom}
          onSubmit={quickAsk}
          onClose={() => setAsk(false)}
          onFocus={() => setAskTyping(true)}
          onBlur={() => setAskTyping(false)}
          onTask={() => closeAsk(onAddTask)}
          onExam={() => closeAsk(onAddExam)}
          onWeekly={() => closeAsk(onAddActivity)}
          onChat={() => closeAsk(openChat)}
        />
      )}
      {!fabHidden && dogId && !(ask && askTyping && keyboardGap) && (
        <div
          role="button"
          aria-label={t('dog.open')}
          onClick={() => { setHello(false); if (!askBusy) setAsk((a) => !a); }}
          style={{ position: 'absolute', right: 8, bottom: `calc(${fabBottom} - 10px)`, width: 80, height: 80, zIndex: 47, cursor: 'pointer' }}
        >
          <div style={{ position: 'absolute', left: 18, right: 18, bottom: 6, height: 11, borderRadius: '50%', background: 'rgba(0,0,0,.55)', filter: 'blur(3px)' }} />
          <Dog2D dogId={dogId} worn={companionWorn} />
          {!ask && <span style={{ position: 'absolute', right: 4, top: 8, width: 22, height: 22, borderRadius: '50%', background: '#8b6dff', border: '2.5px solid #08080c', display: 'grid', placeItems: 'center', fontSize: 15, fontWeight: 900, lineHeight: 1, color: '#fff' }}>+</span>}
        </div>
      )}
      {!fabHidden && !dogId && (
      <div
        onClick={() => { setHello(false); if (!askBusy) setAsk((x) => !x); }}
        className="fab-btn"
        aria-label={t('chat.title')}
        style={{
          position: 'absolute', right: 16, bottom: fabBottom, width: 54, height: 54, borderRadius: '50%', padding: 2.5, boxSizing: 'border-box',
          background: 'linear-gradient(155deg,#8b6dff,#6d4dff)', cursor: 'pointer',
          boxShadow: '0 10px 28px rgba(109,77,255,.45), 0 0 0 1px rgba(255,255,255,.08) inset', zIndex: 47,
        }}
      >
        <PugLive size={49} paused={open} animation={hello && !open ? 'pugHello 1.1s ease-in-out' : undefined} />
      </div>
      )}

      {open && (
        <AppShellPortal>
          {/* Dark behind the whole chat page, also under the see-through bar
              iPhone shows above the keyboard, so the home screen never peeks
              through below the message box. */}
          <div
            aria-hidden="true"
            style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 79, background: '#08080c', height: area ? `max(100%, ${Math.ceil(area.top + area.height) + 400}px)` : '100%' }}
          />
          <div
            style={{
              position: 'absolute', left: 0, right: 0, zIndex: 80, display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
              top: area ? area.top : 0, height: area ? area.height : '100%',
              padding: `var(--top-pad) 16px ${keyboardOpen ? '10px' : 'calc(var(--safe-bottom) + 16px)'}`,
              background: 'radial-gradient(70% 35% at 50% 0%,rgba(124,92,255,.22),transparent 70%),#08080c',
              animation: 'fadeUp .25s ease both',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, flex: 'none' }}>
              <BackButton onClick={() => setOpen(false)} />
              <div style={{ width: 40, height: 40, flex: 'none', borderRadius: '50%', padding: 2, boxSizing: 'border-box', background: 'linear-gradient(155deg,#8b6dff,#6d4dff)', boxShadow: '0 6px 16px rgba(109,77,255,.4)' }}>
                <PugLive size={36} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 750, letterSpacing: '-.01em' }}>{t('chat.title')}</div>
                <div style={{ fontSize: 11.5, color: '#35d07f', marginTop: 1 }}>● {t('chat.online')}</div>
              </div>
              {messages.length > 0 && !sending && (
                <div
                  role="button"
                  aria-label={t('chat.newChat')}
                  title={t('chat.newChat')}
                  onClick={clearChat}
                  style={{ width: 40, height: 40, flex: 'none', borderRadius: 14, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c9baff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                </div>
              )}
            </div>

            {/* the conversation fills the page and scrolls; it starts at the top, like a messaging app */}
            <div ref={scrollRef} className="sc" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', margin: '10px -4px 0', padding: '0 4px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12, paddingBottom: 4 }}>
              {messages.length === 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, alignSelf: 'flex-start', animation: 'fadeUp .3s ease both' }}>
                    <Avatar role="assistant" />
                    <div style={{ maxWidth: '85%', padding: '11px 14px', borderRadius: '4px 16px 16px 16px', background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.08)', fontSize: 13, lineHeight: 1.5, color: '#c9c9d6' }}>
                      {t('chat.greeting')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 34 }}>
                    {[t('chat.suggestion1'), t('chat.suggestion2'), t('chat.suggestion3')].map((s, i) => (
                      <Chip key={s} label={s} onClick={() => handleSend(s)} style={{ textAlign: 'left', animation: `fadeUp .3s ease ${.12 + i * 0.08}s both` }} />
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <Fragment key={i}>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexDirection: m.role === 'user' ? 'row-reverse' : 'row', alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', animation: 'fadeUp .25s ease both' }}>
                  <Avatar role={m.role === 'user' ? 'user' : 'assistant'} studentName={studentName} />
                  <div
                    style={{
                      maxWidth: '78%', padding: '11px 14px', fontSize: 13, lineHeight: 1.55,
                      borderRadius: m.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                      background: m.role === 'user' ? 'linear-gradient(155deg,rgba(139,109,255,.35),rgba(109,77,255,.28))' : 'rgba(255,255,255,.05)',
                      border: '1px solid ' + (m.role === 'user' ? 'rgba(139,109,255,.45)' : 'rgba(255,255,255,.08)'),
                      opacity: m.reported ? 0.45 : 1,
                    }}
                  >
                    {m.role === 'assistant' ? renderMarkdownLite(m.content) : m.content}
                    {m.limit && (
                      <div
                        onClick={() => openPaywall('limit-chat')}
                        style={{ marginTop: 11, height: 42, borderRadius: 13, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, fontWeight: 750, color: '#fff', cursor: 'pointer', boxShadow: '0 8px 20px rgba(109,77,255,.35)' }}
                      >
                        👑 {t('premium.get')}
                      </div>
                    )}
                  </div>
                </div>
                {m.role === 'assistant' && !m.limit && <MessageActions message={m} onReport={() => setReporting(i)} />}
                </Fragment>
              ))}

              {sending && <TypingBubble />}

              {actions.length > 0 && <ActionConfirmCard actions={actions} planner={planner} deps={deps} onResolve={handleResolveAction} />}

              {error && (
                <div style={{ padding: 12, borderRadius: 14, background: 'rgba(245,165,36,.08)', border: '1px solid rgba(245,165,36,.3)', fontSize: 12, lineHeight: 1.45, color: '#f7c46c' }}>
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            </div>

            {/* a small, clear gap above the keyboard so nothing touches it */}
            <div style={{ display: 'flex', gap: 9, alignItems: 'center', flex: 'none', marginTop: 10 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                onFocus={() => setTyping(true)}
                onBlur={() => setTyping(false)}
                placeholder={t('chat.inputPlaceholder')}
                style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 24, background: '#16131f', border: '1.5px solid ' + (input ? '#8b6dff' : 'rgba(255,255,255,.1)'), padding: '0 18px', fontSize: 16, color: '#f4f4f7', fontFamily: 'inherit', outline: 'none' }}
              />
              <div
                onClick={() => handleSend()}
                aria-label={t('chat.send')}
                style={{
                  width: 48, height: 48, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, color: '#fff',
                  background: input.trim() ? 'linear-gradient(155deg,#8b6dff,#6d4dff)' : 'rgba(255,255,255,.06)',
                  boxShadow: input.trim() ? '0 6px 16px rgba(109,77,255,.4)' : 'none',
                  cursor: input.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                ➤
              </div>
            </div>
            {reporting != null && <ReportSheet onPick={(reason) => reportMessage(reporting, reason)} onClose={() => setReporting(null)} />}
          </div>
        </AppShellPortal>
      )}
    </>
  );
}
