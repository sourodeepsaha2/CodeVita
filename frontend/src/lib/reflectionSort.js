export const REFLECTION_SORT_OPTIONS = [
  { value: "due", label: "Next due" },
  { value: "confidence-asc", label: "Lowest confidence" },
  { value: "newest", label: "Most recent" },
  { value: "reviews-desc", label: "Most reviewed" },
];

const toTime = (iso) => {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? 0 : time;
};

/** Returns a new sorted array of reflections without mutating the input. */
export function sortReflections(reflections, mode = "due") {
  const list = [...reflections];
  switch (mode) {
    case "confidence-asc":
      return list.sort((a, b) => (Number(a.confidence) || 0) - (Number(b.confidence) || 0) || toTime(a.nextReviewAt) - toTime(b.nextReviewAt));
    case "newest":
      return list.sort((a, b) => toTime(b.createdAt) - toTime(a.createdAt));
    case "reviews-desc":
      return list.sort((a, b) => (Number(b.reviewCount) || 0) - (Number(a.reviewCount) || 0) || toTime(a.nextReviewAt) - toTime(b.nextReviewAt));
    case "due":
    default:
      return list.sort((a, b) => toTime(a.nextReviewAt) - toTime(b.nextReviewAt));
  }
}
