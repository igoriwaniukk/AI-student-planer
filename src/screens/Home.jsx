import { useEffect, useRef, useState } from 'react';
import PugWorldCard, { HomeEarn } from '../components/pugWorld/PugWorldCard';
import { FestiveBanner } from '../components/pugWorld/FestivePage';
import ScreenPets from '../components/pugWorld/ScreenPets';
import { CoinPill } from '../components/pugWorld/bits';
import { openPugWorld } from '../lib/pugWorld/events';
import { REFERENCE_DAY, NUM_TODAY, realDateForNum } from '../lib/plannerData';
import { span, hm, zad, pluralForm, taskShortLabel, daysPill, sessionClock, dayOpenTasks, planFor, draftFor, daySessionBreakdown, weekStats, finishedOnDay, localDateKey, computeStreak, bestStreak, studiedToday, dayInfo, upcomingExams, weekdayOn, taskDueOnDay, isTaskOn, offTrackReason, fmt, todoTimeLabel } from '../lib/plannerLogic';
import { dailyTip } from '../lib/dailyTip';
import { OPEN_CHAT_EVENT } from '../lib/chatContext';
import { usePremium, openPaywall } from '../lib/premium';
import { MAX_FREEZES, SESSIONS_PER_FREEZE, openStreak } from '../lib/streakRewards';
import { PugImg } from '../components/PugMascot';
import { iconForTask, iconForSubject } from '../lib/taskAuto';
import { useLastSeenStreak, useDismissedMissedSession } from '../lib/store';
import { DAY_KEY, VALUE_KEY, TASK_TEXT_KEY, getCurrentLang, localeOf } from '../lib/i18n';
import { useLang } from '../lib/useLang';
import WeekStrip from '../components/WeekStrip';
import { useNow } from '../hooks/useNow';
import TaskEditSheet from '../components/TaskEditSheet';
import { Pill, AnimatedNumber, StatusPill } from '../components/ui';

