import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  autoPrepSessions,
  fmt, span, toMinutes, hm, activeIds, lightenForEnergy, buildSchedule, buildRescueSchedule,
  checkBlockConflict, computeStreak, bestStreak, weeklyReview, examAtRisk,
  daySessionBreakdown, weekStats, currentWeekNums, examPrepProgress, sessionClock, dayOpenTasks, wrapUpMinutes, taskShortLabel, studiedToday, localDateKey, buildPrepDayNums, upcomingExams, dayConstraints,
} from './plannerLogic';
import { NUM_TODAY } from './plannerData';
import { setCurrentLang } from './i18n';
import { detectTaskMeta, iconForTask, iconForActivity } from './taskAuto';

const taskDefs = [
  { id: 'math', subject: 'Matematyka', title: 'Funkcje kwadratowe', dur: 60, priority: 'Wysoki priorytet' },
  { id: 'bio', subject: 'Biologia', title: 'Genetyka', dur: 45, priority: 'Normalny priorytet' },
  { id: 'eng', subject: 'Angielski', title: 'Słówka', dur: 30, priority: 'Niższy priorytet' },
];
const allEnabled = { math: true, bio: true, eng: true };
const allPlanned = { math: { status: 'planned' }, bio: { status: 'planned' }, eng: { status: 'planned' } };

// A fixed constraints fixture (rather than the app's real dayConstraints(),
// which reads the student's own bedtime/wake/recurring activities) so these
// tests describe an explicit, stable scenario: earliest start 15:30, one
// blocked activity 18:00–19:00 ("Tenis"), bedtime 22:30.
const constraints = { wakeMinutes: 930, bedtimeMinutes: 1350, blocks: [{ start: 1080, end: 1140, label: 'Tenis' }] };

afterEach(() => setCurrentLang('pl'));

describe('time formatting', () => {
  it('fmt pads and wraps at 24h', () => {
    expect(fmt(930)).toBe('15:30');
    expect(fmt(0)).toBe('00:00');
    expect(fmt(1440)).toBe('00:00');
  });

  it('span joins two fmt() calls with an en dash', () => {
    expect(span(930, 990)).toBe('15:30–16:30');
  });

  it('toMinutes parses HH:MM', () => {
    expect(toMinutes('15:30')).toBe(930);
    expect(toMinutes('00:00')).toBe(0);
  });

  it('hm formats duration per language', () => {
    setCurrentLang('pl');
    expect(hm(90)).toBe('1 godz. 30 min');
    expect(hm(60)).toBe('1 godz.');
    expect(hm(30)).toBe('30 min');
    setCurrentLang('en');
    expect(hm(90)).toBe('1 hr 30 min');
  });
});

describe('activeIds', () => {
  it('excludes disabled tasks and moved/skipped ones', () => {
    expect(activeIds(taskDefs, allEnabled, allPlanned)).toEqual(['math', 'bio', 'eng']);
    expect(activeIds(taskDefs, { math: true, bio: false, eng: true }, allPlanned)).toEqual(['math', 'eng']);
    expect(activeIds(taskDefs, allEnabled, { ...allPlanned, bio: { status: 'moved' } })).toEqual(['math', 'eng']);
    expect(activeIds(taskDefs, allEnabled, { ...allPlanned, eng: { status: 'skipped' } })).toEqual(['math', 'bio']);
  });
});

describe('lightenForEnergy', () => {
  it('leaves duration alone at normal/high energy', () => {
    expect(lightenForEnergy(60, 'Normalna')).toBe(60);
    expect(lightenForEnergy(60, 'Wysoka')).toBe(60);
  });

  it('shortens by ~20% (rounded to 5) at low energy, floored at 15', () => {
    expect(lightenForEnergy(60, 'Niska')).toBe(50);
    expect(lightenForEnergy(20, 'Niska')).toBe(15);
  });
});

