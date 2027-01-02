// Takes the two pictures on /demo from a running build in demo mode. Needs no key and calls no model.
//   npm run build && npm run start
//   node e2e/capture-demo.mjs http://localhost:3000
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const folder = fileURLToPath(new URL("../public/demo/", import.meta.url));
const shots = [
  { file: "sample-run.png", width: 1184 },
  { file: "sample-run-phone.png", width: 392 },
];

mkdirSync(folder, { recursive: true });
const browser = await chromium.launch();
try {
  for (const { file, width } of shots) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: "dark",
    });
    await page.goto(base);
    await page.getByRole("checkbox", { name: /OpenAI/ }).waitFor({ state: "attached" });
    await page.getByRole("button", { name: "Run comparison" }).click();
    await page.getByText("3 returned").waitFor();
    const answers = await page.getByText(/^Demo lane: no .+ model was called\./).count();
    if (answers !== 3) throw new Error(`expected 3 demo answers, got ${answers}`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".mb-results").screenshot({ path: folder + file });
    await page.close();
  }
} finally {
  await browser.close();
}
