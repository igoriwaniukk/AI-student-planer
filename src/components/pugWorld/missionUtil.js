// Hours until midnight (when today's earn list and the shop reset).
export function hoursToMidnight() {
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, Math.ceil((midnight - now) / 3600000));
}

// The "Earn chests today" rows (EARN in logic.js).
export const EARN_ICON = { exam: '🎯', prep: '📋', plan: '✅', session: '⏱️' };
