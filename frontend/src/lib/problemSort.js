export const SORT_OPTIONS = [
  { value: "default", label: "Default order" },
  { value: "difficulty-asc", label: "Easiest first" },
  { value: "difficulty-desc", label: "Hardest first" },
  { value: "title", label: "Title A–Z" },
  { value: "unsolved", label: "Unsolved first" },
];

const DIFFICULTY_RANK = { Easy: 0, Medium: 1, Hard: 2 };
const rank = (problem) => DIFFICULTY_RANK[problem.difficulty] ?? 3;
const byTitle = (a, b) => String(a.title).localeCompare(String(b.title));

/** Returns a new sorted array; never mutates the input. Unknown modes keep server order. */
export function sortProblems(problems, mode = "default") {
  const list = [...problems];
  switch (mode) {
    case "difficulty-asc":
      return list.sort((a, b) => rank(a) - rank(b) || byTitle(a, b));
    case "difficulty-desc":
      return list.sort((a, b) => rank(b) - rank(a) || byTitle(a, b));
    case "title":
      return list.sort(byTitle);
    case "unsolved":
      return list.sort((a, b) => Number(Boolean(a.solved)) - Number(Boolean(b.solved)) || rank(a) - rank(b) || byTitle(a, b));
    default:
      return list;
  }
}
