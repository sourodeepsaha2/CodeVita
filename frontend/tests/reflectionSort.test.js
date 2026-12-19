import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { REFLECTION_SORT_OPTIONS, sortReflections } from "../src/lib/reflectionSort.js";

const entries = [
  { id: "a", confidence: 4, reviewCount: 1, createdAt: "2026-06-01T00:00:00Z", nextReviewAt: "2026-06-10T00:00:00Z" },
  { id: "b", confidence: 1, reviewCount: 3, createdAt: "2026-06-03T00:00:00Z", nextReviewAt: "2026-06-05T00:00:00Z" },
  { id: "c", confidence: 2, reviewCount: 0, createdAt: "2026-06-05T00:00:00Z", nextReviewAt: "2026-06-04T00:00:00Z" },
];
const ids = (list) => list.map((item) => item.id);

describe("sortReflections", () => {
  test("sorts by nextReviewAt ascending by default and for unknown modes", () => {
    assert.deepEqual(ids(sortReflections(entries)), ["c", "b", "a"]);
    assert.deepEqual(ids(sortReflections(entries, "unknown")), ["c", "b", "a"]);
  });

  test("never mutates the input array", () => {
    const copy = [...entries];
    sortReflections(entries, "newest");
    assert.deepEqual(entries, copy);
  });

  test("sorts by lowest confidence first with nextReviewAt tiebreaker", () => {
    assert.deepEqual(ids(sortReflections(entries, "confidence-asc")), ["b", "c", "a"]);
  });

  test("sorts by most recently created", () => {
    assert.deepEqual(ids(sortReflections(entries, "newest")), ["c", "b", "a"]);
  });

  test("sorts by most reviews completed", () => {
    assert.deepEqual(ids(sortReflections(entries, "reviews-desc")), ["b", "a", "c"]);
  });

  test("places next due first in sort options", () => {
    assert.equal(REFLECTION_SORT_OPTIONS[0].value, "due");
  });
});
