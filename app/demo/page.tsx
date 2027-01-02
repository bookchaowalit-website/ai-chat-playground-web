import type { Metadata } from "next";
import Link from "next/link";
import { AppFoot, AppTop, Pill } from "@/components/app-shell";
import { MAX_OUTPUT_TOKENS, REQUEST_TIMEOUT_MS } from "@/lib/compare";
import { DEMO_MS, SAMPLE_PROMPT, SAMPLE_RESULTS } from "@/lib/demo";
import { SITE_URL, SOCIAL_CARD, SOURCE_URL } from "@/lib/site";

const title = "Demo case: one prompt, three lanes | Model Bench";
const description = "One sample prompt run in Model Bench demo mode: the captured result, the steps to repeat it, and what it does not show.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/demo" },
  openGraph: { type: "website", url: "/demo", siteName: "Bookchaowalit", title, description, ...SOCIAL_CARD.openGraph },
};

const REQUEST = `curl -s ${SITE_URL}/api/compare \\
  -H 'Content-Type: application/json' \\
  -d '${JSON.stringify({ prompt: SAMPLE_PROMPT, modelIds: SAMPLE_RESULTS.map((lane) => lane.modelId) })}'`;

const MODES = [
  {
    name: "Demo mode",
    tone: "amber",
    tag: "Shown on this page",
    facts: [
      ["Who gets it", "Everyone without the bench access key."],
      ["What answers", "Fixed sample text written by this app. No AI model is called."],
      ["Time shown", `Always ${DEMO_MS} ms, because nothing is waited for. It is not a speed result.`],
      ["Where the prompt goes", "To this site’s server, which counts its words and characters. The app does not store it or pass it to a provider."],
      ["Provider cost", "None."],
    ],
  },
  {
    name: "Live providers",
    tone: "grey",
    tag: "Not run for this page",
    facts: [
      ["Who gets it", "Only a holder of the bench access key, on lanes that have a provider key and a model id."],
      ["What answers", "The OpenAI, Anthropic or Google model set for that lane."],
      ["Time shown", "The time measured for that one call."],
      ["Where the prompt goes", "To the provider of every selected lane."],
      ["Provider cost", `Spends provider credit. Each call is limited to ${MAX_OUTPUT_TOKENS} output tokens and ${REQUEST_TIMEOUT_MS / 1000} seconds.`],
    ],
  },
] as const;

export default function DemoCase() {
  return (
    <div className="as">
      <a className="as-skip" href="#main">Skip to the content</a>
      <AppTop name="Model Bench" tagline="Compare AI responses" />

      <main className="as-page mb-page" id="main" tabIndex={-1}>
        <div className="as-intro">
          <p className="as-eyebrow">Demo case</p>
          <h1>One prompt, three lanes, no model called.</h1>
          <p>This shows how the bench lays out a comparison. The answers are sample text, so you can repeat the run and get the same result, but it says nothing about which model is better.</p>
          <Link className="as-button mb-demo-open" href="/">Open the bench</Link>
        </div>

        <section className="mb-results" aria-labelledby="result-heading">
          <h2 className="as-section-title" id="result-heading">The sample result <Pill tone="amber">Sample</Pill></h2>
          <p className="mb-demo-prompt"><span>Prompt</span>{SAMPLE_PROMPT}</p>
          <figure className="mb-demo-shot">
            <picture>
              <source media="(max-width: 760px)" srcSet="/demo/sample-run-phone.png" width={720} height={1618} />
              <img src="/demo/sample-run.png" width={2240} height={610} alt="Three answer lanes, OpenAI, Anthropic and Google. Each shows 0 ms and says that no model was called." />
            </picture>
            <figcaption>Screen capture of this prompt run in demo mode on a local production build, 2 January 2027.</figcaption>
          </figure>
        </section>

        <section className="as-section as-prose" aria-labelledby="try-heading">
          <h2 className="as-section-title" id="try-heading">Try it yourself</h2>
          <ol>
            <li><Link href="/">Open the bench</Link>. The sample prompt is already filled in and the badge says Demo mode. You need no account or key.</li>
            <li>Wait for the three model lanes to appear, then press <strong>Run comparison</strong>.</li>
            <li>Check each answer. It names its lane, says that no model was called, and counts {SAMPLE_PROMPT.split(" ").length} words and {SAMPLE_PROMPT.length} characters.</li>
            <li>Change the prompt and run again. Only the counts change, because demo mode does not answer the question.</li>
          </ol>
          <p>The same run without the page:</p>
          <pre className="mb-demo-code"><code>{REQUEST}</code></pre>
          <p>The reply says its mode is <code>demo</code> and holds these three texts:</p>
          <ul>
            {SAMPLE_RESULTS.map((lane) => <li key={lane.modelId} data-expected={lane.modelId}>{lane.text}</li>)}
          </ul>
        </section>

        <section className="as-section" aria-labelledby="modes-heading">
          <h2 className="as-section-title" id="modes-heading">Demo mode and live providers</h2>
          <div className="mb-demo-modes">
            {MODES.map((mode) => (
              <div className="mb-demo-mode" key={mode.name}>
                <h3>{mode.name}</h3>
                <Pill tone={mode.tone}>{mode.tag}</Pill>
                <dl>
                  {mode.facts.map(([term, fact]) => <div key={term}><dt>{term}</dt><dd>{fact}</dd></div>)}
                </dl>
              </div>
            ))}
          </div>
        </section>

        <section className="as-section as-prose" aria-labelledby="limits-heading">
          <h2 className="as-section-title" id="limits-heading">What this does not show</h2>
          <ul>
            <li>No live provider call was made for this page, so there is no result here for answer quality, speed or cost.</li>
            <li>The sample does not show whether this site has any live lane set up.</li>
            <li>Even a live run is one answer per model to one prompt. It helps you read them side by side; it is not a benchmark.</li>
            <li>The bench does not stream answers, keep a history or save comparisons.</li>
          </ul>
        </section>
      </main>
      <AppFoot source={SOURCE_URL} />
    </div>
  );
}
