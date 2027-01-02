"use client";

import { type CSSProperties, FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AppFoot, AppTop, Pill, type Tone } from "@/components/app-shell";
import { MAX_PROMPT_CHARS, hasVisibleText, isObjectList } from "@/lib/compare";
import { SAMPLE_PROMPT, SAMPLE_RESULTS } from "@/lib/demo";
import { SOURCE_URL } from "@/lib/site";

interface ModelStatus {
  id: string;
  label: string;
  provider: string;
  configured: boolean;
  status: "ready" | "missing-key" | "missing-model" | "invalid-model";
  problem: string | null;
}

const STATUS_LABEL: Record<ModelStatus["status"], string> = {
  ready: "Available",
  "missing-key": "Needs key",
  "missing-model": "Needs model id",
  "invalid-model": "Invalid model id",
};

type AccessMode = "live" | "demo";

const ACCESS_KEY_STORAGE = "model-bench-access-key";

function readStoredKey(): string {
  try {
    return sessionStorage.getItem(ACCESS_KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

function storeKey(value: string) {
  try {
    if (value) sessionStorage.setItem(ACCESS_KEY_STORAGE, value);
    else sessionStorage.removeItem(ACCESS_KEY_STORAGE);
  } catch {
    // Private mode or blocked storage: the key just is not remembered.
  }
}

function authHeaders(accessKey: string): Record<string, string> {
  return accessKey ? { Authorization: "Bearer " + accessKey } : {};
}

interface CompareResult {
  modelId: string;
  label: string;
  configured: boolean;
  demo?: boolean;
  text?: string;
  error?: string;
  ms?: number;
}

function resultTag(result: CompareResult): { tone: Tone; text: string } {
  if (result.error) return { tone: "red", text: "Error" };
  // The demo badge and notice box say once that no model is called (the answer text says it too),
  // so a demo lane shows only its time, in grey rather than the green of a real answer.
  if (result.demo) return { tone: "grey", text: (result.ms ?? 0) + " ms" };
  return { tone: "green", text: result.ms !== undefined ? result.ms + " ms" : "Answered" };
}

export default function Home() {
  const [models, setModels] = useState<ModelStatus[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  // First visit opens on the sample prompt with its demo answers already in the lanes.
  const [prompt, setPrompt] = useState(SAMPLE_PROMPT);
  const [results, setResults] = useState<CompareResult[]>([]);
  // The sample stays until a run, an unlock or an edit of the prompt replaces it.
  const [sample, setSample] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<AccessMode>("demo");
  // Lazy read: the key is only sent in request headers, never rendered, so SSR "" cannot mismatch.
  const [accessKey, setAccessKey] = useState(readStoredKey);
  const [keyDraft, setKeyDraft] = useState("");
  const [keyNote, setKeyNote] = useState("");
  const promptRef = useRef<HTMLTextAreaElement>(null);
  // Only the newest catalogue request may set the mode: a slow keyless load finishing after an
  // unlock must not flip the page back to Demo while the live key is still held. A superseded request
  // resolves to "stale" so callers (unlock) change nothing at all.
  const catalogRequest = useRef(0);

  const loadCatalog = useCallback(async (key: string): Promise<AccessMode | "stale" | "error"> => {
    const request = ++catalogRequest.current;
    try {
      const response = await fetch("/api/compare", { headers: authHeaders(key), cache: "no-store" });
      const data: { mode?: AccessMode; models: ModelStatus[] } = await response.json();
      // An error page or another service's JSON is not a catalogue: say so instead of failing while drawing.
      if (!isObjectList(data?.models)) throw new Error("not a catalogue");
      const nextMode = data.mode === "live" ? "live" : "demo";
      if (request !== catalogRequest.current) return "stale";
      setModels(data.models);
      setMode(nextMode);
      // Demo lanes never call a provider, so every lane can be armed.
      setSelected(new Set(data.models.filter((model) => nextMode === "demo" || model.configured).map((model) => model.id)));
      return nextMode;
    } catch {
      if (request !== catalogRequest.current) return "stale";
      setError("The model list could not be read. Refresh to try again.");
      return "error";
    }
  }, []);

  useEffect(() => {
    // Load after mount; state is only set once the catalogue request resolves.
    void Promise.resolve(readStoredKey()).then(loadCatalog);
  }, [loadCatalog]);

  const unlock = async (event: FormEvent) => {
    event.preventDefault();
    const key = keyDraft.trim();
    if (!key) return;
    const nextMode = await loadCatalog(key);
    // A newer unlock, lock or load has taken over: storing this key now would undo a Lock bench.
    if (nextMode === "stale") return;
    if (nextMode === "error") {
      // The unlock request superseded the first keyless load, so that load's list was dropped:
      // load the Demo catalogue again so the bench never sticks on "Reading the model list…".
      setKeyNote("The key could not be checked right now. The bench stays in demo mode.");
      setError("");
      void loadCatalog("");
      return;
    }
    if (nextMode === "live") {
      // Demo lanes from before the unlock must not read as live answers.
      setResults([]);
      setSample(false);
      setAccessKey(key);
      storeKey(key);
      setKeyDraft("");
      setKeyNote("");
    } else {
      setKeyNote("That key was not accepted. The bench stays in demo mode.");
    }
  };

  const lock = () => {
    setAccessKey("");
    storeKey("");
    setResults([]);
    void loadCatalog("");
  };

  const isDemo = mode === "demo";
  const anyConfigured = models.some((model) => model.configured);

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runCompare = async (text: string) => {
    if (!hasVisibleText(text) || selected.size === 0) return;
    setLoading(true);
    setError("");
    setResults([]);
    setSample(false);
    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        // Demo runs never carry the key, so a demo-mode click can never spend provider credit.
        headers: { "Content-Type": "application/json", ...authHeaders(isDemo ? "" : accessKey) },
        body: JSON.stringify({ prompt: text, modelIds: [...selected] }),
      });
      // A gateway may answer with an HTML page; its parser error means nothing to a reader.
      const data = await response.json().catch(() => null);
      if (!response.ok || !isObjectList(data?.results)) throw new Error(data?.error || "The comparison could not be completed.");
      setResults(data.results);
    } catch (compareError) {
      setError(compareError instanceof Error ? compareError.message : "The comparison could not be completed.");
    } finally {
      setLoading(false);
    }
  };

  const pickSample = () => {
    setPrompt(SAMPLE_PROMPT);
    promptRef.current?.focus();
  };

  // Demo lanes call no model, so the sample runs at once. Live runs spend provider credit and send
  // the prompt out: the sample only fills the field, and Run comparison stays the one place to confirm.
  const runSample = () => {
    if (!isDemo) {
      pickSample();
      return;
    }
    setPrompt(SAMPLE_PROMPT);
    void runCompare(SAMPLE_PROMPT);
  };

  const laneState = (model: ModelStatus): { tone: Tone; text: string } => {
    const on = selected.has(model.id);
    if (isDemo) return { tone: on ? "green" : "grey", text: on ? "Selected" : "Not selected" };
    if (!model.configured) return { tone: "grey", text: STATUS_LABEL[model.status] ?? "Unavailable" };
    return { tone: on ? "green" : "grey", text: on ? "Selected" : "Available" };
  };

  const canRun = hasVisibleText(prompt) && selected.size > 0 && !loading;
  // Say why Run cannot be pressed instead of leaving a grey button to explain itself.
  const runBlocked = loading ? ""
    : !hasVisibleText(prompt) ? "Type a question first."
    : models.length === 0 ? "Waiting for the model list…"
    : selected.size === 0 ? "Pick at least one model lane."
    : "";
  // Demo output only: live mode never shows the sample, and an edited prompt no longer matches it.
  const showSample = sample && isDemo && prompt === SAMPLE_PROMPT;
  const shown: CompareResult[] = showSample ? SAMPLE_RESULTS : results;
  const runDescribedBy = [runBlocked ? "run-reason" : "", isDemo ? "" : "run-note"].filter(Boolean).join(" ") || undefined;

  return (
    <div className="as">
      <a className="as-skip" href="#bench">Skip to the bench</a>
      <AppTop name="Model Bench" tagline="Compare AI responses" />

      <main className="as-page mb-page" id="bench" tabIndex={-1}>
        <div className="as-intro">
          <p className="as-eyebrow">One prompt, parallel answers</p>
          <h1>Compare the same thought across the stack.</h1>
          <p>A small, honest bench for seeing how configured models read one prompt. Each answer gets its own lane.</p>
          <Pill tone={isDemo ? "amber" : anyConfigured ? "green" : "grey"}>{isDemo ? "Demo mode" : anyConfigured ? "Live lanes open" : "No provider configured"}</Pill>
          <div><Link className="as-plain mb-demo-link" href="/demo">See the demo case and its limits</Link></div>
        </div>

        <section className="as-composer mb-panel" aria-labelledby="bench-heading">
          <h2 id="bench-heading">Set the prompt</h2>
          <label className="as-field" htmlFor="prompt">
            Prompt
            <textarea ref={promptRef} id="prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ask one clear question…" rows={5} maxLength={MAX_PROMPT_CHARS} aria-describedby="prompt-count" />
          </label>
          <div className="as-composer-foot">
            <button type="button" className="as-plain" onClick={pickSample}>Use a sample</button>
            <span className="mb-count" id="prompt-count">{prompt.length} / {MAX_PROMPT_CHARS} characters</span>
          </div>
          <div className="mb-run-row">
            <button className="as-button mb-run" type="button" onClick={() => void runCompare(prompt)} disabled={!canRun} aria-describedby={runDescribedBy}>
              {loading ? "Reading lanes…" : "Run comparison"}
            </button>
            {runBlocked ? <span className="mb-count mb-run-reason" id="run-reason">{runBlocked}</span> : null}
          </div>
          {isDemo ? null : (
            <p className="mb-count" id="run-note">Run comparison sends this prompt to the provider of each selected lane and spends provider credit.</p>
          )}

          <fieldset className="mb-lanes">
            <legend>Model lanes {models.length ? <span className="mb-count">({models.length})</span> : null}</legend>
            {models.length === 0 ? (
              <p className="mb-count">Reading the model list…</p>
            ) : (
              <ul className="as-list">
                {models.map((model) => {
                  const off = !isDemo && !model.configured;
                  const state = laneState(model);
                  return (
                    <li className="as-row as-row-step" key={model.id} data-off={off ? "true" : undefined} data-lane={model.id}>
                      <label className="as-step-label">
                        <span className="as-check">
                          <input type="checkbox" checked={selected.has(model.id)} disabled={off} onChange={() => toggle(model.id)} aria-describedby={!isDemo && model.problem ? "lane-problem-" + model.id : undefined} />
                          <span />
                        </span>
                        <span className="mb-lane-text">
                          <strong>{model.label}</strong>
                          <small>{model.provider}</small>
                          {!isDemo && model.problem ? <small id={"lane-problem-" + model.id}>{model.problem}</small> : null}
                          <Pill tone={state.tone}>{state.text}</Pill>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </fieldset>

          {isDemo ? (
            <>
              <p className="mb-callout"><strong>Demo mode.</strong> Lanes return labelled sample text and no model is called. Live comparisons spend provider credit, so they need the bench access key.</p>
              <form className="mb-key" onSubmit={unlock}>
                <label className="as-field" htmlFor="access-key">
                  Bench access key
                  <input id="access-key" type="password" autoComplete="off" value={keyDraft} onChange={(event) => setKeyDraft(event.target.value)} placeholder="Paste the key to unlock live lanes" />
                </label>
                <button type="submit" className="as-plain" disabled={!keyDraft.trim()}>Unlock</button>
              </form>
              {keyNote ? <p className="mb-error" role="status">{keyNote}</p> : null}
            </>
          ) : (
            <p className="mb-count">Live lanes unlocked for this tab. <button type="button" className="as-plain" onClick={lock}>Lock bench</button></p>
          )}
          {!isDemo && !anyConfigured && models.length > 0 ? (
            <p className="mb-callout"><strong>No provider is configured.</strong> Set a provider key and its model id (for example <code>ANTHROPIC_API_KEY</code> + <code>ANTHROPIC_MODEL_ID</code>) on the deployment to enable live comparison. Until then no lane calls a model.</p>
          ) : null}
          {error ? <p className="mb-error" role="alert">{error}</p> : null}
        </section>

        <section className="mb-results" aria-labelledby="readout-heading" aria-busy={loading}>
          <div className="as-section-head">
            <h2 className="as-section-title" id="readout-heading">Answers {showSample ? <Pill tone="amber">Sample</Pill> : null}</h2>
            <span className="mb-count" aria-live="polite">{loading ? "Reading lanes…" : showSample ? shown.length + " sample answers" : results.length ? results.length + " returned" : "None yet"}</span>
          </div>
          {showSample ? <p className="mb-count mb-sample-note">What demo mode returns for the sample prompt above. Edit the prompt or run a comparison to replace it.</p> : null}
          {shown.length === 0 ? (
            <div className="as-list as-empty mb-empty">
              <strong>No answers yet</strong>
              <p>Run a comparison and each selected model’s answer appears here in its own lane, with its response time.</p>
              <div className="mb-example" aria-hidden="true"><b>Example lane</b>Provider · model id, then the answer text and how long it took.</div>
              <button type="button" className="as-plain" onClick={runSample} disabled={selected.size === 0 || loading}>{isDemo ? "Try the sample prompt" : "Use the sample prompt"}</button>
            </div>
          ) : (
            <ul className="as-list mb-answers" style={{ "--mb-cols": Math.min(shown.length, 3) } as CSSProperties}>
              {shown.map((result) => {
                const tag = resultTag(result);
                return (
                  <li className="as-row mb-answer" key={result.modelId} data-lane={result.modelId}>
                    <header><h3>{result.label}</h3><Pill tone={tag.tone}>{tag.text}</Pill></header>
                    {result.error ? <p data-error="true">{result.error}</p> : <p>{result.text || "No text returned."}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <p className="as-note">Model comparison is a reading aid, not a benchmark claim. Provider keys stay on the server; a live run sends your prompt to each selected model’s provider and shows its answer here.</p>
      </main>
      <AppFoot source={SOURCE_URL} />
    </div>
  );
}
