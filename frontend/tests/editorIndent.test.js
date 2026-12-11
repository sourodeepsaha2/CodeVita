import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { indentSelection, outdentSelection } from "../src/lib/editorIndent.js";

describe("editorIndent helpers", () => {
  test("inserts two spaces at the caret position", () => {
    const result = indentSelection("const x = 1;", 0, 0);
    assert.equal(result.value, "  const x = 1;");
    assert.equal(result.selectionStart, 2);
    assert.equal(result.selectionEnd, 2);
  });

  test("replaces selected range with two spaces on indent", () => {
    const result = indentSelection("fooBARbaz", 3, 6);
    assert.equal(result.value, "foo  baz");
    assert.equal(result.selectionStart, 5);
    assert.equal(result.selectionEnd, 5);
  });

  test("outdents two leading spaces from the active line", () => {
    const input = "function f() {\n    return 1;\n}";
    const cursor = input.indexOf("return");
    const result = outdentSelection(input, cursor, cursor);
    assert.equal(result.value, "function f() {\n  return 1;\n}");
    assert.equal(result.selectionStart, cursor - 2);
  });

  test("outdents a single leading space or tab without removing code", () => {
    const oneSpace = outdentSelection(" return 1;", 4, 4);
    assert.equal(oneSpace.value, "return 1;");
    assert.equal(oneSpace.selectionStart, 3);

    const noIndent = outdentSelection("return 1;", 2, 2);
    assert.equal(noIndent.value, "return 1;");
    assert.equal(noIndent.selectionStart, 2);
  });
});
