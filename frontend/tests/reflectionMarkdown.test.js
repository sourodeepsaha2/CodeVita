import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  exportJournalMarkdown,
  formatReflectionMarkdown,
} from "../src/lib/reflectionMarkdown.js";

describe("reflectionMarkdown helpers", () => {
  test("formats a struggle entry with favorite marker and blocker section", () => {
    const md = formatReflectionMarkdown({
      problem: "Pair Sum",
      outcome: "struggle",
      isFavorite: true,
      confidence: 2,
      reviewCount: 1,
      nextReviewAt: "2026-07-10T09:00:00.000Z",
      approach: "Nested loops over pairs",
      blocker: "Reused the same index",
    });

    assert.match(md, /^## Pair Sum ★/);
    assert.match(md, /\*\*Type\*\*: Retry note/);
    assert.match(md, /\*\*Confidence\*\*: 2\/5/);
    assert.match(md, /\*\*Next review\*\*: 2026-07-10/);
    assert.match(md, /### What I tried\nNested loops over pairs/);
    assert.match(md, /### Blocker\nReused the same index/);
  });

  test("formats a breakthrough entry with breakthrough headings and omits empty blocker", () => {
    const md = formatReflectionMarkdown({
      problem: "Binary Search",
      outcome: "breakthrough",
      isFavorite: false,
      confidence: 5,
      reviewCount: 3,
      nextReviewAt: "2026-08-01T00:00:00.000Z",
      approach: "Maintain invariant lo <= hi",
      blocker: "   ",
    });

    assert.match(md, /^## Binary Search\n/);
    assert.match(md, /\*\*Type\*\*: Breakthrough/);
    assert.match(md, /### Key idea\nMaintain invariant lo <= hi/);
    assert.doesNotMatch(md, /### Next improvement/);
  });

  test("exports a standalone study sheet with header and dividers", () => {
    const empty = exportJournalMarkdown([], "2026-07-01T00:00:00.000Z");
    assert.match(empty, /# AlgoLog Study Notes/);
    assert.match(empty, /Exported 2026-07-01 · 0 entries/);
    assert.match(empty, /No reflections captured yet/);

    const filled = exportJournalMarkdown(
      [
        {
          problem: "Move Zeroes",
          outcome: "practice",
          confidence: 4,
          reviewCount: 0,
          nextReviewAt: "2026-07-08T00:00:00.000Z",
          approach: "Write pointer pass",
          blocker: "",
        },
      ],
      "2026-07-01T00:00:00.000Z",
    );
    assert.match(filled, /Exported 2026-07-01 · 1 entry/);
    assert.match(filled, /## Move Zeroes/);
  });
});
