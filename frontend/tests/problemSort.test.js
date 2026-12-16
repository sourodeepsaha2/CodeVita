import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { SORT_OPTIONS, loadSortPreference, saveSortPreference, sortProblems } from "../src/lib/problemSort.js";

const problems = [
  { title: "Pair Sum", difficulty: "Easy", solved: true },
  { title: "Maximum Subarray", difficulty: "Medium", solved: false },
  { title: "Binary Search", difficulty: "Easy", solved: false },
  { title: "Zigzag", difficulty: "Hard", solved: false },
];
const titles = (list) => list.map((item) => item.title);

describe("sortProblems", () => {
  test("keeps server order by default and for unknown modes", () => {
    assert.deepEqual(titles(sortProblems(problems)), titles(problems));
    assert.deepEqual(titles(sortProblems(problems, "nope")), titles(problems));
  });

  test("never mutates the input array", () => {
    const copy = [...problems];
    sortProblems(problems, "title");
    assert.deepEqual(problems, copy);
  });

  test("sorts by difficulty with title tiebreaker", () => {
    assert.deepEqual(titles(sortProblems(problems, "difficulty-asc")), ["Binary Search", "Pair Sum", "Maximum Subarray", "Zigzag"]);
    assert.deepEqual(titles(sortProblems(problems, "difficulty-desc")), ["Zigzag", "Maximum Subarray", "Binary Search", "Pair Sum"]);
  });

  test("sorts alphabetically by title", () => {
    assert.deepEqual(titles(sortProblems(problems, "title")), ["Binary Search", "Maximum Subarray", "Pair Sum", "Zigzag"]);
  });

  test("puts unsolved problems first, easiest within each group", () => {
    assert.deepEqual(titles(sortProblems(problems, "unsolved")), ["Binary Search", "Maximum Subarray", "Zigzag", "Pair Sum"]);
  });

  test("exposes a default option first", () => {
    assert.equal(SORT_OPTIONS[0].value, "default");
  });
});

describe("sort preference storage", () => {
  const makeStorage = (initial = {}) => {
    const data = { ...initial };
    return { getItem: (key) => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
  };

  test("round-trips a valid mode", () => {
    const storage = makeStorage();
    saveSortPreference("title", storage);
    assert.equal(loadSortPreference(storage), "title");
  });

  test("falls back to default for unknown values or throwing storage", () => {
    assert.equal(loadSortPreference(makeStorage({ "algolog:problemSort": "bogus" })), "default");
    const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
    assert.equal(loadSortPreference(broken), "default");
    assert.doesNotThrow(() => saveSortPreference("title", broken));
  });
});
