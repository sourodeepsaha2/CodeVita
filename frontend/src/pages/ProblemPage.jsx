import { Link, useLocation, useParams } from "react-router";
import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import { createReflection } from "../lib/reflectionJournal";
import { createRemoteReflection } from "../lib/reflectionApi";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { getBlindRetryUrl, isBlindRetry } from "../lib/retryMode";
import { indentSelection, outdentSelection } from "../lib/editorIndent";
import { clearCodeDraft, loadCodeDraft, saveCodeDraft } from "../lib/codeDrafts";
import { formatMemory, formatRuntime } from "../lib/submissionMetrics";
import PracticeTimer from "../components/PracticeTimer";

export default function ProblemPage() {
  const { id } = useParams();
  const { search } = useLocation();
  return <ProblemPractice key={`${id}${search}`} id={id} search={search} />;
}

function ProblemPractice({ id, search }) {
  const blindRetry = isBlindRetry(search);
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [submissionHistory, setSubmissionHistory] = useState([]);
  const [showReflection, setShowReflection] = useState(false);
  const [reflectionClientId, setReflectionClientId] = useState("");
  const [savingReflection, setSavingReflection] = useState(false);
  const [approach, setApproach] = useState("");
  const [blocker, setBlocker] = useState("");
  const [confidence, setConfidence] = useState("2");
  const [reflectionMessage, setReflectionMessage] = useState("");
  const [copiedCaseIndex, setCopiedCaseIndex] = useState(null);
  useDocumentTitle(problem?.title || "Problem");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest(`/problem/problemById/${id}`),
      apiRequest(`/problem/submittedProblem/${id}`).catch(() => ({ submissions: [] })),
    ])
      .then(([{ problem: item }, history]) => {
        if (!active) return;
        setProblem(item);
        setSubmissionHistory(history.submissions || []);
        const starter = item.startCode?.find((entry) => entry.language?.toLowerCase() === "javascript") || item.startCode?.[0];
        const initialLanguage = starter ? starter.language.toLowerCase() : "javascript";
        const initialStarter = starter?.CompleteCode || starter?.completeCode || "";
        setLanguage(initialLanguage);
        const savedDraft = blindRetry ? null : loadCodeDraft(id, initialLanguage);
        setCode(savedDraft ?? initialStarter);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, blindRetry]);

  useEffect(() => {
    if (!showReflection) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !savingReflection) setShowReflection(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showReflection, savingReflection]);

  const getStarterCode = (targetLanguage) => {
    const starter = problem?.startCode?.find((entry) => entry.language?.toLowerCase() === targetLanguage);
    return starter?.CompleteCode || starter?.completeCode || "";
  };

  const starterCode = getStarterCode(language);

  useEffect(() => {
    if (!problem || blindRetry) return undefined;
    const timer = window.setTimeout(() => {
      saveCodeDraft(id, language, code, starterCode);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [id, problem, blindRetry, language, code, starterCode]);

  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);
    const nextStarter = getStarterCode(nextLanguage);
    const savedDraft = blindRetry ? null : loadCodeDraft(id, nextLanguage);
    setCode(savedDraft ?? nextStarter);
  };

  const resetCode = () => {
    if (!blindRetry) clearCodeDraft(id, language);
    setCode(starterCode);
    setError("");
  };

  const copySampleInput = async (input, index) => {
    try {
      await navigator.clipboard?.writeText(input);
      setCopiedCaseIndex(index);
      window.setTimeout(() => {
        setCopiedCaseIndex((current) => (current === index ? null : current));
      }, 1500);
    } catch {
      /* clipboard may be unavailable in restricted contexts */
    }
  };

  const handleEditorKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !submitting && code.trim()) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const target = event.currentTarget;
      const transform = event.shiftKey ? outdentSelection : indentSelection;
      const updated = transform(code, target.selectionStart, target.selectionEnd);
      setCode(updated.value);
      window.requestAnimationFrame(() => {
        target.selectionStart = updated.selectionStart;
        target.selectionEnd = updated.selectionEnd;
      });
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setResult(null);
    setReflectionMessage("");
    try {
      const { submission } = await apiRequest(`/submission/submit/${id}`, {
        method: "POST", body: JSON.stringify({ code, language }),
      });
      setResult(submission);
      const history = await apiRequest(`/problem/submittedProblem/${id}`).catch(() => null);
      if (history) setSubmissionHistory(history.submissions || []);
      setReflectionClientId(globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      setShowReflection(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const saveAttemptReflection = async (event) => {
    event.preventDefault();
    if (!approach.trim()) return;
    setSavingReflection(true);
    try {
      const outcome = result?.status === "accepted" ? "breakthrough" : "struggle";
      const reflection = createReflection({ id: reflectionClientId, problem: problem.title, problemId: id, submissionId: result?.id, approach, blocker, confidence, outcome });
      await createRemoteReflection(reflection);
      setShowReflection(false);
      setReflectionMessage(`${outcome === "breakthrough" ? "Breakthrough" : "Retry note"} saved to your account journal and review queue.`);
    } catch (requestError) {
      setReflectionMessage(requestError.message || "Couldn’t save this reflection. Try again.");
    } finally {
      setSavingReflection(false);
    }
  };

  if (loading) return <main className="catalog-page"><p className="catalog-message">Loading problem…</p></main>;
  if (!problem) return <main className="catalog-page"><div className="catalog-message" role="alert">{error || "Problem not found."}{error.includes("Authentication") && <p><Link to="/login">Sign in to open this problem</Link></p>}<p><Link to="/problems">Back to problems</Link></p></div></main>;

  return <main className="practice-page">
    <Link className="practice-back" to="/problems">← All problems</Link>
    {blindRetry && <aside className="blind-retry-banner" role="status"><div><strong>Blind retry</strong><p>Past attempts are hidden while you solve from memory. They’ll appear after this submission.</p></div><Link to={`/problems/${id}`}>Exit retry mode</Link></aside>}
    <header className="practice-title">
      <div><p className="review-eyebrow">{problem.tags} · {problem.difficulty}</p><h1>{problem.title}</h1></div>
      <PracticeTimer paused={submitting || showReflection} />
    </header>
    <div className="practice-layout">
      <section className="practice-statement">
        <h2>Problem</h2>
        <p className="problem-description">{problem.description}</p>
        {problem.visibleTestCases?.map((testCase, index) => <article className="sample-case" key={`${index}-${testCase.input}`}>
          <div className="sample-case-header">
            <h3>Example {index + 1}</h3>
            <button type="button" className="sample-copy-btn" onClick={() => copySampleInput(testCase.input, index)} aria-label={`Copy example ${index + 1} input`}>{copiedCaseIndex === index ? "Copied" : "Copy input"}</button>
          </div>
          <pre><strong>Input: </strong>{testCase.input}{"\n"}<strong>Output: </strong>{testCase.output}</pre>
          {testCase.explanation && <p>{testCase.explanation}</p>}
        </article>)}
      </section>
      <form className="code-workspace" onSubmit={submit}>
        <div className="workspace-toolbar"><label htmlFor="language-select">Language</label>
          <select id="language-select" value={language} onChange={(event) => changeLanguage(event.target.value)}>
            {(problem.startCode?.length ? problem.startCode.map((entry) => entry.language.toLowerCase()) : ["javascript", "c++", "java"]).map((item) => <option key={item} value={item}>{item === "c++" ? "C++" : item[0].toUpperCase() + item.slice(1)}</option>)}
          </select>
          <div className="workspace-actions">
            <button type="button" className="btn-outline-cv btn-sm" onClick={resetCode} disabled={submitting || code === starterCode} title="Restore starter code">Reset</button>
            <button className="btn-primary-cv" disabled={submitting || !code.trim()} title="Submit solution (Ctrl/⌘ + Enter)">{submitting ? "Checking…" : blindRetry ? "Submit blind retry" : "Submit solution"}</button>
          </div>
        </div>
        <label className="sr-only" htmlFor="source-code">Your solution</label>
        <textarea id="source-code" className="source-editor" spellCheck="false" value={code} onChange={(event) => setCode(event.target.value)} onKeyDown={handleEditorKeyDown} placeholder="Write your solution here…" />
        <div className="editor-footer">
          <span>
            {code ? code.split("\n").length : 0} lines · {code.length} chars
            {!blindRetry && code && code !== starterCode && <em className="editor-draft-status"> · Draft saved</em>}
          </span>
          <span>Ctrl / ⌘ + Enter to submit</span>
        </div>
        {error && <p className="submission-error" role="alert">{error}</p>}
        {result && <section className={`submission-result result-${result.status}`} aria-live="polite">
          <strong>{result.status === "accepted" ? "Accepted" : result.status === "wrong" ? "Not quite" : "Execution error"}</strong>
          <span>{result.testCasesPassed}/{result.testCasesTotal} tests passed</span>
          {formatRuntime(result.runtime) && <span>Runtime: {formatRuntime(result.runtime)}</span>}
          {formatMemory(result.memory) && <span>Memory: {formatMemory(result.memory)}</span>}
          {result.errorMessage && <pre>{result.errorMessage}</pre>}
        </section>}
        {blindRetry && result && submissionHistory.length > 0 && <p className="blind-retry-reveal" role="status">Your earlier attempts are now visible below. Compare what changed.</p>}
        {submissionHistory.length > 0 && (!blindRetry || result !== null) && <section className="submission-history" aria-label="Saved submissions">
          <div className="submission-history-heading"><h2>Recent attempts</h2>{!blindRetry && <Link to={getBlindRetryUrl(id)}>Try without attempt history →</Link>}</div>
          {submissionHistory.slice(0, 5).map((attempt) => <article className="submission-history-row" key={attempt._id}>
            <strong className={`history-status result-${attempt.status}`}>{attempt.status}</strong>
            <span>{attempt.testCasesPassed}/{attempt.testCasesTotal} tests</span>
            <span>{attempt.language}</span>
            <time dateTime={attempt.createdAt}>{new Date(attempt.createdAt).toLocaleString()}</time>
          </article>)}
        </section>}
        {reflectionMessage && <p className="reflection-saved" role="status">{reflectionMessage} <Link to="/review">Open journal</Link></p>}
      </form>
    </div>
    {showReflection && <div className="reflection-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !savingReflection) setShowReflection(false); }}><form className="reflection-dialog" onSubmit={saveAttemptReflection} role="dialog" aria-modal="true" aria-labelledby="reflection-heading">
      <p className="review-eyebrow">MAKE THE ATTEMPT COUNT</p><h2 id="reflection-heading">{result?.status === "accepted" ? "Capture the breakthrough" : "What will you remember?"}</h2>
      <p>{result?.status === "accepted" ? "Write down the key idea that made it work so you can reuse it later." : "Your run didn’t pass all tests. Capture the idea and the snag while it’s fresh."}</p>
      <label htmlFor="reflection-approach">{result?.status === "accepted" ? "What idea or pattern made it work?" : "What was your approach?"} <span aria-hidden="true">*</span></label>
      <textarea id="reflection-approach" required value={approach} onChange={(event) => setApproach(event.target.value)} rows={3} />
      <label htmlFor="reflection-blocker">{result?.status === "accepted" ? "What would you improve next time?" : "Where did you get stuck?"}</label>
      <textarea id="reflection-blocker" value={blocker} onChange={(event) => setBlocker(event.target.value)} rows={2} />
      <label htmlFor="reflection-confidence">How confident are you? (1–5)</label>
      <select id="reflection-confidence" value={confidence} onChange={(event) => setConfidence(event.target.value)}>{[1, 2, 3, 4, 5].map((score) => <option key={score}>{score}</option>)}</select>
      {reflectionMessage && <p role="alert" className="submission-error">{reflectionMessage}</p>}
      <div className="reflection-actions"><button type="button" className="btn-outline-cv" onClick={() => setShowReflection(false)} disabled={savingReflection}>Skip for now</button><button className="btn-primary-cv" disabled={savingReflection || !approach.trim()}>{savingReflection ? "Saving…" : "Save reflection"}</button></div>
    </form></div>}
  </main>;
}
