const DRAFT_PREFIX = "algolog:draft";

export function getDraftKey(problemId, language) {
  const safeId = encodeURIComponent(String(problemId || "").trim());
  const safeLang = String(language || "javascript").trim().toLowerCase();
  return `${DRAFT_PREFIX}:${safeId}:${safeLang}`;
}

/** Loads a previously saved draft for a problem and language, or null if absent. */
export function loadCodeDraft(problemId, language, storage = globalThis.localStorage) {
  if (!problemId) return null;
  try {
    const stored = storage?.getItem(getDraftKey(problemId, language));
    return typeof stored === "string" ? stored : null;
  } catch {
    return null;
  }
}

/** Saves a draft to storage, or clears it if it matches the starter code. */
export function saveCodeDraft(problemId, language, code, starterCode = "", storage = globalThis.localStorage) {
  if (!problemId) return false;
  const key = getDraftKey(problemId, language);
  try {
    if (!code || code === starterCode) {
      storage?.removeItem(key);
      return false;
    }
    storage?.setItem(key, code);
    return true;
  } catch {
    return false;
  }
}

/** Removes any saved draft for a problem and language. */
export function clearCodeDraft(problemId, language, storage = globalThis.localStorage) {
  if (!problemId) return;
  try {
    storage?.removeItem(getDraftKey(problemId, language));
  } catch {
    /* storage can be unavailable (private mode) */
  }
}
