import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  createReflection,
  createReflectionBackup,
  getNextReviewAt,
  getReviewIntervalDays,
  parseReflectionBackup,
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
});