// A quick action as a big chunky colour tile (Home, at the bottom).
function QuickTile({ pal, title, sub, icon, onClick }) {
  return (
    <div onClick={onClick} style={{ position: 'relative', minHeight: 150, borderRadius: 24, padding: 14, cursor: 'pointer', overflow: 'hidden', background: `linear-gradient(160deg, ${pal[0]}, ${pal[1]} 55%, ${pal[2]})`, boxShadow: `0 5px 0 ${pal[2]}`, marginBottom: 5 }}>
      <div style={{ width: 50, height: 50, borderRadius: 16, background: 'rgba(255,255,255,.22)', display: 'grid', placeItems: 'center' }}>{icon}</div>
      <div style={{ position: 'absolute', right: 12, top: 14, width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,.22)', display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 15 }}>›</div>
      <div style={{ fontSize: 16.5, fontWeight: 900, marginTop: 14, lineHeight: 1.2 }}>{title}</div>
      <div style={{ fontSize: 12.5, fontWeight: 700, opacity: 0.92, marginTop: 3, lineHeight: 1.3 }}>{sub}</div>
    </div>
  );
}

const RESTART_ICON = (color) => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none"><path d="M13.2 8a5.2 5.2 0 01-8.9 3.7M2.8 8a5.2 5.2 0 018.9-3.7" stroke={color} strokeWidth="1.5" strokeLinecap="round" /><path d="M11.4 2.4v2.4H9M4.6 13.6v-2.4H7" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

// Shown under the next-session card only while the day is off track (see
// offTrackReason): a missed session, or no plan yet by the afternoon. Two
// looks take turns by day so Home doesn't feel the same every day — a
// purple card (A) and the pug asking (C).
function RestartCard({ reason, planner, onDismiss }) {
  const { t } = useLang();
  const d = reason.kind === 'missed' ? planner.def(reason.id) : null;
  const name = d ? t(TASK_TEXT_KEY[d.id]?.title) || d.title : '';
  const left = reason.left + ' ' + t('appRem.tasks.' + pluralForm(reason.left));
  const restart = () => planner.go('rescue');
  const notNow = <div onClick={onDismiss} style={{ padding: '0 8px', fontSize: 13, fontWeight: 650, color: '#a58cff', cursor: 'pointer' }}>{t('restart.notNow')}</div>;

  if (NUM_TODAY % 2 === 1) {
    const text = reason.kind === 'missed'
      ? t('restart.pugMissed', { name, time: fmt(reason.start), left })
      : t('restart.pugNoPlan', { left });
    return (
      <div style={{ marginTop: 14, padding: 14, borderRadius: 20, border: '1px solid rgba(165,140,255,.35)', background: 'linear-gradient(160deg,#1c1640,#0f0c24)', display: 'flex', gap: 12, alignItems: 'flex-start', animation: 'fadeUp .3s ease both' }}>
        <img src="/pug-avatar.webp" alt="" style={{ width: 52, height: 52, borderRadius: '50%', flex: 'none', boxShadow: '0 0 18px rgba(139,109,255,.5)' }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ padding: '11px 13px', borderRadius: '4px 16px 16px 16px', background: 'rgba(255,255,255,.07)', fontSize: 13.5, lineHeight: 1.45, color: '#ececf3' }}>{text}</div>
          <div style={{ display: 'flex', gap: 9, marginTop: 11, alignItems: 'center', flexWrap: 'wrap' }}>
            <div onClick={restart} style={{ height: 40, padding: '0 18px', borderRadius: 999, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>{t('restart.pugButton')}</div>
            {notNow}
          </div>
        </div>
      </div>
    );
  }

  const missedLine = reason.kind === 'missed'
    ? (reason.count > 1
      ? t('restart.missedMany', { n: reason.count, sessions: t('restart.sessions.' + pluralForm(reason.count)) })
      : t('restart.missedOne', { name, time: span(reason.start, reason.end) })) + ' · '
    : '';
  return (
    <div style={{ marginTop: 14, padding: 16, borderRadius: 20, border: '1.5px solid rgba(139,109,255,.75)', background: 'linear-gradient(165deg,rgba(124,92,255,.26),rgba(124,92,255,.06))', boxShadow: '0 0 28px rgba(124,92,255,.35)', animation: 'fadeUp .3s ease both' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 40, height: 40, borderRadius: 13, flex: 'none', background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{RESTART_ICON('#fff')}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10, fontWeight: 750, letterSpacing: '.1em', color: '#c9baff' }}>{t(reason.kind === 'missed' ? 'restart.badgeMissed' : 'restart.badgeNoPlan')}</div>
          <div style={{ fontSize: 17, fontWeight: 750, marginTop: 3 }}>{t(reason.kind === 'missed' ? 'restart.titleMissed' : 'restart.titleNoPlan')}</div>
        </div>
      </div>
      <div style={{ fontSize: 12.5, color: '#b9b9c8', marginTop: 10, lineHeight: 1.45 }}>
        {missedLine}{t('restart.left', { left })}. {t(reason.kind === 'missed' ? 'restart.canReplan' : 'restart.canPlan')}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 14, alignItems: 'center' }}>
        <div onClick={restart} style={{ flex: 1, height: 48, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>{t('restart.button')}</div>
        {notNow}
      </div>
    </div>
  );
}

function StreakNotice({ notice, onDismiss }) {
  const { t } = useLang();
  if (!notice) return null;
  const broken = notice.type === 'broken';
  return (
    <div
      style={{
        marginTop: 12, padding: 14, borderRadius: 16, display: 'flex', alignItems: 'center', gap: 10, animation: 'fadeUp .3s ease both',
        background: broken ? 'rgba(245,165,36,.08)' : 'rgba(46,230,197,.08)',
        border: '1px solid ' + (broken ? 'rgba(245,165,36,.3)' : 'rgba(46,230,197,.3)'),
      }}
    >
      <span style={{ fontSize: 18 }}>{broken ? '💔' : '🎉'}</span>
      <div style={{ flex: 1, fontSize: 12.5, lineHeight: 1.4 }}>{notice.text}</div>
      <span onClick={onDismiss} style={{ fontSize: 12, fontWeight: 650, color: broken ? '#f7c46c' : '#8ff0de', cursor: 'pointer', flex: 'none' }}>{t('home.ok')}</span>
    </div>
  );
}

// Combines the streak count with the week strip so the days that make up
// the streak are visible right where the count is, instead of a plain
// number with the calendar buried further down the page.
// Pulgo Premium adds a gold edge, a crown on the flame and the streak
// freezes (🧊 n/3 and the way to the next one); free users get a small
// locked "Freeze" chip that opens Premium. Nothing extra while Premium is
// switched off.
function StreakCard({ streak, best, doneToday, selectedDay, onSelectDay, eventDays, frozenDays, savedByFreeze, rewards }) {
  const { t } = useLang();
  const premium = usePremium();
  const isPremium = premium.enabled && premium.premium;
  const showLock = premium.enabled && premium.loaded && !premium.premium;
  // Bumps the flame with a bigger, one-shot bounce right when the streak
  // ticks up, on top of its constant gentle pulse — a small reward beat
  // instead of the count just silently changing.
  const [bumping, setBumping] = useState(false);
  const prevStreak = useRef(streak);

  useEffect(() => {
    if (streak > prevStreak.current) {
      setBumping(true);
      const id = setTimeout(() => setBumping(false), 700);
      prevStreak.current = streak;
      return () => clearTimeout(id);
    }
    prevStreak.current = streak;
    return undefined;
  }, [streak]);

  const lit = streak > 0;
  const sub = doneToday ? '✓ ' + t('home.streakSecured')
    : savedByFreeze ? t('streakCard.frozenSaved')
      : best > 0 ? t('streakCard.best', { n: best }) : t('home.streakStart');
  const freezes = rewards?.freezes || 0;
  const progress = rewards?.progress || 0;
  return (
    // No data-perch: little dogs standing on this card would cover the stats
    // bar above it, so they stand on the cards further down instead.
    <div data-snow="" style={{
      marginTop: 14, padding: '16px 14px 10px', borderRadius: 22,
      border: isPremium ? '1px solid rgba(245,196,81,.55)' : '1px solid rgba(255,255,255,.07)',
      boxShadow: isPremium ? '0 0 26px rgba(245,196,81,.16)' : 'none',
      background: `radial-gradient(120% 90% at 0% 0%,rgba(245,165,36,${lit ? 0.16 : 0.07}),transparent 55%),${isPremium ? 'linear-gradient(160deg,#1a1510,#121019 60%)' : '#121019'}`,
    }}
    >
      <div onClick={openStreak} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 2px', cursor: 'pointer' }}>
        <div
          style={{
            width: 46, height: 46, borderRadius: 14, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24,
            background: lit ? 'linear-gradient(150deg,#ffb547,#ff6a3d)' : 'rgba(245,165,36,.12)',
            border: lit ? 'none' : '1px solid rgba(245,165,36,.3)',
            boxShadow: lit ? '0 8px 22px rgba(255,120,60,.4)' : 'none',
            animation: bumping ? 'streakBump .7s ease' : 'none',
            position: 'relative',
          }}
        >
          <span style={{ opacity: lit ? 1 : 0.7 }}>🔥</span>
          {isPremium && <span style={{ position: 'absolute', top: -11, right: -7, fontSize: 16, transform: 'rotate(14deg)' }}>👑</span>}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, lineHeight: 1, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em', fontVariantNumeric: 'tabular-nums' }}><AnimatedNumber value={streak} /></span>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#c9c9d6' }}>{t('streakCard.days.' + pluralForm(streak))}</span>
            {isPremium && <span style={{ alignSelf: 'center', fontSize: 9, fontWeight: 800, letterSpacing: '.08em', padding: '3px 7px', borderRadius: 99, background: 'linear-gradient(90deg,#f5a524,#ffd67a)', color: '#3a2300' }}>PREMIUM</span>}
          </div>
          <div style={{ fontSize: 12, color: doneToday ? '#8ff0de' : savedByFreeze ? '#9fdcff' : '#8a8a99', marginTop: 5 }}>{sub}</div>
        </div>
        {(isPremium || freezes > 0) && (
          <div style={{ flex: 'none', textAlign: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 750, padding: '5px 10px', borderRadius: 99, background: 'rgba(120,200,255,.14)', color: '#9fdcff', border: '1px solid rgba(120,200,255,.35)', fontVariantNumeric: 'tabular-nums' }}>🧊 {freezes}/{MAX_FREEZES}</div>
            <div style={{ fontSize: 9.5, color: '#7a7a8a', marginTop: 4 }}>{t('streakCard.freezes')}</div>
          </div>
        )}
        {showLock && !freezes && (
          <div
            role="button"
            onClick={() => openPaywall('streak-freeze')}
            style={{ flex: 'none', fontSize: 11.5, fontWeight: 700, padding: '6px 10px', borderRadius: 99, background: 'rgba(255,255,255,.05)', color: '#a9a9b8', border: '1px solid rgba(255,255,255,.12)', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            🔒 🧊 {t('streakCard.freezeLocked')}
          </div>
        )}
      </div>
      <WeekStrip selectedDay={selectedDay} onSelect={onSelectDay} streakCount={streak} streakIncludesToday={doneToday} frozenDays={frozenDays} eventDays={eventDays} topMargin={14} pageable bubbles />
      {isPremium && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 2px 4px', fontSize: 11.5, color: '#9fdcff' }}>
          {freezes < MAX_FREEZES ? (
            <>
              <div style={{ flex: 1, height: 5, borderRadius: 9, background: 'rgba(255,255,255,.08)' }}>
                <div style={{ width: (progress / SESSIONS_PER_FREEZE) * 100 + '%', height: '100%', borderRadius: 9, background: 'linear-gradient(90deg,#78c8ff,#b6e6ff)' }} />
              </div>
              <span style={{ flex: 'none' }}>{t('streakCard.freezeProgress', { n: progress, total: SESSIONS_PER_FREEZE })}</span>
            </>
          ) : <span>{t('streakCard.freezesFull')}</span>}
        </div>
      )}
    </div>
  );
}

function SmallBtn({ label, onClick, accent }) {
  return (
    <div
      onClick={onClick}
      style={{
        flex: 1, height: 44, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13, fontWeight: 650, cursor: 'pointer',
        background: accent ? 'linear-gradient(160deg,#8b6dff,#6d4dff)' : 'rgba(255,255,255,.06)',
        border: accent ? 'none' : '1px solid rgba(255,255,255,.12)',
      }}
    >
      {label}
    </div>
  );
}

function DaySummarizedCard({ summary, planner }) {
  const { t } = useLang();
  // Summaries saved before off-plan sessions were counted can read 0 of 0,
  // so today's card takes the higher of saved and live figures.
  const { state } = planner;
  const live = daySessionBreakdown(state, NUM_TODAY);
  const liveIds = live.done.concat(live.offPlanDone);
  const done = Math.max(summary.done || 0, liveIds.length);
  const total = Math.max(summary.total || 0, done);
  const minutes = Math.max(summary.actualMin || 0, liveIds.reduce((a, id) => a + (state.sessionReview?.[id]?.minutes || 0), 0));
  return (
    <div style={{ marginTop: 18, padding: 16, borderRadius: 20, border: '1.5px solid rgba(124,92,255,.55)', background: 'linear-gradient(165deg,rgba(124,92,255,.13),rgba(124,92,255,.03))' }}>
      <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-.01em' }}>{t('home.daySummarizedTitle')}</div>
      <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: 8, lineHeight: 1.45 }}>{t('home.daySummarizedStats', { done, total, time: hm(minutes) })}</div>
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <SmallBtn label={t('home.seeSummary')} onClick={() => planner.go('summary')} />
        <SmallBtn label={t('home.planTomorrow')} accent onClick={() => planner.update({ planToday: false, screen: 'planner' })} />
      </div>
    </div>
  );
}

