import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  clearCodeDraft,
  getDraftKey,
  loadCodeDraft,
  saveCodeDraft,
} from "../src/lib/codeDrafts.js";

const makeStorage = () => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
};

describe("codeDrafts helpers", () => {
  test("builds normalized per-problem and per-language storage keys", () => {
    assert.equal(getDraftKey("prob-42", "JavaScript"), "algolog:draft:prob-42:javascript");
    assert.equal(getDraftKey("two sum", "C++"), "algolog:draft:two%20sum:c++");
  });

  test("round-trips saved drafts and isolates languages", () => {
    const storage = makeStorage();
    assert.equal(saveCodeDraft("p1", "javascript", "console.log(1);", "// starter", storage), true);
    assert.equal(loadCodeDraft("p1", "javascript", storage), "console.log(1);");
    assert.equal(loadCodeDraft("p1", "java", storage), null);
  });

  test("removes draft when code matches starter template or is cleared", () => {
    const storage = makeStorage();
    saveCodeDraft("p1", "javascript", "const a = 1;", "// starter", storage);
    assert.equal(saveCodeDraft("p1", "javascript", "// starter", "// starter", storage), false);
    assert.equal(loadCodeDraft("p1", "javascript", storage), null);

    saveCodeDraft("p1", "javascript", "const b = 2;", "// starter", storage);
    clearCodeDraft("p1", "javascript", storage);
    assert.equal(loadCodeDraft("p1", "javascript", storage), null);
  });

  test("handles throwing storage gracefully without crashing", () => {
    const broken = {
      getItem() { throw new Error("denied"); },
      setItem() { throw new Error("denied"); },
      removeItem() { throw new Error("denied"); },
    };
    assert.equal(loadCodeDraft("p1", "javascript", broken), null);
    assert.equal(saveCodeDraft("p1", "javascript", "x", "", broken), false);
    assert.doesNotThrow(() => clearCodeDraft("p1", "javascript", broken));
  });
});