describe('buildSchedule', () => {
  it('places active tasks back to back with a break between them', () => {
    const sched = buildSchedule({ taskDefs, tasks: allEnabled, taskState: allPlanned, energy: 'Normalna', pref: 'Wolny wieczór', constraints });
    expect(sched.math).toEqual({ start: 930, dur: 60 });
    expect(sched.bio).toEqual({ start: 930 + 60 + 10, dur: 45 });
    // eng would naturally start at 1055 and run to 1085, straddling the
    // 1080–1140 blocked window ("Tenis"), so it gets pushed to start right
    // when that window ends instead.
    expect(sched.eng).toEqual({ start: 1140, dur: 30 });
  });

  it('jumps a block that would straddle a blocked window to right after it', () => {
    // A single big task starting at 930 would run 930→1130, straddling
    // 1080–1140 — it must be pushed to start at 1140 instead.
    const bigDef = [{ id: 'big', subject: 'Matematyka', title: 'Maraton', dur: 200, priority: 'Wysoki priorytet' }];
    const sched = buildSchedule({
      taskDefs: bigDef, tasks: { big: true }, taskState: { big: { status: 'planned' } }, energy: 'Normalna', pref: 'Wolny wieczór', constraints,
    });
    expect(sched.big.start).toBe(1140);
  });

  it('leaves a session unplanned rather than running past bedtime', () => {
    const bigDef = [{ id: 'big', subject: 'Matematyka', title: 'Maraton', dur: 300, priority: 'Wysoki priorytet' }];
    const sched = buildSchedule({
      taskDefs: bigDef, tasks: { big: true }, taskState: { big: { status: 'planned' } }, energy: 'Normalna', pref: 'Wolny wieczór', constraints,
    });
    expect(sched.big).toBeUndefined();
  });

  it('a chosen start still steps past a fixed activity', () => {
    const sched = buildSchedule({
      taskDefs: [taskDefs[0]], tasks: { math: true }, taskState: { math: { status: 'planned' } }, energy: 'Normalna', pref: 'Wolny wieczór',
      startOverride: { math: 1090 }, constraints,
    });
    expect(sched.math.start).toBe(1140);
  });

  it('respects durOverride and startOverride', () => {
    const sched = buildSchedule({
      taskDefs, tasks: allEnabled, taskState: allPlanned, energy: 'Normalna', pref: 'Wolny wieczór',
      durOverride: { math: 20 }, startOverride: { bio: 1200 }, constraints,
    });
    expect(sched.math.dur).toBe(20);
    expect(sched.bio.start).toBe(1200);
  });

  it('starts from the student\'s own wake time and skips their own recurring activities, not an invented school/tennis schedule', () => {
    const custom = { wakeMinutes: 480, bedtimeMinutes: 1320, blocks: [{ start: 600, end: 660, label: 'Poranny bieg' }] };
    const oneTask = [{ id: 'x', subject: 'Fizyka', title: 'Kinematyka', dur: 30, priority: 'Wysoki priorytet' }];
    const sched = buildSchedule({ taskDefs: oneTask, tasks: { x: true }, taskState: { x: { status: 'planned' } }, energy: 'Normalna', pref: 'Wolny wieczór', constraints: custom });
    expect(sched.x).toEqual({ start: 480, dur: 30 });
  });
});

describe('checkBlockConflict', () => {
  const def = (id) => taskDefs.find((t) => t.id === id);

  it('flags a start before the student\'s wake time', () => {
    expect(checkBlockConflict('math', 800, 30, {}, def, constraints)).toEqual({ key: 'block.conflictWake', vars: { time: '15:30' } });
  });

  it('flags anything overlapping a blocked recurring activity, naming it', () => {
    expect(checkBlockConflict('math', 1060, 30, {}, def, constraints)).toEqual({ key: 'block.conflictActivity', vars: { name: 'Tenis' } });
  });

  it('flags anything ending after the student\'s bedtime', () => {
    expect(checkBlockConflict('math', 1340, 20, {}, def, constraints)).toEqual({ key: 'block.conflictSleep', vars: { time: '22:30' } });
  });

  it('flags overlap with another scheduled block, naming its subject', () => {
    const schedule = { bio: { start: 930, dur: 60 } };
    expect(checkBlockConflict('math', 960, 30, schedule, def, constraints)).toEqual({ key: 'block.conflictOther', vars: { subject: 'Biologia' } });
  });

  it('allows a valid, non-overlapping time', () => {
    const schedule = { bio: { start: 930, dur: 60 } };
    expect(checkBlockConflict('math', 1000, 30, schedule, def, constraints)).toBeNull();
  });
});

