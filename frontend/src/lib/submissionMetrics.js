/** Formats Judge0 execution runtime (in seconds) into a concise ms or s label. */
export function formatRuntime(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < 0) return null;
  if (value < 1) return `${Math.round(value * 1000)} ms`;
  return `${value.toFixed(2).replace(/\.?0+$/, "")} s`;
}

/** Formats Judge0 memory usage (in KB) into a concise KB or MB label. */
export function formatMemory(kilobytes) {
  const value = Number(kilobytes);
  if (!Number.isFinite(value) || value <= 0) return null;
  if (value < 1024) return `${Math.round(value)} KB`;
  return `${(value / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
}
