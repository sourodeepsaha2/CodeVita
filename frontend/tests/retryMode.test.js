import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { getBlindRetryUrl, isBlindRetry } from "../src/lib/retryMode.js";

describe("retryMode helpers", () => {
  test("detects blind retry query parameter", () => {
    assert.equal(isBlindRetry("?retry=blind"), true);
    assert.equal(isBlindRetry("?foo=bar&retry=blind"), true);
    assert.equal(isBlindRetry("?retry=normal"), false);
    assert.equal(isBlindRetry(""), false);
  });

  test("builds encoded blind retry problem URL", () => {
    assert.equal(getBlindRetryUrl("abc123"), "/problems/abc123?retry=blind");
    assert.equal(getBlindRetryUrl("two sum/1"), "/problems/two%20sum%2F1?retry=blind");
  });
});
