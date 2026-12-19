const OUTCOME_LABELS = {
  breakthrough: "Breakthrough",
  struggle: "Retry note",
  practice: "Practice note",
};

function formatDate(isoDate) {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Unknown date";
  return parsed.toISOString().slice(0, 10);
}

/** Formats a single reflection entry as a clean Markdown section. */
export function formatReflectionMarkdown(reflection) {
  const outcome = OUTCOME_LABELS[reflection.outcome] || OUTCOME_LABELS.practice;
  const star = reflection.isFavorite ? " ★" : "";
  const isBreakthrough = reflection.outcome === "breakthrough";
  const approachHeading = isBreakthrough ? "Key idea" : "What I tried";
  const blockerHeading = isBreakthrough ? "Next improvement" : "Blocker";

  const lines = [
    `## ${reflection.problem}${star}`,
    "",
    `- **Type**: ${outcome}`,
    `- **Confidence**: ${reflection.confidence}/5`,
    `- **Reviews completed**: ${Number(reflection.reviewCount) || 0}`,
    `- **Next review**: ${formatDate(reflection.nextReviewAt)}`,
    "",
    `### ${approachHeading}`,
    reflection.approach,
  ];

  if (reflection.blocker && reflection.blocker.trim()) {
    lines.push("", `### ${blockerHeading}`, reflection.blocker.trim());
  }

  return lines.join("\n");
}

/** Exports a list of reflection entries as a standalone Markdown study sheet. */
export function exportJournalMarkdown(reflections, exportedAt = new Date()) {
  const dateLabel = formatDate(exportedAt);
  const header = [
    "# AlgoLog Study Notes",
    "",
    `Exported ${dateLabel} · ${reflections.length} ${reflections.length === 1 ? "entry" : "entries"}`,
  ];

  if (!reflections.length) {
    return [...header, "", "_No reflections captured yet._", ""].join("\n");
  }

  const sections = reflections.map((entry) => formatReflectionMarkdown(entry));
  return `${header.join("\n")}\n\n---\n\n${sections.join("\n\n---\n\n")}\n`;
}
