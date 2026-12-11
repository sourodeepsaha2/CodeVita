import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  createReflection,
  createReflectionBackup,
  getNextReviewAt,
  getReviewIntervalDays,
  parseReflectionBackup,
  scheduleReflectionReview,
  setReflectionFavorite,
  snoozeReflectionReview,
  updateReflection,
} from "../src/lib/reflectionJournal.js";

describe("reflectionJournal helpers", () => {
  test("maps confidence scores 1-5 to spaced review intervals with clamping", () => {
    assert.equal(getReviewIntervalDays(1), 1);
    assert.equal(getReviewIntervalDays(3), 4);
    assert.equal(getReviewIntervalDays(5), 14);
    assert.equal(getReviewIntervalDays(0), 1);
    assert.equal(getReviewIntervalDays(99), 14);
  });

  test("computes ISO nextReviewAt offset from base timestamp", () => {
    const base = new Date("2026-06-01T12:00:00.000Z");
    const next = new Date(getNextReviewAt(4, base));
    const diffDays = Math.round((next.getTime() - base.getTime()) / (1000 * 60 * 60 * 24));
    assert.equal(diffDays, 7);
  });

  test("round-trips a reflection backup JSON payload", () => {
    const entry = createReflection({
      id: "entry-1",
      problem: "Pair Sum",
      approach: "Use a hash map for complements",
      blocker: "Missed duplicate value handling",
      confidence: 3,
      outcome: "struggle",
    });
    const raw = createReflectionBackup([entry]);
    const parsed = parseReflectionBackup(raw);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].problem, "Pair Sum");
    assert.equal(parsed[0].outcome, "struggle");
  });

  test("accepts legacy Code Vita journal backup format", () => {
    const legacyPayload = JSON.stringify({
      format: "code-vita-reflection-journal",
      version: 1,
      exportedAt: "2026-01-01T00:00:00.000Z",
      reflections: [
        {
          id: "legacy-1",
          problem: "Binary Search",
          approach: "Narrow low/high pointers",
          blocker: "Off-by-one boundary",
          confidence: 2,
          createdAt: "2026-01-01T00:00:00.000Z",
          nextReviewAt: "2026-01-03T00:00:00.000Z",
          reviewCount: 0,
        },
      ],
    });
    const parsed = parseReflectionBackup(legacyPayload);
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].id, "legacy-1");
  });

  test("rejects invalid JSON and unsupported backup formats", () => {
    assert.throws(() => parseReflectionBackup("{bad-json"), {
      message: "This file isn’t valid JSON.",
    });
    assert.throws(() => parseReflectionBackup(JSON.stringify({ format: "other", version: 1 })), {
      message: "This file isn’t an AlgoLog journal backup.",
    });
  });

  test("toggles favorite flag and trims edited fields immutably", () => {
    const entry = createReflection({
      id: "entry-2",
      problem: "Move Zeroes",
      approach: "Two pointers",
      blocker: "Lost order",
      confidence: 2,
    });
    const favorited = setReflectionFavorite(entry, true);
    assert.equal(favorited.isFavorite, true);
    assert.equal(entry.isFavorite, false);

    const edited = updateReflection(favorited, {
      problem: "  Move Zeroes  ",
      approach: "  Write pointer  ",
      blocker: "  Swap carefully  ",
    });
    assert.equal(edited.problem, "Move Zeroes");
    assert.equal(edited.approach, "Write pointer");
    assert.equal(edited.blocker, "Swap carefully");
  });

  test("increments reviewCount and updates confidence when reviewed", () => {
    const entry = createReflection({
      id: "entry-3",
      problem: "Climbing Steps",
      approach: "Bottom-up DP",
      blocker: "Base case n=0",
      confidence: 1,
    });
    const reviewed = scheduleReflectionReview(entry, 4);
    assert.equal(reviewed.reviewCount, 1);
    assert.equal(reviewed.confidence, 4);
    assert.equal(typeof reviewed.lastReviewedAt, "string");
  });

  test("snoozes by allowed intervals and rejects unsupported durations", () => {
    const base = new Date("2026-06-01T00:00:00.000Z");
    const entry = createReflection({
      id: "entry-4",
      problem: "Valid Brackets",
      approach: "Use stack",
      blocker: "Unclosed bracket",
      confidence: 2,
    });
    const snoozed = snoozeReflectionReview(entry, 3, base);
    const diffDays = Math.round((new Date(snoozed.nextReviewAt).getTime() - base.getTime()) / (1000 * 60 * 60 * 24));
    assert.equal(diffDays, 3);

    assert.throws(() => snoozeReflectionReview(entry, 5, base), {
      name: "RangeError",
      message: "Choose a snooze period of 1, 3, or 7 days.",
    });
  });
});
