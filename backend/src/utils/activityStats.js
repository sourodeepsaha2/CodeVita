/**
 * Computes six-week practice consistency metrics from an ordered daily activity list.
 * Each entry is expected to have `{ attempts: number }`, ordered oldest to newest (last entry = today).
 * A streak stays alive if the learner practiced today OR yesterday.
 */
function computeActivityStreaks(days = []) {
    if (!Array.isArray(days) || days.length === 0) {
        return { activeDays: 0, currentStreak: 0, longestStreak: 0 };
    }

    let activeDays = 0;
    let longestStreak = 0;
    let running = 0;

    for (const day of days) {
        if ((Number(day?.attempts) || 0) > 0) {
            activeDays += 1;
            running += 1;
            if (running > longestStreak) longestStreak = running;
        } else {
            running = 0;
        }
    }

    let currentStreak = 0;
    let index = days.length - 1;
    // Allow an active streak to continue through today even before today's first submission.
    if ((Number(days[index]?.attempts) || 0) === 0) {
        index -= 1;
    }
    while (index >= 0 && (Number(days[index]?.attempts) || 0) > 0) {
        currentStreak += 1;
        index -= 1;
    }

    return { activeDays, currentStreak, longestStreak };
}

module.exports = { computeActivityStreaks };
