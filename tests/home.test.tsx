import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("home page", () => {
  it("renders the bench on the App shell in demo mode with the sample prompt, its demo answers and one demo notice", () => {
    const html = renderToString(<Home />);
    expect(html).toContain("Compare the same thought across the stack.");
    expect(html).toContain("Demo mode");
    expect(html).toContain('class="as-top"');
    expect(html).toContain('href="https://bookchaowalit.com/"');
    expect(html).toMatch(/57(<!-- -->)? \/ (<!-- -->)?4000(<!-- -->)? characters/);
    expect(html).toContain("Explain one trade-off in designing a calm developer tool.</textarea>");
    expect(html).toContain("<strong>Demo mode.</strong> Lanes return labelled sample text and no model is called.");
    // First visit: the three demo lanes are already filled, clearly marked as a sample.
    expect(html).not.toContain("No answers yet");
    expect(html).toContain(">Sample</span>");
    expect(html).toMatch(/3(<!-- -->)? sample answers/);
    for (const name of ["OpenAI", "Anthropic", "Google"]) expect(html).toContain(`Demo lane: no ${name} model was called.`);
    expect(html.match(/>0(<!-- -->)? ms</g)).toHaveLength(3);
    expect(html).toMatch(/class="mb-run-row"><button class="as-button mb-run"/);
    // The demo notice lives in the badge and the notice box only.
    expect(html).not.toContain("Demo, selected");
    expect(html).not.toContain("Demo, no model called");
    expect(html).not.toContain("Demo runs call no model");
  });
});