describe('buildRescueSchedule', () => {
  it('keeps everything at full length when the budget covers it', () => {
    const { schedule, decisions } = buildRescueSchedule({
      taskDefs, tasks: allEnabled, taskState: allPlanned, energy: 'Normalna', availableMinutes: 300, constraints,
    });
    expect(Object.keys(schedule)).toHaveLength(3);
    expect(decisions).toEqual({ math: 'kept', bio: 'kept', eng: 'kept' });
    expect(schedule.math.dur).toBe(60);
  });

  it('protects higher-priority tasks first when the budget is tight, staying within budget', () => {
    const { schedule, decisions } = buildRescueSchedule({
      taskDefs, tasks: allEnabled, taskState: allPlanned, energy: 'Normalna', availableMinutes: 70, constraints,
    });
    const totalDur = Object.values(schedule).reduce((a, b) => a + b.dur, 0);
    expect(totalDur).toBeLessThanOrEqual(70);
    // Highest priority (math) must never be the one dropped while a lower one is kept.
    expect(decisions.math).not.toBe('moved');
  });

  it('marks a task moved once the sleep bound would otherwise be exceeded', () => {
    const lateDefs = [{ id: 'a', subject: 'Matematyka', title: 'A', dur: 300, priority: 'Wysoki priorytet' }, { id: 'b', subject: 'Biologia', title: 'B', dur: 300, priority: 'Normalny priorytet' }];
    const { decisions } = buildRescueSchedule({
      taskDefs: lateDefs, tasks: { a: true, b: true }, taskState: { a: { status: 'planned' }, b: { status: 'planned' } },
      energy: 'Normalna', availableMinutes: 600, constraints,
    });
    expect(decisions.b).toBe('moved');
  });
});

describe('computeStreak / weeklyReview', () => {
  function isoDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  it('counts consecutive completed days ending yesterday when today has no entry', () => {
    const history = { [isoDaysAgo(1)]: { completed: true }, [isoDaysAgo(2)]: { completed: true }, [isoDaysAgo(3)]: { completed: false } };
    expect(computeStreak(history)).toBe(2);
  });

  it('returns 0 for an empty history', () => {
    expect(computeStreak({})).toBe(0);
  });

  it('finds the longest run of completed days, across months and with gaps', () => {
    const history = {
      '2026-01-30': { completed: true }, '2026-01-31': { completed: true }, '2026-02-01': { completed: true },
      '2026-02-03': { completed: true }, '2026-02-04': { completed: false }, '2026-02-05': { completed: true },
    };
    expect(bestStreak(history)).toBe(3);
    expect(bestStreak({})).toBe(0);
  });

  it('sums planned/actual minutes and computes a completion rate over the last 7 days', () => {
    const history = {
      [isoDaysAgo(0)]: { plannedMin: 60, actualMin: 50, completed: true },
      [isoDaysAgo(1)]: { plannedMin: 40, actualMin: 40, completed: true },
    };
    const review = weeklyReview(history);
    expect(review.plannedMin).toBe(100);
    expect(review.actualMin).toBe(90);
    expect(review.completedDays).toBe(2);
    expect(review.trackedDays).toBe(2);
    expect(review.rate).toBe(100);
  });
});