function PastDayCard({ info, summary }) {
  const { t } = useLang();
  return (
    <div style={{ marginTop: 18, padding: 16, borderRadius: 20, border: '1px solid rgba(255,255,255,.1)', background: 'rgba(255,255,255,.03)' }}>
      <div style={{ fontSize: 13, fontWeight: 650, color: '#a3a3b3' }}>{t(DAY_KEY[info.label]) || info.label}, {info.monthDay}</div>
      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 8, lineHeight: 1.35 }}>
        {summary ? t('home.pastDaySummary', { done: summary.done || 0, total: summary.total || 0 }) : t('home.pastDayNoSummary')}
      </div>
      <div style={{ fontSize: 12, color: '#7a7a8a', marginTop: 6 }}>{t('home.pastDay')}</div>
    </div>
  );
}

function NextSessionCard({ planner }) {
  const { t } = useLang();
  const { state, def, ts, startSession, update } = planner;
  const summary = state.daySummaries?.[localDateKey()];
  if (summary) return <DaySummarizedCard summary={summary} planner={planner} />;
  // Only today's plan counts here — not tomorrow's (already approved in the
  // evening) — and never a session whose task was since deleted.
  const sched = planFor(state, NUM_TODAY) || {};
  const ids = Object.keys(sched).filter((id) => def(id)).sort((a, b) => sched[a].start - sched[b].start);
  const active = state.activeTask && def(state.activeTask) ? state.activeTask : null;
  const nextId = active || ids.filter((id) => ['planned', 'paused'].includes(ts(id, NUM_TODAY).status))[0];

  // The glow pulses to draw the eye to the session waiting to be started —
  // once it's actually running (or paused mid-way), that's already been
  // acted on, so the pulsing stops until a new session takes its place.
  const box = (children, glow = true) => (
    <div data-snow="" style={{ marginTop: 18, padding: 16, borderRadius: 20, border: '1.5px solid rgba(124,92,255,.55)', background: 'linear-gradient(165deg,rgba(124,92,255,.13),rgba(124,92,255,.03))', animation: glow ? 'cardGlowPulse 3.4s ease-in-out infinite' : 'none', '--glow-color': 'rgba(124,92,255,.5)' }}>
      {children}
    </div>
  );

  if (!nextId) {
    const done = ids.filter((id) => ts(id, NUM_TODAY).status === 'completed').length;
    // Sessions finished but to-dos (or unplanned tasks) still open: the day
    // isn't done yet, so point at what's left instead of the summary.
    const open = done ? dayOpenTasks(state, NUM_TODAY) : [];
    if (open.length) {
      const names = open.slice(0, 3).map((x) => t(TASK_TEXT_KEY[x.id]?.title) || x.title).join(', ') + (open.length > 3 ? ' +' + (open.length - 3) : '');
      return box(
        <>
          <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-.01em' }}>{t('home.sessionsDoneTitle')}</div>
          <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: 8, lineHeight: 1.45 }}>
            {t('home.tasksLeft', { count: zad(open.length), names })}
          </div>
          <div
            onClick={() => document.getElementById('today-tasks')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            style={{ marginTop: 14, height: 50, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
          >
            {t('home.goToTasks')}
          </div>
          <div onClick={() => update({ screen: 'summary', dayEnded: true })} style={{ marginTop: 12, textAlign: 'center', fontSize: 12.5, fontWeight: 650, color: '#a58cff', cursor: 'pointer' }}>{t('home.summarizeAnyway')}</div>
        </>,
      );
    }
    // Today's plan was built but not approved yet: point back to it.
    if (!done && draftFor(state, NUM_TODAY)) {
      return box(
        <>
          <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-.01em' }}>{t('home.draftReadyTitle')}</div>
          <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: 8, lineHeight: 1.45 }}>{t('home.draftReadySub')}</div>
          <div
            onClick={() => update({ planToday: true, screen: 'plan' })}
            style={{ marginTop: 14, height: 50, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
          >
            {t('home.reviewDraft')}
          </div>
        </>,
      );
    }
    return box(
      <>
        <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-.01em' }}>{done ? t('home.allDone') : t('home.noSessionsPlanned')}</div>
        <div style={{ fontSize: 12.5, color: '#a3a3b3', marginTop: 8, lineHeight: 1.45 }}>{done ? t('home.allDoneSub') : t('home.noSessionsPlannedSub')}</div>
        <div
          onClick={() => update({ screen: done ? 'summary' : 'planner', planToday: true, dayEnded: true })}
          style={{ marginTop: 14, height: 50, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
        >
          {done ? t('home.summarizeDay') : t('home.planDay')}
        </div>
      </>
    );
  }

  const d = def(nextId);
  const b = sched[nextId];
  const st = ts(nextId, NUM_TODAY);
  const running = !!active && (st.status === 'in_progress' || st.status === 'paused');

  // A running session lives on the focus screen; Home just points back to it.
  if (running) return <RunningSessionCard planner={planner} d={d} />;
  if (!b) return null;

  return box(
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 9.5, fontWeight: 750, letterSpacing: '.1em', color: '#c9baff', padding: '6px 11px', borderRadius: 999, background: 'rgba(124,92,255,.22)', border: '1px solid rgba(124,92,255,.4)' }}>
          {t('home.nextSession')}
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 650, color: '#8a8a99' }}>{span(b.start, b.start + b.dur)}</span>
      </div>
      <div style={{ fontSize: 13, fontWeight: 650, color: d.color, marginTop: 14 }}>{t(VALUE_KEY[d.subject]) || d.subject}</div>
      <div style={{ fontSize: 22, fontWeight: 750, lineHeight: 1.22, letterSpacing: '-.02em', marginTop: 8 }}>{t(TASK_TEXT_KEY[d.id]?.title) || d.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
        <Pill text={b.dur + ' min'} color="#2ee6c5" bg="rgba(46,230,197,.13)" />
        {d.deadline && <Pill text={t(TASK_TEXT_KEY[d.id]?.deadline) || d.deadline} color="#f5a524" bg="rgba(245,165,36,.13)" />}
      </div>
      <div
        onClick={() => startSession(nextId)}
        style={{ marginTop: 14, height: 52, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, fontSize: 15.5, fontWeight: 700, cursor: 'pointer', boxShadow: '0 10px 24px rgba(109,77,255,.3)' }}
      >
        {t('home.startSession')}
      </div>
    </>,
  );
}

