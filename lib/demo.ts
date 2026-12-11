/**
 * Demo-mode lane output, shared by POST /api/compare (demo callers) and the page's first-load sample.
 * Kept free of server-only imports so the page can render the same text without a request.
 */

/** A clearly labelled stand-in answer; no provider is called and no key is used. */
export function demoText(providerName: string, prompt: string): string {
  const words = prompt.split(/\s+/).filter(Boolean).length;
  return (
    `Demo lane: no ${providerName} model was called. ` +
    `Your prompt (${words} words, ${prompt.length} characters) would be sent to this lane in live mode. ` +
    "Live comparisons need the bench access key."
  );
}

/** Demo lanes answer at once: nothing is waited on, so the honest response time is 0 ms. */
export const DEMO_MS = 0;

export const SAMPLE_PROMPT = "Explain one trade-off in designing a calm developer tool.";

/** The demo lanes the page shows on first load, exactly what demo mode returns for SAMPLE_PROMPT. */
export const SAMPLE_RESULTS = [
  { modelId: "openai", label: "OpenAI" },
  { modelId: "anthropic", label: "Anthropic" },
  { modelId: "google", label: "Google" },
].map((lane) => ({ ...lane, configured: false, demo: true, text: demoText(lane.label, SAMPLE_PROMPT), ms: DEMO_MS }));
