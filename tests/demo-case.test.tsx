import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import DemoCase from "@/app/demo/page";
import { handleCompare } from "@/lib/compareHandler";
import { SAMPLE_PROMPT, SAMPLE_RESULTS } from "@/lib/demo";
import { buildCatalog } from "@/lib/models";
import { MemoryCounterStore } from "@/lib/rateLimit";

const html = renderToString(<DemoCase />);

/** Width and height from a PNG's header. */
function pngSize(path: string) {
  const file = readFileSync(new URL(`../public${path}`, import.meta.url));
  return { width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
}

describe("demo case page", () => {
  it("keeps the captures in step with what demo mode returns", () => {
    // The pictures show exactly this prompt and text. If this fails, run e2e/capture-demo.mjs again, then update it.
    expect(SAMPLE_PROMPT).toBe("Explain one trade-off in designing a calm developer tool.");
    expect(SAMPLE_RESULTS.map((lane) => `${lane.ms} ms ${lane.text}`)).toEqual(
      ["OpenAI", "Anthropic", "Google"].map(
        (name) => `0 ms Demo lane: no ${name} model was called. Your prompt (9 words, 57 characters) would be sent to this lane in live mode. Live comparisons need the bench access key.`,
      ),
    );
    const named = [...html.matchAll(/(?:src|srcSet)="(\/demo\/[^"]+)" width="(\d+)" height="(\d+)"/g)];
    expect(named).toHaveLength(2);
    for (const [, path, width, height] of named) expect(pngSize(path), path).toEqual({ width: Number(width), height: Number(height) });
  });

  it("gives a request that the demo handler answers with the listed texts, without calling a model", async () => {
    const command = /<pre[^>]*><code>([\s\S]*?)<\/code>/.exec(html)![1].replaceAll("&quot;", '"').replaceAll("&#x27;", "'");
    const body = JSON.parse(/-d '(.+)'$/.exec(command)![1]);
    const callModel = vi.fn();
    const reply = await handleCompare(body, new Headers(), {
      env: { OPENAI_API_KEY: "made-up", OPENAI_MODEL_ID: "made-up-model" },
      catalog: buildCatalog({}),
      store: new MemoryCounterStore(),
      callModel,
    });
    expect(reply.status).toBe(200);
    const { mode, results } = reply.body as { mode: string; results: { text: string }[] };
    expect(mode).toBe("demo");
    const listed = [...html.matchAll(/data-expected="[^"]+">([^<]+)</g)].map((match) => match[1]);
    expect(results.map((result) => result.text)).toEqual(listed);
    expect(callModel).not.toHaveBeenCalled();
  });
});
