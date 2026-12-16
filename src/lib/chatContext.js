import { upcomingExams, computeStreak, fmt, planFor } from './plannerLogic';
import { NUM_TODAY, RECUR_DAYS } from './plannerData';

// Fired to open the AI Pulgo chat from anywhere (e.g. Home's tip card).
export const OPEN_CHAT_EVENT = 'pulgo-open-chat';
// Fired to close it (e.g. "See my week" after AI Pulgo added things).
export const CLOSE_CHAT_EVENT = 'pulgo-close-chat';
// Fired with { detail: { text } } to let the dog add something straight away
// (the + screen's text box); ChatWidget does the adding.
export const DOG_ASK_EVENT = 'pulgo-dog-ask';
// Fired by the tab bar's + button: opens the "What should I add?" bubble
// (ChatWidget), or closes it when it's already open.
export const OPEN_ASK_EVENT = 'pulgo-open-ask';

// Compact snapshot of the student's plan/goals sent to the AI chat backend
// with each message, instead of the full app state (keeps the request small
// and avoids sending data the assistant has no use for).
export function buildChatContext({ state, weeklyCapacity, profileDefaults, studyHistory, aboutMe = null }) {
  const exams = upcomingExams(state)
    .filter((e) => e.daysUntil >= 0)
    .slice(0, 5)
    .map((e) => {
      const goal = state.examGoals?.[e.id];
      return {
        id: e.id,
        subject: e.subject,
        title: e.title,
        daysUntil: e.daysUntil,
        goal: goal ? `${goal.grade} (${goal.importance})` : null,
      };
    });

  const weekGoalMinutes = upcomingExams(state)
    .filter((e) => e.daysUntil >= 0 && e.daysUntil <= 7)
    .reduce((a, e) => a + (state.examGoals?.[e.id]?.studyMinutes || 0), 0);

  // Only today's plan — an approved plan for tomorrow isn't today's sessions.
  const sched = planFor(state, NUM_TODAY) || {};
  const todaySessions = (state.taskDefs || [])
    .filter((d) => sched[d.id])
    .map((d) => ({
      id: d.id,
      label: d.short || d.subject,
      status: state.taskState?.[d.id]?.status || 'planned',
      start: fmt(sched[d.id].start),
      durationMinutes: sched[d.id].dur,
    }));

  // Today's real date and weekday, so "on Friday" or "next Monday" can be
  // turned into a number of days.
  const now = new Date();
  const today = `${RECUR_DAYS[(now.getDay() + 6) % 7]}, ${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return {
    today,
    exams,
    todaySessions,
    weeklyCapacityMinutes: weeklyCapacity,
    weekGoalMinutes,
    streak: computeStreak(studyHistory || {}),
    studyTime: profileDefaults?.studyTime,
    prioritySubjects: profileDefaults?.prioritySubjects || [],
    aboutMe,
  };
}