describe('examAtRisk', () => {
  const state = { taskState: {} };

  it('is false once the exam has already happened', () => {
    expect(examAtRisk(state, { id: 'x', daysUntil: 0 }, { studyMinutes: 500 })).toBe(false);
  });

  it('is false without a goal', () => {
    expect(examAtRisk(state, { id: 'x', daysUntil: 3 }, null)).toBe(false);
  });

  it('flags a goal that cannot fit at ~90 min/day in the remaining days', () => {
    expect(examAtRisk(state, { id: 'x', daysUntil: 2 }, { studyMinutes: 500 })).toBe(true);
  });

  it('does not flag a goal that comfortably fits', () => {
    expect(examAtRisk(state, { id: 'x', daysUntil: 10 }, { studyMinutes: 200 })).toBe(false);
  });
});

describe('daySessionBreakdown / weekStats / examPrepProgress', () => {
  const week = currentWeekNums();
  const defs = [
    { id: 'a', category: 'school', subject: 'Angielski', title: 'A', dur: 30, color: '#f7a' },
    { id: 'b', category: 'school', subject: 'Matematyka', title: 'B', dur: 40, day: week[0], color: '#8fb' },
    { id: 'p', category: 'personal', title: 'Read book' },
    { id: 'old', category: 'school', subject: 'Biologia', title: 'Old', dur: 20 },
  ];
  const state = {
    taskDefs: defs,
    tasks: { p: true },
    taskState: {
      a: { status: 'completed', actual: 45, day: NUM_TODAY },
      b: { status: 'completed', actual: 15, day: week[0] },
      p: { doneDay: NUM_TODAY },
      old: { status: 'completed', actual: 50, day: week[0] - 1 },
    },
    // Only tomorrow has a plan — today's sessions aren't in any.
    plans: { [NUM_TODAY + 1]: {} },
    examSessions: { ex1: [{ dur: 30 }, { dur: 30, done: true }, { dur: 30 }, { dur: 30 }] },
  };

  it('counts a session finished today even when it is not in the active plan', () => {
    const r = daySessionBreakdown(state, NUM_TODAY);
    expect(r.done).toEqual([]);
    // b was finished on Monday, which is today when the tests run on a Monday.
    expect(r.offPlanDone).toEqual(NUM_TODAY === week[0] ? ['a', 'b'] : ['a']);
  });

  it('sums this week\'s minutes, finished tasks and subject shares', () => {
    const r = weekStats(state);
    expect(r.days).toHaveLength(7);
    expect(r.days.find((d) => d.num === NUM_TODAY).minutes).toBe(NUM_TODAY === week[0] ? 60 : 45);
    expect(r.total).toBe(60);
    expect(r.tasksDone).toBe(3);
    expect(r.subjects.map((x) => [x.subject, x.pct])).toEqual([['Angielski', 75], ['Matematyka', 25]]);
  });

  it('measures exam prep by finished prep sessions', () => {
    const s = { ...state, taskState: { ...state.taskState, 'examsession-ex1-0': { status: 'completed' } } };
    expect(examPrepProgress(s, 'ex1')).toEqual({ done: 2, total: 4, pct: 50 });
    expect(examPrepProgress(s, 'none')).toEqual({ done: 0, total: 0, pct: 0 });
  });
});

describe('sessionClock', () => {
  const base = { activeTask: 'eng', taskDefs: [{ id: 'eng', dur: 30 }], plans: { [NUM_TODAY]: { eng: { start: 900, dur: 60 } } } };
  const T = 1_000_000_000_000;

  it('counts down the planned block while running', () => {
    const c = sessionClock({ ...base, sessionStart: T - 14 * 60000 - 13000, sessionElapsedMs: 0, sessionBeganAt: T - 14 * 60000 - 13000 }, T);
    expect(c.label).toBe('45:47');
    expect(c.totalMin).toBe(60);
    expect(c.paused).toBe(false);
    expect(c.endsAt).toBe(T + c.remainingMs);
  });

  it('stops while paused and adds "+1 min" taps to the length', () => {
    const c = sessionClock({ ...base, sessionStart: null, sessionElapsedMs: 10 * 60000, sessionExtraMin: 2 }, T);
    expect(c.paused).toBe(true);
    expect(c.totalMin).toBe(62);
    expect(c.label).toBe('52:00');
    expect(c.endsAt).toBe(T + 52 * 60000);
  });

  it('counts up once over time', () => {
    const c = sessionClock({ ...base, sessionStart: T - 62 * 60000 - 14000, sessionElapsedMs: 0 }, T);
    expect(c.overtime).toBe(true);
    expect(c.label).toBe('+2:14');
    expect(c.remainingFrac).toBe(0);
    expect(c.endsAt).toBe(T);
  });
});

