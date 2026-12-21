/** Summarizes six-week activity counts and practice streaks for the Progress heatmap. */
export function summarizeActivity(activity = []) {
  if (!Array.isArray(activity) || activity.length === 0) {
    return { activeDays: 0, totalAttempts: 0, currentStreak: 0, longestStreak: 0 };
  }

  let activeDays = 0;
  let totalAttempts = 0;
  let longestStreak = 0;
  let running = 0;

  for (const day of activity) {
    const attempts = Number(day?.attempts) || 0;
    totalAttempts += attempts;
    if (attempts > 0) {
      activeDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  let index = activity.length - 1;
  if ((Number(activity[index]?.attempts) || 0) === 0) {
    index -= 1;
  }
  while (index >= 0 && (Number(activity[index]?.attempts) || 0) > 0) {
    currentStreak += 1;
    index -= 1;
  }

  return { activeDays, totalAttempts, currentStreak, longestStreak };
}
