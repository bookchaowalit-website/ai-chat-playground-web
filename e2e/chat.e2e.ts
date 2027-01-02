import { ACCESS } from "./access";
import { expect, open, ready, test } from "./fixtures";
import type { Page } from "@playwright/test";

// The test server (playwright.config.ts) has an access key but no provider keys: no real model can be called.
const KEY = ACCESS;
const prompt = (page: Page) => page.getByRole("textbox", { name: "Prompt" });
const alert = (page: Page) => page.locator(".mb-error[role=alert]");
const answers = (page: Page) => page.locator(".mb-answer");
const run = (page: Page) => page.getByRole("button", { name: "Run comparison" });

test("first visit shows the sample, and a demo run answers every lane without calling a model", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByText("Demo mode", { exact: true }).first()).toBeVisible();
  await expect(answers(page)).toHaveCount(3);
  await expect(page.getByText("3 sample answers")).toBeVisible();

  await prompt(page).fill("Why is the sky blue today?");
  await expect(page.getByText("26 / 4000 characters")).toBeVisible();
  await expect(answers(page)).toHaveCount(0);
  await run(page).click();
  await expect(answers(page)).toHaveCount(3);
  await expect(page.getByText("3 returned")).toBeVisible();
  await expect(answers(page).first()).toContainText("no OpenAI model was called");
  await expect(answers(page).first()).toContainText("(6 words, 26 characters)");

  // A lane that is switched off is not asked.
  await page.getByRole("checkbox", { name: /Anthropic/ }).uncheck({ force: true });
  await run(page).click();
  await expect(answers(page)).toHaveCount(2);
  await expect(page.locator('[data-lane="anthropic"].mb-answer')).toHaveCount(0);
});

test("the demo case page shows its capture, and its steps give the answers it lists with no call outside this app", async ({
  page,
  baseURL,
}) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) outside.push(request.url());
  });
  await open(page);
  await page.getByRole("link", { name: "See the demo case and its limits" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  const capture = page.getByRole("img", { name: /says that no model was called/ });
  await expect(capture).toBeVisible();
  await expect
    .poll(() => capture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  await expect(page.getByText("Not run for this page")).toBeVisible();
  const expected = await page.locator("[data-expected]").allTextContents();
  expect(expected).toHaveLength(3);

  await page.getByRole("link", { name: "Open the bench" }).first().click();
  await expect(page.getByRole("checkbox", { name: /OpenAI/ })).toBeChecked();
  await run(page).click();
  await expect(page.getByText("3 returned")).toBeVisible();
  expect(await answers(page).locator("p").allTextContents()).toEqual(expected);
  expect(outside).toEqual([]);
});

test("Run says why it cannot run, and the keyboard alone runs it", async ({ page }) => {
  await open(page);
  await prompt(page).fill("   ");
  await expect(run(page)).toBeDisabled();
  await expect(page.getByText("Type a question first.")).toBeVisible();

  await prompt(page).fill("Hello there");
  for (const lane of ["OpenAI", "Anthropic", "Google"])
    await page.getByRole("checkbox", { name: new RegExp(lane) }).uncheck({ force: true });
  await expect(page.getByText("Pick at least one model lane.")).toBeVisible();
  await expect(run(page)).toBeDisabled();

  await page.getByRole("checkbox", { name: /Google/ }).focus();
  await page.keyboard.press("Space");
  await run(page).focus();
  await page.keyboard.press("Enter");
  await expect(answers(page)).toHaveCount(1);
  await expect(answers(page).first()).toContainText("no Google model was called");
});

test("a wrong access key is refused; the right one unlocks live mode, survives a reload and locks again", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Bench access key").fill("wrong-key-wrong-key-wrong-key");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(
    page.getByText("That key was not accepted. The bench stays in demo mode."),
  ).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("model-bench-access-key"))).toBeNull();

  await page.getByLabel("Bench access key").fill(KEY);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Live lanes unlocked for this tab.")).toBeVisible();
  await expect(page.getByText("No provider is configured.")).toBeVisible();
  // Without provider keys every lane is off and the page says why; nothing can be sent.
  await expect(page.getByRole("checkbox", { name: /OpenAI/ })).toBeDisabled();
  await expect(page.getByText(/^Needs (key|model id)$/).first()).toBeVisible();
  await expect(run(page)).toBeDisabled();

  await page.reload();
  await ready(page);
  await expect(page.getByText("Live lanes unlocked for this tab.")).toBeVisible();

  await page.getByRole("button", { name: "Lock bench" }).click();
  await expect(page.getByText("Demo mode.", { exact: false }).first()).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("model-bench-access-key"))).toBeNull();
});