function RunningSessionCard({ planner, d }) {
  const { t } = useLang();
  const { state, go } = planner;
  const now = useNow(true);
  const c = sessionClock(state, now);
  return (
    <div data-snow="" style={{ marginTop: 18, padding: 16, borderRadius: 20, border: '1.5px solid rgba(124,92,255,.55)', background: 'linear-gradient(165deg,rgba(124,92,255,.13),rgba(124,92,255,.03))', display: 'flex', alignItems: 'center', gap: 13 }}>
      <div style={{ width: 46, height: 46, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, background: 'radial-gradient(circle at 40% 35%,#b9a6ff,#8b6dff)', opacity: c.paused ? 0.55 : 1 }}>{iconForTask(d)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 9.5, fontWeight: 750, letterSpacing: '.1em', color: c.paused ? '#f5a524' : '#c9baff' }}>{c.paused ? t('home.paused').toUpperCase() : t('home.sessionInProgress')}</div>
        <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t(TASK_TEXT_KEY[d.id]?.title) || d.title}</div>
        <div style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2, fontVariantNumeric: 'tabular-nums', color: c.overtime ? '#f5a524' : '#a3a3b3' }}>{c.label}</div>
      </div>
      <SmallBtn label={t('focus.open')} accent onClick={() => go('focus')} />
    </div>
  );
}

