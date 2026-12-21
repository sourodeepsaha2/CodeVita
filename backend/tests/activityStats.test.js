const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { computeActivityStreaks } = require('../src/utils/activityStats');

const fromAttempts = (counts) => counts.map((attempts, index) => ({
    date: `2026-06-${String(index + 1).padStart(2, '0')}`,
    attempts,
}));

describe('computeActivityStreaks', () => {
    test('returns zeroes for empty or missing activity lists', () => {
        assert.deepEqual(computeActivityStreaks([]), { activeDays: 0, currentStreak: 0, longestStreak: 0 });
        assert.deepEqual(computeActivityStreaks(null), { activeDays: 0, currentStreak: 0, longestStreak: 0 });
    });

    test('calculates current and longest streak when active today', () => {
        const result = computeActivityStreaks(fromAttempts([1, 2, 0, 1, 1, 3]));
        assert.deepEqual(result, { activeDays: 5, currentStreak: 3, longestStreak: 3 });
    });

    test('keeps current streak alive when yesterday was active but today has no attempts yet', () => {
        const result = computeActivityStreaks(fromAttempts([0, 2, 1, 1, 0]));
        assert.deepEqual(result, { activeDays: 3, currentStreak: 3, longestStreak: 3 });
    });

    test('resets current streak to zero after two consecutive inactive days', () => {
        const result = computeActivityStreaks(fromAttempts([1, 1, 1, 1, 0, 0]));
        assert.deepEqual(result, { activeDays: 4, currentStreak: 0, longestStreak: 4 });
    });

    test('tracks longest streak across multiple gaps', () => {
        const result = computeActivityStreaks(fromAttempts([1, 1, 1, 1, 0, 1, 0, 1, 1]));
        assert.deepEqual(result, { activeDays: 7, currentStreak: 2, longestStreak: 4 });
    });
});
