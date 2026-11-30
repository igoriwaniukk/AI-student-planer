import { describe, it, expect, beforeAll } from 'vitest';
import { NUM_TODAY } from './plannerData';
import { setCurrentLang } from './i18n';
import { taskItem, examItem, weekItem, whenLabel, showAdded, ADDED_EVENT } from './addedFx';
import { CHAT_TOOLS } from '../../api/_lib/chat.js';

describe('"Added!" stamp items', () => {
  beforeAll(() => setCurrentLang('en'));

  it('labels days as today / tomorrow / weekday', () => {
    expect(whenLabel(NUM_TODAY)).toBe('Today');
    expect(whenLabel(NUM_TODAY + 1)).toBe('Tomorrow');
    expect(whenLabel(NUM_TODAY + 3)).toMatch(/day$/);
  });

  it('turns a task, a to-do, an exam and a weekly activity into cards', () => {
    expect(taskItem({ category: 'school', title: 'Math homework', day: NUM_TODAY + 1, dur: 30 })).toEqual({ kind: 'task', title: 'Math homework', sub: 'Tomorrow · 30 min' });
    expect(taskItem({ category: 'personal', title: 'Buy a gift', day: NUM_TODAY })).toEqual({ kind: 'todo', title: 'Buy a gift', sub: 'Today' });
    expect(taskItem({ category: 'school', title: 'Reading', repeatDays: ['Poniedziałek', 'Środa'], dur: 20 }).sub).toBe('Every Mon, Wed · 20 min');
    const exam = examItem({ subject: 'Matematyka', title: 'Vectors test', day: NUM_TODAY + 1, sessions: 4 });
    expect(exam).toEqual({ kind: 'exam', title: 'Vectors test', sub: 'Math · Tomorrow · 4 prep sessions planned' });
    expect(examItem({ subject: 'Biologia', title: '', day: NUM_TODAY }).title).toBe('Biology');
    expect(weekItem({ name: 'Swimming', days: ['Wtorek'], start: '18:00', end: '19:30' })).toEqual({ kind: 'week', title: 'Swimming', sub: 'Every Tue · 18:00–19:30' });
  });

  it('showAdded fires one event with every item', () => {
    const had = globalThis.window;
    globalThis.window = new EventTarget();
    const got = [];
    window.addEventListener(ADDED_EVENT, (e) => got.push(e.detail.items));
    showAdded([{ kind: 'task', title: 'A' }, null, { kind: 'exam', title: 'B' }]);
    showAdded([]);
    globalThis.window = had;
    expect(got).toHaveLength(1);
    expect(got[0]).toHaveLength(2);
  });

  it('AI Pulgo can add tasks', () => {
    const t = CHAT_TOOLS.find((x) => x.name === 'add_task');
    expect(t.input_schema.required).toEqual(['title', 'daysUntil']);
  });
});
