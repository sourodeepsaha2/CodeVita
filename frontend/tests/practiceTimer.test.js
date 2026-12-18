import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { formatElapsed } from "../src/lib/practiceTimer.js";

describe("formatElapsed", () => {
  test("formats sub-hour durations as MM:SS", () => {
    assert.equal(formatElapsed(0), "00:00");
    assert.equal(formatElapsed(9), "00:09");
    assert.equal(formatElapsed(65), "01:05");
    assert.equal(formatElapsed(3599), "59:59");
  });

  test("switches to HH:MM:SS once one hour is reached", () => {
    assert.equal(formatElapsed(3600), "01:00:00");
    assert.equal(formatElapsed(3661), "01:01:01");
    assert.equal(formatElapsed(36000), "10:00:00");
  });

  test("clamps negative, fractional, and non-finite inputs safely", () => {
    assert.equal(formatElapsed(-15), "00:00");
    assert.equal(formatElapsed(12.9), "00:12");
    assert.equal(formatElapsed(NaN), "00:00");
    assert.equal(formatElapsed(undefined), "00:00");
  });
});