// The Planner only builds a plan for today or tomorrow (state.planToday),
// so a day further out can't be planned from here yet.
function DayPlanPlaceholder({ info, day, planner }) {
  const { t } = useLang();
  const { state, update } = planner;
  const plan = planFor(state, day);
  const draft = draftFor(state, day);
  const ready = !!plan;
  const plannable = day === REFERENCE_DAY;
  const count = Object.keys(plan || {}).length;
  const btn = (label, screen) => (
    <div
      onClick={() => update({ planToday: false, screen })}
      style={{ marginTop: 14, height: 50, borderRadius: 15, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
    >
      {label}
    </div>
  );
  return (
    <div data-snow="" style={{ marginTop: 18, padding: 16, borderRadius: 20, border: '1.5px solid rgba(124,92,255,.55)', background: 'linear-gradient(165deg,rgba(124,92,255,.13),rgba(124,92,255,.03))' }}>
      <div style={{ fontSize: 13, fontWeight: 650, color: '#c9baff' }}>{t(DAY_KEY[info.label]) || info.label}, {info.monthDay}</div>
      <div style={{ fontSize: 15, fontWeight: 700, marginTop: 8, lineHeight: 1.3 }}>
        {draft && plannable ? t('home.draftReadyForDay') : ready ? t('home.planReadyForDay_' + pluralForm(count), { n: count }) : plannable ? t('home.noPlanForDay') : t('home.planLater')}
      </div>
      {draft && plannable && btn(t('home.reviewDraft'), 'plan')}
      {!draft && ready && plannable && btn(t('home.seePlan'), 'plan')}
      {!draft && !ready && plannable && btn(t('home.planThisDay'), 'planner')}
    </div>
  );
}

// Everything due today (school + personal + repeating tasks), as one
// tappable checklist — independent of whether a plan has actually been
// generated/approved for today yet, unlike the old TodayList this replaces,
// which only ever showed anything once a schedule had entries in it. A
// school task already in that day's approved plan (see planFor) renders as a read-only
// progress row exactly as before, since its real "done" comes from the
// session-finish flow (NextSessionCard's Start/Finish), not a plain tap
// here; one that hasn't been scheduled yet is a plain checkbox toggling
// whether it'll be included next time today gets planned. A personal task
// never gets a schedule entry at all, so it's always a plain done checkbox.
function TodayChecklist({ planner, day, heading }) {
  const { t } = useLang();
  const { state, def, ts, toggleTask, openTaskEdit } = planner;
  const past = day < NUM_TODAY;
  const future = day > NUM_TODAY;
  const sched = planFor(state, day) || {};
  // A floating one-off task shares one done-state across every day it's due
  // on, so once finished it belongs to the day it was finished — it
  // shouldn't reappear, still ticked, on the next day. Finished before that
  // day was recorded: kept only where today's plan (or today, for a to-do)
  // still shows it.
  const shownOnDay = (d) => {
    if ((d.repeatDays && d.repeatDays.length) || d.day != null) return true;
    const doneDay = finishedOnDay(state, d);
    if (doneDay === null) return true;
    if (doneDay !== undefined) return doneDay === day;
    return d.category === 'personal' ? day === NUM_TODAY : !!sched[d.id];
  };
  const dueToday = state.taskDefs.filter((d) => taskDueOnDay(d, day) && shownOnDay(d));
  const school = dueToday.filter((d) => d.category !== 'personal');
  const personal = dueToday.filter((d) => d.category === 'personal');
  const scheduledIds = school.filter((d) => sched[d.id]).map((d) => d.id).sort((a, b) => sched[a].start - sched[b].start);
  const scheduledSet = new Set(scheduledIds);
  const rows = [];
  let doneCount = 0;
  let countable = 0;
  const titleOf = (d) => taskShortLabel(t, d);

  scheduledIds.forEach((id) => {
    const d = def(id);
    const b = sched[id];
    const st = ts(id, day);
    const done = st.status === 'completed';
    if (st.status !== 'skipped') countable++;
    if (done) doneCount++;
    rows.push(
      <TaskRow
        key={id} emoji={iconForTask(d)} title={titleOf(d)} sub={span(b.start, b.start + b.dur)} done={done}
        active={st.status === 'in_progress'}
        right={done ? <TickCircle on /> : st.status === 'planned' ? <TickCircle /> : <StatusPill status={st.status} />}
      />
    );
  });
  school.forEach((d) => {
    if (scheduledSet.has(d.id)) return;
    const st = ts(d.id, day);
    // On a later day a Restart-moved task is simply waiting to be planned,
    // not "moved to another day" any more.
    const shownStatus = future && st.status === 'moved' ? 'planned' : st.status;
    if (shownStatus !== 'planned' || past) {
      const done = shownStatus === 'completed';
      if (done) { doneCount++; countable++; }
      rows.push(
        <TaskRow
          key={'x' + d.id} emoji={iconForTask(d)} title={titleOf(d)} done={done}
          sub={shownStatus === 'moved' ? t('home.movedOther') : shownStatus === 'skipped' ? t('home.notInPlan') : null}
          right={done ? <TickCircle on /> : <StatusPill status={shownStatus} />}
        />
      );
      return;
    }
    // Not scheduled yet: the circle is whether it goes into the next plan.
    const on = isTaskOn(state.tasks, d, day);
    countable++;
    rows.push(
      <TaskRow
        key={d.id} emoji={iconForTask(d)} title={t(TASK_TEXT_KEY[d.id]?.title) || d.title} sub={t('home.notPlannedYet')}
        onClick={() => toggleTask(d.id, day)} onEdit={() => openTaskEdit(d.id)}
        right={<TickCircle on={on} color="#7c5cff" />}
      />
    );
  });
  personal.forEach((d) => {
    const done = isTaskOn(state.tasks, d, day);
    countable++;
    if (done) doneCount++;
    rows.push(
      <TaskRow
        key={d.id} emoji={iconForTask(d)} title={d.title} done={done} sub={todoTimeLabel(d)}
        onClick={past ? undefined : () => toggleTask(d.id, day)} onEdit={past ? undefined : () => openTaskEdit(d.id)}
        right={<TickCircle on={done} />}
      />
    );
  });

  return (
    <>
      <div style={{ fontSize: 10, fontWeight: 750, letterSpacing: '.1em', color: '#7a7a8a' }}>
        {heading}{countable > 0 && ' · ' + t('home.doneOfTotal', { done: doneCount, total: countable }).toUpperCase()}
      </div>
      <div style={{ marginTop: 12 }}>
        {rows.length
          ? <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>{rows}</div>
          : <div style={{ fontSize: 12.5, color: '#6f6f7d' }}>{day === NUM_TODAY ? t('home.noSessionsToday2') : t('home.noTasksForDay')}</div>}
      </div>
    </>
  );
}

function TickCircle({ on = false, color = '#35d07f' }) {
  return (
    <span style={{ width: 24, height: 24, borderRadius: '50%', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: on ? color : 'transparent', border: on ? 'none' : '1.5px solid rgba(255,255,255,.2)' }}>
      {on && <svg width="11" height="9" viewBox="0 0 12 10" fill="none"><path d="M1 5l3.4 3.4L11 1.6" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    </span>
  );
}

function TaskRow({ emoji, title, sub, done, active, right, onClick, onEdit }) {
  const { t } = useLang();
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 14, cursor: onClick ? 'pointer' : 'default',
        background: done ? 'rgba(53,208,127,.05)' : active ? 'rgba(124,92,255,.08)' : 'rgba(255,255,255,.03)',
        border: '1px solid ' + (done ? 'rgba(53,208,127,.2)' : active ? 'rgba(124,92,255,.5)' : 'rgba(255,255,255,.07)'),
      }}
    >
      <span style={{ fontSize: 22, lineHeight: 1, width: 28, textAlign: 'center', flex: 'none' }}>{emoji}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.3, color: done ? '#a3a3b3' : '#f4f4f7' }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: '#8a8a99', marginTop: 2 }}>{sub}</div>}
      </div>
      {onEdit && <span onClick={(e) => { e.stopPropagation(); onEdit(); }} style={{ fontSize: 12, fontWeight: 650, color: '#a58cff', cursor: 'pointer' }}>{t('planner.edit')}</span>}
      {right}
    </div>
  );
}

