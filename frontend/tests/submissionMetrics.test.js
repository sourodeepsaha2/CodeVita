import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { formatMemory, formatRuntime } from "../src/lib/submissionMetrics.js";

describe("submissionMetrics formatters", () => {
  test("formats sub-second runtimes in milliseconds and longer ones in seconds", () => {
    assert.equal(formatRuntime(0), "0 ms");
    assert.equal(formatRuntime(0.042), "42 ms");
    assert.equal(formatRuntime(1), "1 s");
    assert.equal(formatRuntime(1.25), "1.25 s");
    assert.equal(formatRuntime(2.5), "2.5 s");
  });

  test("returns null for invalid or negative runtimes", () => {
    assert.equal(formatRuntime(-0.1), null);
    assert.equal(formatRuntime(NaN), null);
    assert.equal(formatRuntime(undefined), null);
  });

  test("formats memory in KB below 1 MB and MB at or above 1 MB", () => {
    assert.equal(formatMemory(512), "512 KB");
    assert.equal(formatMemory(1024), "1 MB");
    assert.equal(formatMemory(14540.8), "14.2 MB");
  });

  test("returns null for zero, negative, or invalid memory values", () => {
    assert.equal(formatMemory(0), null);
    assert.equal(formatMemory(-10), null);
    assert.equal(formatMemory(null), null);
  });
});