test("a live run shows each lane's answer and its own failure (provider stubbed)", async ({
  page,
}) => {
  const lanes = [
    { id: "openai", label: "OpenAI · test-model", provider: "OpenAI" },
    { id: "anthropic", label: "Anthropic · test-model", provider: "Anthropic" },
  ].map((lane) => ({ ...lane, modelId: "test", configured: true, status: "ready", problem: null }));
  let sent: { headers: Record<string, string>; body: string } | undefined;
  await page.route("**/api/compare", async (route) => {
    const req = route.request();
    if (req.method() === "GET")
      return route.fulfill({
        json: { mode: req.headers().authorization ? "live" : "demo", models: lanes },
      });
    sent = { headers: req.headers(), body: req.postData() ?? "" };
    return route.fulfill({
      json: {
        mode: "live",
        results: [
          {
            modelId: "openai",
            label: "OpenAI · test-model",
            configured: true,
            text: "Calm.",
            ms: 412,
          },
          {
            modelId: "anthropic",
            label: "Anthropic · test-model",
            configured: true,
            error: "Provider said: overloaded",
            ms: 30,
          },
        ],
      },
    });
  });
  await open(page);
  await page.getByLabel("Bench access key").fill(KEY);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Live lanes unlocked for this tab.")).toBeVisible();
  await expect(page.getByText("spends provider credit")).toBeVisible();
  await prompt(page).fill("Say hi");
  await run(page).click();
  await expect(answers(page)).toHaveCount(2);
  await expect(page.locator('[data-lane="openai"].mb-answer')).toContainText("Calm.");
  await expect(page.locator('[data-lane="openai"].mb-answer')).toContainText("412 ms");
  await expect(page.locator('[data-lane="anthropic"].mb-answer')).toContainText(
    "Provider said: overloaded",
  );
  await expect(page.locator('[data-lane="anthropic"].mb-answer')).toContainText("Error");
  expect(sent?.headers.authorization).toBe(`Bearer ${KEY}`);
  expect(JSON.parse(sent!.body)).toEqual({ prompt: "Say hi", modelIds: ["openai", "anthropic"] });
});

test("the empty state offers the sample, and a Thai prompt of the longest size runs", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Bench access key").fill(KEY);
  await page.getByRole("button", { name: "Unlock" }).click();
  await page.getByRole("button", { name: "Lock bench" }).click();
  await expect(page.getByText("No answers yet")).toBeVisible();
  await page.getByRole("button", { name: "Try the sample prompt" }).click();
  await expect(answers(page)).toHaveCount(3);

  await prompt(page).fill("ก".repeat(4000));
  await expect(page.getByText("4000 / 4000 characters")).toBeVisible();
  await run(page).click();
  await expect(answers(page).first()).toContainText("4000 characters");
});

test.describe("server outage", () => {
  test.use({ outage: true });

  test("a failing server gives a readable message, not a blank page", async ({ page }) => {
    await open(page);
    await expect(page.getByRole("checkbox", { name: /OpenAI/ })).toBeChecked();
    await page.route("**/api/compare", (route) => route.abort());
    await prompt(page).fill("Anything");
    await run(page).click();
    await expect(alert(page)).toContainText(/fetch|network|failed|could not/i);
    await expect(run(page)).toBeEnabled();

    await page.unroute("**/api/compare");
    await page.route("**/api/compare", (route) =>
      route.fulfill({
        status: 429,
        json: { error: "Too many comparisons. Try again in a minute." },
      }),
    );
    await run(page).click();
    await expect(alert(page)).toHaveText("Too many comparisons. Try again in a minute.");
  });

  test("when the model list cannot be read the page says so", async ({ page }) => {
    await page.route("**/api/compare", (route) => route.abort());
    await open(page);
    await expect(alert(page)).toHaveText("The model list could not be read. Refresh to try again.");
  });
});

test("blocked session storage does not break unlocking", async ({ page }) => {
  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    Storage.prototype.setItem = blocked;
    Storage.prototype.getItem = blocked;
  });
  await open(page);
  await page.getByLabel("Bench access key").fill(KEY);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByText("Live lanes unlocked for this tab.")).toBeVisible();
});

test("the API refuses a bad prompt and unknown lanes; demo callers never reach a provider", async ({
  request,
}) => {
  const post = (data: unknown, headers?: Record<string, string>) =>
    request.post("/api/compare", { data, headers });
  expect((await post({ prompt: "", modelIds: ["openai"] })).status()).toBe(400);
  expect((await post({ prompt: "hi", modelIds: ["nope"] })).status()).toBe(400);
  expect((await post({ prompt: "x".repeat(4001), modelIds: ["openai"] })).status()).toBe(400);
  expect((await post("not json")).status()).toBeGreaterThanOrEqual(400);
  const demo = await post({ prompt: "hi there", modelIds: ["openai", "openai", "google"] });
  const body = await demo.json();
  expect(body.mode).toBe("demo");
  expect(body.results.map((r: { modelId: string }) => r.modelId)).toEqual(["openai", "google"]);
  // A wrong key is still demo.
  const wrong = await post(
    { prompt: "hi", modelIds: ["openai"] },
    { authorization: "Bearer wrong-wrong-wrong-wrong-wrong" },
  );
  expect((await wrong.json()).mode).toBe("demo");
  const list = await request.post("/api/mcp", {
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_models" } },
  });
  expect(JSON.stringify(await list.json())).toContain("openai");
});

test("security headers, and a real 404 page", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors");
  const missing = await request.get("/no-such-page");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("<h1");
});
