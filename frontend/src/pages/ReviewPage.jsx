import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { createReflection, loadReflections, clearReflections, getReviewIntervalDays, createReflectionBackup, parseReflectionBackup, SNOOZE_OPTIONS } from "../lib/reflectionJournal";
import { listReflections, createRemoteReflection, importRemoteReflections, updateRemoteReflection, reviewRemoteReflection, snoozeRemoteReflection, deleteRemoteReflection } from "../lib/reflectionApi";
import { exportJournalMarkdown, formatReflectionMarkdown } from "../lib/reflectionMarkdown";
import { REFLECTION_SORT_OPTIONS, sortReflections } from "../lib/reflectionSort";
import { getBlindRetryUrl } from "../lib/retryMode";
import "./ReviewPage.css";

const VALID_QUEUE_FILTERS = ["due", "upcoming", "saved", "breakthrough", "struggle"];

export default function ReviewPage() {
  useDocumentTitle("Reflection Journal");
  const [searchParams, setSearchParams] = useSearchParams();
  const urlFilter = searchParams.get("filter");
  const queueFilter = VALID_QUEUE_FILTERS.includes(urlFilter) ? urlFilter : "all";
  const setQueueFilter = (nextFilter) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextFilter === "all") {
      nextParams.delete("filter");
    } else {
      nextParams.set("filter", nextFilter);
    }
    setSearchParams(nextParams, { replace: true });
  };
  const [reflections, setReflections] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [journalError, setJournalError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [sortOrder, setSortOrder] = useState("due");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [backupMessage, setBackupMessage] = useState("");
  const [favoriteMessage, setFavoriteMessage] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const backupInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        let entries = await listReflections();
        if (active) setReflections(entries);

        const localEntries = loadReflections();
        const knownClientIds = new Set(entries.map((entry) => entry.clientId).filter(Boolean));
        const unclaimedEntries = localEntries.filter((entry) => !knownClientIds.has(entry.clientId || entry.id));
        if (unclaimedEntries.length) {
          try {
            await importRemoteReflections(unclaimedEntries);
          } catch (error) {
            if (active) setBackupMessage(`Could not move your local journal into this account: ${error.message}`);
            return;
          }
          setBackupMessage(clearReflections()
            ? `Moved ${unclaimedEntries.length} local ${unclaimedEntries.length === 1 ? "reflection" : "reflections"} into your account journal.`
            : "Copied your local journal into your account, but this browser couldn’t clear its old copy.");
          entries = await listReflections();
          if (active) setReflections(entries);
        }
      } catch (error) {
        if (active) setJournalError(error.message || "Could not load your account journal.");
      } finally {
        if (active) setPageLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const addReflection = async (reflection) => {
    try {
      const saved = await createRemoteReflection(reflection);
      setReflections((current) => [saved, ...current.filter((entry) => entry.id !== saved.id)]);
      setMutationError("");
      return true;
    } catch (error) {
      setMutationError(error.message || "Could not save this reflection.");
      return false;
    }
  };

  const replaceReflection = (updated) => {
    setReflections((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
  };

  const markReviewed = async (id) => {
    try {
      replaceReflection(await reviewRemoteReflection(id));
      setReviewMessage("Review saved. Your next revisit is scheduled.");
      setMutationError("");
    } catch (error) {
      setMutationError(error.message || "Could not save this review.");
    }
  };

  const snoozeReview = async (id, days) => {
    const reflection = reflections.find((entry) => entry.id === id);
    if (!reflection) return;
    try {
      const updated = await snoozeRemoteReflection(id, days);
      replaceReflection(updated);
      setMutationError("");
      setReviewMessage(`${reflection.problem} snoozed until ${formatReviewDate(updated.nextReviewAt)}.`);
    } catch (error) {
      setMutationError(error.message || "Could not snooze this review.");
    }
  };

  const removeReflection = async (id) => {
    try {
      await deleteRemoteReflection(id);
      setReflections((current) => current.filter((entry) => entry.id !== id));
      setMutationError("");
    } catch (error) {
      setMutationError(error.message || "Could not delete this reflection.");
    }
  };

  const toggleFavorite = async (id) => {
    const reflection = reflections.find((entry) => entry.id === id);
    if (!reflection) return;
    try {
      replaceReflection(await updateRemoteReflection(id, { isFavorite: !reflection.isFavorite }));
      setMutationError("");
      setFavoriteMessage(`${reflection.problem} ${reflection.isFavorite ? "removed from" : "added to"} saved reflections.`);
    } catch (error) {
      setMutationError(error.message || "Could not update this saved reflection.");
    }
  };

  const saveEditedReflection = async (id, values) => {
    try {
      replaceReflection(await updateRemoteReflection(id, values));
      setMutationError("");
      setEditingId(null);
      return true;
    } catch (error) {
      setMutationError(error.message || "Could not update this reflection.");
      return false;
    }
  };

  const exportBackup = () => {
    const blob = new Blob([createReflectionBackup(reflections)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `algolog-journal-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setBackupMessage("Journal backup downloaded.");
  };

  const exportMarkdown = () => {
    const blob = new Blob([exportJournalMarkdown(reflections)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `algolog-study-notes-${new Date().toISOString().slice(0, 10)}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setBackupMessage("Study notes exported as Markdown.");
  };

  const copyReflectionMarkdown = async (reflection) => {
    try {
      await navigator.clipboard?.writeText(formatReflectionMarkdown(reflection));
      setCopiedId(reflection.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === reflection.id ? null : current));
      }, 1500);
    } catch {
      setBackupMessage("Could not access the clipboard to copy this note.");
    }
  };

  const importBackup = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const imported = parseReflectionBackup(await file.text());
      const existingIds = new Set(reflections.map((reflection) => reflection.clientId || reflection.id));
      const additions = imported.filter((reflection) => {
        const clientId = reflection.clientId || reflection.id;
        if (existingIds.has(clientId)) return false;
        existingIds.add(clientId);
        return true;
      });
      if (additions.length) {
        const result = await importRemoteReflections(additions);
        setReflections(await listReflections());
        setBackupMessage(`Imported ${result.imported} ${result.imported === 1 ? "entry" : "entries"}. Existing entries were kept.`);
      } else {
        setBackupMessage("This backup has no new entries. Your journal is unchanged.");
      }
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : "Couldn’t import this journal backup.");
    }
  };

  if (pageLoading) return <main className="review-page"><header className="review-header"><p className="review-eyebrow">LEARN FROM EVERY ATTEMPT</p><h1>Your reflection journal</h1><p>Loading your account journal…</p></header></main>;
  if (journalError && reflections.length === 0) return <main className="review-page"><header className="review-header"><p className="review-eyebrow">LEARN FROM EVERY ATTEMPT</p><h1>Your reflection journal</h1></header><div className="review-filter-empty glass-card" role="alert">{journalError}{journalError.includes("Authentication") || journalError.toLowerCase().includes("session") ? <> <Link to="/login">Sign in</Link> to open your journal.</> : null}</div></main>;

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredReflections = reflections
    .filter((reflection) => !normalizedQuery ||
      [reflection.problem, reflection.approach, reflection.blocker]
        .some((value) => value.toLocaleLowerCase().includes(normalizedQuery))
    )
    .filter((reflection) => {
      if (queueFilter === "all") return true;
      if (queueFilter === "saved") return Boolean(reflection.isFavorite);
      if (queueFilter === "breakthrough") return reflection.outcome === "breakthrough";
      if (queueFilter === "struggle") return reflection.outcome === "struggle";
      const due = new Date(reflection.nextReviewAt) <= now;
      return queueFilter === "due" ? due : !due;
    });
  const visibleReflections = sortReflections(filteredReflections, sortOrder);
  const dueCount = reflections.filter((reflection) => new Date(reflection.nextReviewAt) <= now).length;
  const completedReviews = reflections.reduce((total, reflection) => total + (Number(reflection.reviewCount) || 0), 0);

  return (
    <main className="review-page">
      <header className="review-header">
        <p className="review-eyebrow">LEARN FROM EVERY ATTEMPT</p>
        <h1>Your reflection journal</h1>
        <p>Your reflections and review schedule stay with your account when you sign in elsewhere.</p>
      </header>
      <section className="journal-backup" aria-label="Journal backup">
        <div>
          <h2>Keep a copy of your journal</h2>
          <p>Export your account entries or restore them from an AlgoLog backup.</p>
        </div>
        <div className="journal-backup-actions">
          <button type="button" className="btn-outline-cv" onClick={exportMarkdown} disabled={reflections.length === 0}>Export Markdown</button>
          <button type="button" className="btn-outline-cv" onClick={exportBackup}>Download backup</button>
          <button type="button" className="btn-outline-cv" onClick={() => backupInputRef.current?.click()}>Import backup</button>
          <input ref={backupInputRef} type="file" accept=".json,application/json" onChange={importBackup} aria-label="Choose an AlgoLog journal backup" hidden />
        </div>
        {backupMessage && <p className="journal-backup-message" role="status">{backupMessage}</p>}
      </section>
      <section className="review-summary-grid" aria-label="Journal progress">
        <div className="review-summary-card"><span>IN YOUR JOURNAL</span><strong>{reflections.length}</strong><small>{reflections.length === 1 ? "problem" : "problems"} captured</small></div>
        <div className={`review-summary-card${dueCount ? " has-due" : ""}`}><span>READY TO REVISIT</span><strong>{dueCount}</strong><small>{dueCount === 1 ? "review is due" : "reviews are due"}</small></div>
        <div className="review-summary-card"><span>REVIEWS COMPLETED</span><strong>{completedReviews}</strong><small>revisits logged</small></div>
      </section>
      <section className="reflection-form-card glass-card" aria-labelledby="reflection-form-title">
        <div className="review-card-heading">
          <span className="review-heading-icon" aria-hidden="true">✎</span>
          <div>
            <h2 id="reflection-form-title">Capture a reflection</h2>
            <p>Write down what you learned while it’s fresh.</p>
          </div>
        </div>
        <ReflectionForm onAdd={addReflection} />
        {mutationError && <p className="reflection-storage-error" role="alert">{mutationError}</p>}
      </section>
      <section className="reflection-list-section" aria-labelledby="review-list-title">
        <div className="review-list-heading">
          <div>
            <p className="review-eyebrow">YOUR PRACTICE</p>
            <h2 id="review-list-title">Review queue <span>{normalizedQuery ? `${visibleReflections.length}/${reflections.length}` : reflections.length}</span></h2>
          </div>
          <div className="review-list-tools">
            <label className="review-search">
              <span className="sr-only">Search journal entries</span>
              <input type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search problems and notes" />
            </label>
            <label className="review-sort">
              <span className="sr-only">Sort review queue</span>
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
                {REFLECTION_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <div className="review-filters" role="group" aria-label="Filter review queue">
              {[{ id: "all", label: "All" }, { id: "due", label: "Due" }, { id: "upcoming", label: "Upcoming" }, { id: "saved", label: "Saved" }, { id: "breakthrough", label: "Breakthroughs" }, { id: "struggle", label: "Retry notes" }].map((filter) => (
                <button key={filter.id} type="button" className={queueFilter === filter.id ? "is-active" : ""} aria-pressed={queueFilter === filter.id} onClick={() => setQueueFilter(filter.id)}>
                  {filter.label}{filter.id === "due" && <span>{dueCount}</span>}{filter.id === "saved" && <span>{reflections.filter((item) => item.isFavorite).length}</span>}{filter.id === "breakthrough" && <span>{reflections.filter((item) => item.outcome === "breakthrough").length}</span>}{filter.id === "struggle" && <span>{reflections.filter((item) => item.outcome === "struggle").length}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
        {favoriteMessage && <p className="review-favorite-status" role="status">{favoriteMessage}</p>}
        {reviewMessage && <p className="review-snooze-status" role="status">{reviewMessage}</p>}
        {reflections.length === 0 ? (
          <div className="review-empty glass-card">
            <span aria-hidden="true">📓</span>
            <h3>Your journal is ready</h3>
            <p>Save a reflection from a problem attempt. Your review queue will bring it back when it’s due.</p>
          </div>
        ) : visibleReflections.length ? (
          <div className="reflection-list">
            {visibleReflections.map((reflection) => {
              const due = new Date(reflection.nextReviewAt) <= now;
              return (
                <article className={`reflection-entry glass-card${due ? " is-due" : ""}`} key={reflection.id}>
                  {editingId === reflection.id ? (
                    <ReflectionEditor
                      reflection={reflection}
                      onCancel={() => setEditingId(null)}
                      onSave={(values) => saveEditedReflection(reflection.id, values)}
                    />
                  ) : (
                    <>
                      <div className="reflection-entry-topline">
                        <h3>{reflection.problem}</h3>
                        <div className="reflection-entry-actions">
                          <span className={`reflection-due-pill${due ? " is-due" : ""}`}>{due ? "Due to review" : `Review ${formatReviewDate(reflection.nextReviewAt)}`}</span>
                          <button
                            type="button"
                            className={`reflection-favorite-button${reflection.isFavorite ? " is-favorite" : ""}`}
                            aria-pressed={Boolean(reflection.isFavorite)}
                            aria-label={`${reflection.isFavorite ? "Remove" : "Add"} ${reflection.problem} ${reflection.isFavorite ? "from" : "to"} saved entries`}
                            title={reflection.isFavorite ? "Remove from saved entries" : "Save this reflection"}
                            onClick={() => toggleFavorite(reflection.id)}
                          >
                            <span aria-hidden="true">{reflection.isFavorite ? "★" : "☆"}</span>
                          </button>
                          <button type="button" className="reflection-edit-button" onClick={() => copyReflectionMarkdown(reflection)} aria-label={`Copy Markdown note for ${reflection.problem}`} title="Copy as Markdown">{copiedId === reflection.id ? "Copied" : "Copy"}</button>
                          <button type="button" className="reflection-edit-button" onClick={() => setEditingId(reflection.id)} aria-label={`Edit reflection for ${reflection.problem}`}>Edit</button>
                          <button type="button" className="reflection-delete-button" onClick={() => removeReflection(reflection.id)} aria-label={`Delete reflection for ${reflection.problem}`} title="Delete reflection">×</button>
                        </div>
                      </div>
                      <div className="reflection-entry-notes">
                        <span className={`reflection-outcome-pill outcome-${reflection.outcome || "practice"}`}>{reflection.outcome === "breakthrough" ? "Breakthrough" : reflection.outcome === "struggle" ? "Retry note" : "Practice note"}</span>
                        <div><span>APPROACH</span><p>{reflection.approach}</p></div>
                        {reflection.blocker && <div><span>{reflection.outcome === "breakthrough" ? "NEXT TIME" : "STUCK ON"}</span><p>{reflection.blocker}</p></div>}
                      </div>
                      <div className="reflection-entry-meta">
                        <span>Confidence <strong>{reflection.confidence}/5</strong></span>
                        <span>{reflection.reviewCount ? `Reviewed ${reflection.reviewCount} ${reflection.reviewCount === 1 ? "time" : "times"}` : "First review"}</span>
                        {reflection.problemId && <Link className="review-retry-button" to={getBlindRetryUrl(reflection.problemId)}>Blind retry <span aria-hidden="true">→</span></Link>}
                        {due && (
                          <details className="review-snooze">
                            <summary>Snooze</summary>
                            <div className="review-snooze-menu" role="group" aria-label={`Snooze ${reflection.problem}`}>
                              <p>This moves the reminder without counting a review.</p>
                              {SNOOZE_OPTIONS.map((option) => (
                                <button key={option.days} type="button" onClick={() => snoozeReview(reflection.id, option.days)}>
                                  {option.label}
                                </button>
                              ))}
                            </div>
                          </details>
                        )}
                        <button type="button" className="review-done-button" onClick={() => markReviewed(reflection.id)}>
                          I reviewed this <span aria-hidden="true">→</span>
                        </button>
                      </div>
                      <p className="review-interval-hint">After reviewing, it returns in {getReviewIntervalDays(reflection.confidence)} {getReviewIntervalDays(reflection.confidence) === 1 ? "day" : "days"} based on your confidence.</p>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="review-filter-empty glass-card">
            {normalizedQuery
              ? `No journal entries match “${searchQuery.trim()}” in this view.`
              : queueFilter === "saved"
                ? "No saved reflections yet. Use the star on a reflection to keep it here."
                : queueFilter === "breakthrough"
                  ? "No breakthroughs noted yet. Capture the idea after your next accepted solution."
                  : queueFilter === "struggle"
                    ? "No retry notes yet. Reflections from failed attempts will appear here."
                : `No ${queueFilter === "due" ? "reviews are due" : "upcoming reviews"} in this view.`}
          </div>
        )}
      </section>
    </main>
  );
}

function formatReviewDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

function ReflectionEditor({ reflection, onSave, onCancel }) {
  const [values, setValues] = useState({
    problem: reflection.problem,
    approach: reflection.approach,
    blocker: reflection.blocker,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "", save: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!values.problem.trim()) nextErrors.problem = "Add the problem name.";
    if (!values.approach.trim()) nextErrors.approach = "Describe the approach you tried.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    if (!await onSave(values)) setErrors((current) => ({ ...current, save: "Couldn’t save changes. Check your connection and try again." }));
    setSaving(false);
  };

  return (
    <form className="reflection-editor" onSubmit={handleSubmit} noValidate>
      <label className="reflection-field">
        <span>Problem name <b aria-hidden="true">*</b></span>
        <input value={values.problem} onChange={update("problem")} aria-invalid={Boolean(errors.problem)} />
        {errors.problem && <small role="alert">{errors.problem}</small>}
      </label>
      <label className="reflection-field">
        <span>Approach <b aria-hidden="true">*</b></span>
        <textarea value={values.approach} onChange={update("approach")} rows="3" aria-invalid={Boolean(errors.approach)} />
        {errors.approach && <small role="alert">{errors.approach}</small>}
      </label>
      <label className="reflection-field">
        <span>Where did you get stuck? <em>Optional</em></span>
        <textarea value={values.blocker} onChange={update("blocker")} rows="2" />
      </label>
      {errors.save && <p className="reflection-storage-error" role="alert">{errors.save}</p>}
      <div className="reflection-editor-actions">
        <button type="button" className="btn-outline-cv" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn-primary-cv" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function ReflectionForm({ onAdd }) {
  const [values, setValues] = useState({ problem: "", approach: "", blocker: "", confidence: 3 });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!values.problem.trim()) nextErrors.problem = "Add the problem name.";
    if (!values.approach.trim()) nextErrors.approach = "Describe the approach you tried.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    try {
      if (await onAdd(createReflection(values))) {
        setValues({ problem: "", approach: "", blocker: "", confidence: 3 });
        setSaved(true);
        window.setTimeout(() => setSaved(false), 2400);
      }
    } finally {
      setSaving(false);
    }
  };

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  return (
    <form className="reflection-form" onSubmit={handleSubmit} noValidate>
      <label className="reflection-field">
        <span>Problem name <b aria-hidden="true">*</b></span>
        <input value={values.problem} onChange={update("problem")} placeholder="e.g. Two Sum" aria-invalid={Boolean(errors.problem)} />
        {errors.problem && <small role="alert">{errors.problem}</small>}
      </label>
      <label className="reflection-field">
        <span>What approach did you try? <b aria-hidden="true">*</b></span>
        <textarea value={values.approach} onChange={update("approach")} rows="3" placeholder="Describe the key idea, data structure, or steps you used…" aria-invalid={Boolean(errors.approach)} />
        {errors.approach && <small role="alert">{errors.approach}</small>}
      </label>
      <label className="reflection-field">
        <span>Where did you get stuck? <em>Optional</em></span>
        <textarea value={values.blocker} onChange={update("blocker")} rows="2" placeholder="A bug, edge case, or part you want to understand better…" />
      </label>
      <label className="reflection-field reflection-confidence">
        <span>How confident are you explaining this solution?</span>
        <div className="confidence-control">
          <input type="range" min="1" max="5" value={values.confidence} onChange={update("confidence")} aria-valuetext={`${values.confidence} out of 5`} />
          <strong>{values.confidence}/5</strong>
        </div>
        <small>Lower confidence means we’ll bring it back sooner.</small>
      </label>
      <div className="reflection-submit-row">
        <p className="reflection-save-message" role="status">{saved ? "Saved to your review queue." : ""}</p>
        <button type="submit" className="btn-primary-cv" disabled={saving}>{saving ? "Saving…" : <>Save reflection <span aria-hidden="true">→</span></>}</button>
      </div>
    </form>
  );
}
