import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { summarizeActivity } from "../src/lib/activityStreaks.js";

const days = (counts) => counts.map((attempts, i) => ({ date: `2026-06-${String(i + 1).padStart(2, "0")}`, attempts }));

describe("summarizeActivity", () => {
  test("returns zeroes for empty input", () => {
    assert.deepEqual(summarizeActivity([]), {
      activeDays: 0,
      totalAttempts: 0,
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  test("computes active days, total attempts, current streak, and longest streak", () => {
    assert.deepEqual(summarizeActivity(days([2, 1, 0, 3, 1])), {
      activeDays: 4,
      totalAttempts: 7,
      currentStreak: 2,
      longestStreak: 2,
    });
  });

  test("preserves active streak through today before first attempt", () => {
    assert.deepEqual(summarizeActivity(days([1, 2, 1, 0])), {
      activeDays: 3,
      totalAttempts: 4,
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  test("breaks current streak after two inactive days while keeping longest streak", () => {
    assert.deepEqual(summarizeActivity(days([1, 1, 1, 0, 0])), {
      activeDays: 3,
      totalAttempts: 3,
      currentStreak: 0,
      longestStreak: 3,
    });
  });
});