describe('dayOpenTasks / wrapUpMinutes / taskShortLabel', () => {
  const base = {
    taskDefs: [
      { id: 'hw', category: 'school', subject: 'Inny', title: 'Homework', dur: 30, day: NUM_TODAY },
      { id: 'rb', category: 'personal', title: 'Read book' },
      { id: 'walk', category: 'personal', title: 'Walk', repeatDays: [] , day: NUM_TODAY },
      { id: 'tmr', category: 'school', subject: 'Matematyka', title: 'Algebra', dur: 40 },
    ],
    tasks: { hw: true, rb: false, walk: true, tmr: true },
    taskState: { hw: { status: 'completed', day: NUM_TODAY } },
    plans: { [NUM_TODAY]: { hw: { start: 900, dur: 30 } } },
  };

  it('keeps the day open while a to-do or unplanned task is left', () => {
    expect(dayOpenTasks(base).map((d) => d.id)).toEqual(['rb', 'tmr']);
  });

  it('ignores ticked, let-go and other-day-plan tasks', () => {
    const s = { ...base, tasks: { ...base.tasks, rb: true }, taskState: { ...base.taskState, tmr: { status: 'skipped', day: NUM_TODAY } } };
    expect(dayOpenTasks(s)).toEqual([]);
    const tomorrowPlan = { ...base, plans: { ...base.plans, [NUM_TODAY + 1]: { tmr: { start: 900, dur: 40 } } }, tasks: { ...base.tasks, rb: true } };
    expect(dayOpenTasks(tomorrowPlan).map((d) => d.id)).toEqual([]);
  });

  it('wraps up an hour before bedtime, 23:00 for a bedtime after midnight', () => {
    expect(wrapUpMinutes('22:30')).toBe(21 * 60 + 30);
    expect(wrapUpMinutes('00:30')).toBe(23 * 60);
    expect(wrapUpMinutes(undefined)).toBe(21 * 60 + 30);
  });

  it('labels a task with its subject in the current language', () => {
    const t = (k) => ({ 'value.inny': 'Other' }[k] || '');
    const tl = (k) => (k === undefined ? '' : t(k));
    expect(taskShortLabel(tl, { id: 'x', category: 'school', subject: 'Inny', title: 'Homework' }).endsWith(' — Homework')).toBe(true);
    expect(taskShortLabel(tl, { id: 'y', category: 'personal', title: 'Read book' })).toBe('Read book');
  });
});

// Study days are keyed by the local calendar date, so they behave the same
// in any time zone (run with TZ=Europe/Warsaw to cover the Polish case).
describe('study days use the local date', () => {
  afterEach(() => vi.useRealTimers());
  const key = (y, m, d) => localDateKey(new Date(y, m - 1, d, 12));

  it('just after midnight, today is the new day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 8, 27, 0, 30));
    expect(studiedToday({ [key(2026, 9, 26)]: { completed: true } })).toBe(false);
    expect(computeStreak({ [key(2026, 9, 26)]: { completed: true }, [key(2026, 9, 25)]: { completed: true } })).toBe(2);
  });

  it('counts each day once across the clock changes', () => {
    vi.useFakeTimers();
    for (const [y, m, d] of [[2026, 10, 26], [2027, 3, 29]]) {
      vi.setSystemTime(new Date(y, m - 1, d, 1, 30));
      const history = {};
      for (let i = 1; i <= 10; i++) history[key(y, m, d - i)] = { completed: true };
      expect(computeStreak(history)).toBe(10);
    }
  });
});

