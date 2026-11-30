import { NUM_TODAY, realDateForNum } from './plannerData';
import { DAY_KEY, VALUE_KEY, getCurrentLang, localeOf, translate } from './i18n';
import { hm, pluralForm } from './plannerLogic';

// "Added!" — the stamp screen (src/components/AddedStamp.jsx) shown after a
// task, an exam or a weekly activity gets added, by hand or by AI Pulgo.
// Anything can ask for it with showAdded(items, { onDone, earn }); each
// item is { kind: 'task' | 'todo' | 'exam' | 'week', title, sub }; `earn`
// ({ kind: 'exam' | 'prep', daysUntil }) gives its dog-game chest.
export const ADDED_EVENT = 'pulgo-added';

export function showAdded(items, opts = {}) {
  const list = (items || []).filter(Boolean);
  if (!list.length || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ADDED_EVENT, { detail: { items: list, onDone: opts.onDone, earn: opts.earn } }));
}

const tr = (key, vars) => translate(getCurrentLang(), key, vars);

// "Today" / "Tomorrow" / "Thursday" (this week) / "4 Dec". `inSentence`:
// as written mid-sentence ("today", and weekdays as the language writes
// them: "Thursday" in English, "czwartek" in Polish).
export function whenLabel(dayNum, inSentence = false) {
  if (dayNum == null) return '';
  const n = dayNum - NUM_TODAY;
  if (n === 0) return inSentence ? tr('cal.todayPill').toLowerCase() : tr('cal.todayPill');
  if (n === 1) return inSentence ? tr('cal.tomorrowPill').toLowerCase() : tr('cal.tomorrowPill');
  const d = realDateForNum(dayNum);
  const loc = localeOf(getCurrentLang());
  const s = n > 1 && n < 7 ? d.toLocaleDateString(loc, { weekday: 'long' }) : d.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
  return inSentence ? s : s.charAt(0).toUpperCase() + s.slice(1);
}

const short = (day) => (tr(DAY_KEY[day]) || day).slice(0, 3);

// A task definition (as saved in taskDefs) → a stamp item.
export function taskItem(d) {
  if (!d) return null;
  const personal = d.category === 'personal';
  const when = d.repeatDays && d.repeatDays.length ? tr('added.every', { days: d.repeatDays.map(short).join(', ') }) : whenLabel(d.day);
  const sub = [when, !personal && d.dur ? hm(d.dur) : null].filter(Boolean).join(' · ');
  return { kind: personal ? 'todo' : 'task', title: d.title, sub };
}

// An exam (subject stored in Polish, shown translated) with how many prep
// sessions were planned for it, if any.
export function examItem({ subject, title, day, sessions }) {
  const subj = subject ? (VALUE_KEY[subject] ? tr(VALUE_KEY[subject]) : subject) : '';
  const name = title || subj || tr('quickAdd.examTile');
  const sub = [title && subj ? subj : null, whenLabel(day), sessions ? tr('added.prep.' + pluralForm(sessions), { n: sessions }) : null].filter(Boolean).join(' · ');
  return { kind: 'exam', title: name, sub };
}

// A weekly activity line ({ name, days, start, end } or one day's entry).
export function weekItem({ name, days, day, start, end }) {
  const list = days || (day ? [day] : []);
  const sub = [tr('added.every', { days: list.map(short).join(', ') }), start ? start + (end ? '–' + end : '') : null].filter(Boolean).join(' · ');
  return { kind: 'week', title: name, sub };
}