function WeekCard({ planner, streak }) {
  const { t } = useLang();
  const { days, total, tasksDone, subjects } = weekStats(planner.state);
  const max = Math.max(60, ...days.map((d) => d.minutes));
  const fmt = new Intl.DateTimeFormat(localeOf(getCurrentLang()), { day: 'numeric', month: 'short' });
  const range = fmt.format(realDateForNum(days[0].num)) + ' – ' + fmt.format(realDateForNum(days[6].num));
  const stat = (value, label) => (
    <div>
      <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-.01em' }}>{value}</div>
      <div style={{ fontSize: 11.5, color: '#8a8a99', marginTop: 1 }}>{label}</div>
    </div>
  );
  return (
    <div data-perch="" data-snow="" style={{ marginTop: 12, padding: 15, borderRadius: 18, background: 'rgba(255,255,255,.035)', border: '1px solid rgba(255,255,255,.07)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ fontSize: 10, fontWeight: 750, letterSpacing: '.1em', color: '#7a7a8a' }}>{t('week.title')}</div>
        <span style={{ fontSize: 11.5, color: '#8a8a99' }}>{range}</span>
      </div>
      <div style={{ display: 'flex', gap: 20, marginTop: 12 }}>
        {stat(hm(total), t('week.studied'))}
        {stat(tasksDone, t('week.tasksDone'))}
        {stat('🔥 ' + streak, t('week.streak'))}
      </div>
      {total === 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: '10px 12px', borderRadius: 14, background: 'rgba(139,109,255,.08)', border: '1px dashed rgba(139,109,255,.35)' }}>
          <PugImg size={34} style={{ flex: 'none' }} />
          <div style={{ fontSize: 12.5, color: '#c9c9d6', lineHeight: 1.4 }}>{t('week.emptyPug')}</div>
        </div>
      ) : (
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 104, marginTop: 14 }}>
        {days.map(({ num, minutes }) => {
          const today = num === NUM_TODAY;
          const info = dayInfo(num);
          return (
            <div key={num} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              {minutes > 0 && <div style={{ fontSize: 9.5, fontWeight: 650, color: today ? '#c9baff' : '#7a7a8a', marginBottom: 3 }}>{minutes}</div>}
              <div style={{
                width: '100%', borderRadius: 6, height: minutes > 0 ? Math.max(8, Math.round((minutes / max) * 70)) : 4,
                background: minutes > 0 ? (today ? 'linear-gradient(180deg,#8b6dff,#6d4dff)' : '#3a2d73') : today ? 'rgba(139,109,255,.35)' : 'rgba(255,255,255,.08)',
              }} />
              <div style={{ fontSize: 10, marginTop: 5, fontWeight: today ? 750 : 600, color: today ? '#c9baff' : '#7a7a8a' }}>{t(DAY_KEY[info.label] + '.short') || info.short}</div>
            </div>
          );
        })}
      </div>
      )}
      {total > 0 && subjects.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
          {subjects.slice(0, 3).map((x) => (
            <span key={x.subject} style={{ fontSize: 11, fontWeight: 700, padding: '5px 9px', borderRadius: 8, color: x.color || '#c9c9d6', background: 'rgba(255,255,255,.06)' }}>
              {iconForSubject(x.subject)} {t(VALUE_KEY[x.subject]) || x.subject} {x.pct}%
            </span>
          ))}
        </div>
      )}
      <div onClick={() => planner.go('plans')} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 13, fontWeight: 650, color: '#a58cff', cursor: 'pointer' }}>{t('week.allPlans')} <span style={{ fontSize: 11 }}>›</span></div>
    </div>
  );
}