describe('exam dates and prep days', () => {
  it('an exam in N days is N days away and on that day', () => {
    const exam = { id: 'e', subject: 'Chemia', title: 'Test', day: NUM_TODAY + 3, v: 2 };
    expect(upcomingExams({ customExams: [exam] })[0].daysUntil).toBe(3);
  });

  it('never puts a prep session on or after the exam', () => {
    for (const daysAway of [1, 2, 3, 11]) {
      const examDay = NUM_TODAY + daysAway;
      const days = buildPrepDayNums(5, examDay);
      expect(days).toHaveLength(5);
      days.forEach((d) => {
        expect(d).toBeGreaterThanOrEqual(NUM_TODAY);
        expect(d).toBeLessThan(examDay);
      });
    }
  });
});

describe('bedtime and restart-day rules', () => {
  it('a bedtime after midnight still leaves the evening free', () => {
    const c = dayConstraints({ wake: '08:00', bedtime: '00:30' });
    expect(c.bedtimeMinutes).toBe(24 * 60 + 30);
    expect(checkBlockConflict('x', 19 * 60, 60, {}, () => ({ subject: '' }), c)).toBeNull();
  });

  it('a task moved off one day can still be planned on another', () => {
    const defs = [{ id: 'a', category: 'school', subject: 'Inny', title: 'A', dur: 30 }];
    const state = { a: { status: 'moved', day: NUM_TODAY } };
    expect(activeIds(defs, { a: true }, state, NUM_TODAY)).toEqual([]);
    expect(activeIds(defs, { a: true }, state, NUM_TODAY + 1)).toEqual(['a']);
  });
});

describe('task keyword detection', () => {
  it('does not turn chores into History', () => {
    for (const name of ['Cooking dinner', 'Kupić warzywa', 'Pay for parking', 'Wyjazd do Warszawy']) {
      expect(detectTaskMeta(name).category).toBe('personal');
    }
  });

  it('still recognises real subjects and icons', () => {
    expect(detectTaskMeta('Notes about the war and the king')).toEqual({ category: 'school', subject: 'Historia' });
    expect(detectTaskMeta('Biologia — komórki').subject).toBe('Biologia');
    expect(detectTaskMeta('Praca domowa z polskiego').category).toBe('school');
    expect(iconForTask({ category: 'personal', title: 'Read book' })).toBe('📚');
    expect(iconForTask({ category: 'personal', title: 'Buy bread' })).toBe('📝');
    expect(iconForActivity('Birthday party')).toBe(null);
    expect(iconForActivity('School')).toBe('🏫');
    expect(iconForActivity('Lekcja gitary')).toBe('🎸');
    expect(iconForActivity('Trening piłki nożnej')).toBe('⚽');
  });
});

describe('autoPrepSessions (exam added by the AI)', () => {
  it('exam tomorrow: sessions today, adding up to about the study time', () => {
    const list = autoPrepSessions(120, 1);
    expect(list.length).toBe(2);
    expect(list.every((x) => x.day === NUM_TODAY)).toBe(true);
    expect(list.reduce((a, x) => a + x.dur, 0)).toBe(120);
  });
  it('exam in a week: spread from tomorrow to the day before, ending with a self-test', () => {
    const list = autoPrepSessions(180, 7);
    expect(list.length).toBe(5);
    expect(list[0].day).toBe(NUM_TODAY + 1);
    expect(list.at(-1).day).toBe(NUM_TODAY + 6);
    expect(list.every((x) => x.dur >= 20 && x.dur <= 90 && !x.done)).toBe(true);
    expect(new Set(list.map((x) => x.title)).size).toBeGreaterThan(1);
  });
  it('never more than 6 sessions or 2 a day', () => {
    expect(autoPrepSessions(1000, 30).length).toBe(6);
    expect(autoPrepSessions(600, 2).length).toBe(2);
  });
});
