const INDENT = "  ";

/** Inserts two spaces at the current cursor/selection range. */
export function indentSelection(value, start, end) {
  const nextValue = `${value.slice(0, start)}${INDENT}${value.slice(end)}`;
  const cursor = start + INDENT.length;
  return { value: nextValue, selectionStart: cursor, selectionEnd: cursor };
}

/** Removes up to two leading spaces from the line containing the selection start. */
export function outdentSelection(value, start, end) {
  const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
  const linePrefix = value.slice(lineStart);
  let removed = 0;
  if (linePrefix.startsWith(INDENT)) {
    removed = 2;
  } else if (linePrefix.startsWith(" ") || linePrefix.startsWith("\t")) {
    removed = 1;
  }

  if (removed === 0) {
    return { value, selectionStart: start, selectionEnd: end };
  }

  const nextValue = `${value.slice(0, lineStart)}${value.slice(lineStart + removed)}`;
  const nextStart = Math.max(lineStart, start - removed);
  const nextEnd = Math.max(nextStart, end - removed);
  return { value: nextValue, selectionStart: nextStart, selectionEnd: nextEnd };
}