// "Pug's tip of the day" (see lib/dailyTip.js): one line picked from the
// student's own day, in the Premium cards' look, with a shortcut to the chat.
function TipCard({ state, streak, doneToday }) {
  const { t } = useLang();
  const tip = dailyTip(state, { streak, doneToday });
  const title = tip.exam ? t(VALUE_KEY[tip.exam.title]) || tip.exam.title : '';
  return (
    <div style={{ position: 'relative', overflow: 'hidden', marginTop: 12, padding: 16, borderRadius: 24, background: '#120f1e', border: '1px solid rgba(139,109,255,.5)', boxShadow: '0 0 40px rgba(124,92,255,.22)' }}>
      <div style={{ position: 'absolute', width: 220, height: 220, borderRadius: '50%', right: -60, top: -80, background: '#7f5cff', filter: 'blur(60px)', opacity: 0.35, pointerEvents: 'none' }} />
      <div style={{ position: 'relative', display: 'flex', gap: 12, alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.1em', color: '#c9baff' }}>🐾 {t('tip.eyebrow')}</div>
          <div style={{ fontSize: 16, fontWeight: 800, marginTop: 7, lineHeight: 1.3, letterSpacing: '-.005em' }}>{t(tip.key, { ...tip.vars, title })}</div>
        </div>
        <PugImg size={58} style={{ flex: 'none', boxShadow: '0 0 0 2.5px #8b6dff, 0 0 22px rgba(139,109,255,.6)' }} />
      </div>
      <div
        role="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}
        style={{ position: 'relative', marginTop: 13, height: 44, borderRadius: 14, background: 'linear-gradient(160deg,#8b6dff,#6d4dff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14.5, fontWeight: 800, boxShadow: '0 8px 20px rgba(109,77,255,.4)', cursor: 'pointer' }}
      >
        💬 {t('tip.ask')}
      </div>
    </div>
  );
}

// The top of Home (Duolingo-style): your photo on the left (→ Profile) and
// small counters on the right — streak (grey flame until today's session is
// done), streak freezes, and with the dog game your coins (→ Shop) and dogs
// (→ My dogs).
function StatsBar({ profilePhoto, initials, onProfile, streak, doneToday, freezes, pw }) {
  const game = pw?.enabled && pw.started;
  const pill = (color, extra) => ({ height: 32, padding: '0 11px', borderRadius: 99, display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 800, color, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.09)', flex: 'none', ...extra });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
      <div
        onClick={onProfile}
        style={{
          width: 38, height: 38, borderRadius: '50%', overflow: 'hidden', cursor: 'pointer', flex: 'none',
          background: profilePhoto ? `center/cover no-repeat url(${profilePhoto})` : 'linear-gradient(150deg,#8b6dff,#6d4dff)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, letterSpacing: '.02em',
        }}
      >
        {!profilePhoto && initials}
      </div>
      <div style={{ flex: 1 }} />
      <div onClick={openStreak} style={pill(doneToday || streak > 0 ? '#ffb54a' : '#8a8a99', { cursor: 'pointer' })}>
        <span style={{ fontSize: 15, filter: doneToday ? 'none' : 'grayscale(1)', opacity: doneToday ? 1 : 0.7 }}>🔥</span>{streak}
      </div>
      <div style={pill('#9fd0ff')}><span style={{ fontSize: 14 }}>🧊</span>{freezes}</div>
      {game && <div onClick={() => openPugWorld('shop')} style={{ cursor: 'pointer' }}><CoinPill n={pw.state.coins} /></div>}
      {game && (
        <div onClick={() => openPugWorld()} style={pill('#ff9fb8', { cursor: 'pointer' })}>
          <span style={{ fontSize: 15 }}>🐶</span>{Object.keys(pw.state.dogs).length}
        </div>
      )}
    </div>
  );
}

export default function Home({ planner, studentName, profilePhoto, studyHistory = {}, streakRewards = null, pugWorld = null }) {
  const { t } = useLang();
  const { state } = planner;
  const [viewDay, setViewDay] = useState(NUM_TODAY);
  const info = dayInfo(viewDay);
  const isRealDay = viewDay === NUM_TODAY;
  const parts = (studentName || 'Ty').trim().split(/\s+/);
  const initials = parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  const streak = computeStreak(studyHistory);
  const [lastSeenStreak, setLastSeenStreak] = useLastSeenStreak();
  // Increases are celebrated app-wide by StreakCelebration, so they're just
  // recorded here — keeping lastSeenStreak current is what lets a later
  // drop be recognized as a broken streak.
  useEffect(() => {
    if (streak > lastSeenStreak) setLastSeenStreak(streak);
  }, [streak, lastSeenStreak, setLastSeenStreak]);
  const streakNotice = lastSeenStreak > 0 && streak < lastSeenStreak
    ? { type: 'broken', text: t('home.streakEndedTitle', { n: lastSeenStreak, word: t(lastSeenStreak === 1 ? 'day.one' : 'day.many') }) }
    : null;

  const doneToday = studiedToday(studyHistory);
  // Days covered by a streak freeze over the last few weeks, as day numbers
  // for the week strip.
  const frozenDays = new Set();
  for (let n = NUM_TODAY - 1; n >= NUM_TODAY - 21; n--) {
    if (studyHistory[localDateKey(realDateForNum(n))]?.frozen) frozenDays.add(n);
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const upcoming = upcomingExams(state).filter((e) => e.daysUntil >= 0);
  const nearestExam = upcoming[0] || null;

  // Whether the day needs a restart (a missed session, or no plan yet by the
  // afternoon), re-checked periodically so the card can appear without a
  // reload. "Not now" remembers the reason it was shown for.
  const [dismissedRestart, setDismissedRestart] = useDismissedMissedSession();
  const [, forceRecheck] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceRecheck((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const nowForRestart = new Date();
  const restartReason = isRealDay ? offTrackReason(state, nowForRestart.getHours() * 60 + nowForRestart.getMinutes()) : null;
  const showRestart = !!restartReason && restartReason.key !== dismissedRestart;
  return (
    <>
      <div className="sc" style={{ height: '100%', overflowY: 'auto', padding: '20px 20px 108px', position: 'relative', zIndex: 1 }}>
      <StatsBar
        profilePhoto={profilePhoto} initials={initials} onProfile={() => planner.go('profile')}
        streak={streak} doneToday={doneToday} freezes={streakRewards?.freezes || 0} pw={pugWorld}
      />

      {isRealDay && <FestiveBanner pw={pugWorld} />}
      <StreakCard
        streak={streak} best={Math.max(streak, bestStreak(studyHistory))} doneToday={doneToday} selectedDay={viewDay} onSelectDay={setViewDay} eventDays={new Set(upcoming.map((e) => e.day))}
        frozenDays={frozenDays} savedByFreeze={!!studyHistory[localDateKey(yesterday)]?.frozen} rewards={streakRewards}
      />
      <StreakNotice notice={streakNotice} onDismiss={() => setLastSeenStreak(streak)} />
      {isRealDay && <PugWorldCard pw={pugWorld} />}
      {isRealDay && <HomeEarn pw={pugWorld} onDo={(kind) => (kind === 'exam' || kind === 'prep' ? planner.startNewExam() : planner.go('planner'))} />}

      {state.rescueApplied && (() => {
        const movedCount = Object.values(state.rescueDecisions || {}).filter((d) => d === 'moved').length;
        const movedWord = t({ one: 'rr.movedOne', few: 'rr.movedFew', many: 'rr.movedMany' }[pluralForm(movedCount)], { n: movedCount });
        return (
          <div style={{ marginTop: 18, padding: 15, borderRadius: 18, background: 'rgba(53,208,127,.06)', border: '1px solid rgba(53,208,127,.22)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ width: 26, height: 26, flex: 'none', borderRadius: 9, background: 'rgba(53,208,127,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="13" height="10" viewBox="0 0 13 11" fill="none"><path d="M1 5.6L4.6 9.4 12 1.6" stroke="#35d07f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t('home.planUpdated')}</div>
            </div>
            {movedCount > 0 && <div style={{ fontSize: 12, color: '#a3a3b3', marginTop: 11 }}>{movedWord}</div>}
          </div>
        );
      })()}

      {/* data-perch: the little dogs (ScreenPets) can stand on this card */}
      <div data-perch="">
        {isRealDay
          ? <NextSessionCard planner={planner} />
          : viewDay < NUM_TODAY
            ? <PastDayCard info={info} summary={state.daySummaries?.[localDateKey(realDateForNum(viewDay))]} />
            : <DayPlanPlaceholder info={info} day={viewDay} planner={planner} />}
      </div>
      {showRestart && <RestartCard reason={restartReason} planner={planner} onDismiss={() => setDismissedRestart(restartReason.key)} />}

      <div id="today-tasks" data-perch="" data-snow="" style={{ marginTop: 12, padding: 15, borderRadius: 18, background: 'rgba(255,255,255,.035)', border: '1px solid rgba(255,255,255,.07)' }}>
        <TodayChecklist
          planner={planner} day={viewDay}
          heading={isRealDay ? t('home.todayTasks') : t('home.tasksForDay', { date: (t(DAY_KEY[info.label] + '.short') || info.short) + ' ' + info.monthDay })}
        />
        {isRealDay && <div onClick={() => { planner.update({ planToday: true }); planner.go('plan'); }} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: 13, fontWeight: 650, color: '#a58cff', cursor: 'pointer' }}>{t('home.seeFullPlan')} <span style={{ fontSize: 11 }}>›</span></div>}
      </div>


      <WeekCard planner={planner} streak={streak} />

      <TipCard state={state} streak={streak} doneToday={doneToday} />

      {nearestExam && (
        <div
          onClick={() => planner.go('plans')}
          style={{ marginTop: 12, padding: 15, borderRadius: 18, background: 'rgba(245,165,36,.06)', border: '1px solid rgba(245,165,36,.22)', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', animation: 'cardGlowPulse 3.4s ease-in-out infinite', '--glow-color': 'rgba(245,165,36,.4)' }}
        >
          <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(245,165,36,.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="16" height="15" viewBox="0 0 16 15" fill="none"><path d="M8 1.6l6.2 11H1.8L8 1.6z" stroke="#f5a524" strokeWidth="1.3" strokeLinejoin="round" /><path d="M8 5.6v3.2" stroke="#f5a524" strokeWidth="1.3" strokeLinecap="round" /><circle cx="8" cy="11" r=".8" fill="#f5a524" /></svg></div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 9.5, fontWeight: 750, letterSpacing: '.1em', color: '#7a7a8a' }}>{t('home.nextDeadline')}</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{t(VALUE_KEY[nearestExam.title]) || nearestExam.title}</div>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f5a524', flex: 'none' }}>{daysPill(t, nearestExam.daysUntil)}</div>
        </div>
      )}

      <div style={{ fontSize: 10, fontWeight: 750, letterSpacing: '.1em', color: '#7a7a8a', margin: '20px 0 10px 2px' }}>{t('home.quickActions')}</div>
      {/* Two big colour tiles. The bottom margin keeps them clear of the
          floating AI-chat button (right:16, 54px, see ChatWidget.jsx) —
          they're the last thing in the scroll area. */}
      <div style={{ display: 'grid', gridTemplateColumns: showRestart ? '1fr' : '1fr 1fr', gap: 12, marginBottom: 66 }}>
        <QuickTile
          pal={['#9b82ff', '#7c5cff', '#4a2fc0']} title={t('home.planTomorrow')} sub={t('home.planTomorrowSub', { weekday: weekdayOn(REFERENCE_DAY) })}
          icon={<svg width="30" height="30" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="3.5" fill="#fff" /><rect x="3" y="4.5" width="18" height="5" rx="2.5" fill="#ffd1d1" /><path d="M8 3v3.5M16 3v3.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M8 14l2.5 2.5L16 11" stroke="#7c5cff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          onClick={() => { planner.update({ planToday: false }); planner.go('planner'); }}
        />
        {!showRestart && (
          <QuickTile
            pal={['#ffc06b', '#ff9600', '#c26a00']} title={t('home.rescueDay')} sub={t('home.rescueDaySub')}
            icon={<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 0 1 13-5.1M19.5 12a7.5 7.5 0 0 1-13 5.1" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" /><path d="M17.8 3.2v4h-4M6.2 20.8v-4h4" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            onClick={() => planner.go('rescue')}
          />
        )}
      </div>

      <TaskEditSheet planner={planner} />
      <ScreenPets pw={pugWorld} place="home" />

      </div>
    </>
  );
}
