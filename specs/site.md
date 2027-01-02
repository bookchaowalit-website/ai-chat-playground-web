# Requirements and acceptance criteria: ai-chat-playground-web

What this app must do, and how to see that it does. Taken on 2026-12-31 from `PRODUCT.md` and from the behaviour that the
code and tests already hold; it adds no new promise. A named test checks the main part of its criterion, not every word of it. What the app is, for whom and what it must not claim: `PRODUCT.md`.

## Acceptance criteria

### AC-01 First visit

- **Given / when:** A visitor opens `/`.
- **Then:** The page shows the sample prompt with three labelled demo answers, without sending a run request. Editing the prompt removes the sample answers.
- **Checked by:**
  - `tests/home-interaction.test.tsx`: "opens on the sample with its demo answers, without a request, and typing replaces it"
  - `e2e/chat.e2e.ts`: "first visit shows the sample, and a demo run answers every lane without calling a model"

### AC-02 One answer per lane

- **Given / when:** A user picks lanes, types a prompt and presses Run comparison.
- **Then:** Each picked lane gets its own answer with its time, or its own error. A lane that is switched off is not asked.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "first visit shows the sample, and a demo run answers every lane without calling a model"
  - `e2e/chat.e2e.ts`: "a live run shows each lane's answer and its own failure (provider stubbed)"

### AC-03 Bad input

- **Given / when:** The prompt is empty, only spaces or invisible characters, or over 4,000 characters after trimming, or no known lane is picked.
- **Then:** The server refuses the request. On the page, a prompt of only spaces or no picked lane disables Run and says why.
- **Checked by:**
  - `tests/compare.test.ts`: "rejects missing, oversized, or malformed input"
  - `tests/compare.test.ts`: "rejects prompts made only of zero-width characters or a BOM"
  - `e2e/chat.e2e.ts`: "Run says why it cannot run, and the keyboard alone runs it"
  - `e2e/chat.e2e.ts`: "the API refuses a bad prompt and unknown lanes; demo callers never reach a provider"

### AC-04 Who can spend provider credit

- **Given / when:** A valid run request arrives without the exact access token, or no token of at least 24 characters is configured.
- **Then:** It gets labelled demo answers and no provider is called. Only the exact token reaches a configured provider.
- **Checked by:**
  - `tests/access.test.ts`: "never calls a provider for an anonymous caller, even when keys are set"
  - `tests/access.test.ts`: "never calls a provider for a wrong token"
  - `tests/access.test.ts`: "calls configured providers only with the access token"
  - `tests/access.test.ts`: "fails closed when the configured token is too short to be a secret"

### AC-05 Unlock and lock

- **Given / when:** A user enters the access key on the page, then presses Lock bench.
- **Then:** A wrong key is refused and not stored. The right key is kept in `sessionStorage` and is removed by Lock bench. It survives a reload only when the browser allows `sessionStorage`. A demo-mode run never sends a held key.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "a wrong access key is refused; the right one unlocks live mode, survives a reload and locks again"
  - `tests/home-interaction.test.tsx`: "never sends a held key with a demo-mode run"
  - `tests/home-interaction.test.tsx`: "drops a superseded unlock result so Lock bench stays locked"

### AC-06 Lane that is not set up

- **Given / when:** A provider has no key, no model id, a malformed id or a known retired one.
- **Then:** In live mode the lane is marked, cannot be picked on the page and is not called. No key value appears in the lane list.
- **Checked by:**
  - `tests/compare.test.ts`: "is ready only with both a valid model id and a key"
  - `tests/compare.test.ts`: "rejects malformed and known-retired model ids with a clear message"
  - `tests/compare.test.ts`: "describes lanes without leaking key values"
  - `tests/home-interaction.test.tsx`: "unlocks with a key, disables unconfigured lanes, shows timings and errors, then locks"

### AC-07 Spending limits

- **Given / when:** Live runs come faster than the limits allow, or the limit counter cannot be used.
- **Then:** A client over its limit, or over the daily cap, gets 429. The counts are per server instance unless a shared Upstash or Vercel KV store is configured. A misconfigured cap or a failing counter store gets 503, so the run is refused.
- **Checked by:**
  - `tests/rateLimit.test.ts`: "returns 429 with Retry-After once a client exceeds its window"
  - `tests/rateLimit.test.ts`: "enforces the deployment-wide daily cap across clients"
  - `tests/rateLimit.test.ts`: "fails closed when the cap is misconfigured"
  - `tests/rateLimit.test.ts`: "fails closed when the counter store errors"
- **Not caught by a test:** the configured numbers (10 per minute, 500 a day, 600 output tokens, 30 s timeout). Check them in the review.

### AC-08 Server failure

- **Given / when:** The server cannot be reached or refuses the run with its own JSON error, or a provider returns a long error.
- **Then:** The page shows a readable message and Run can be pressed again. When the request for the model list fails, the page says so. A long provider error is shortened. A reply in another shape counts as a failure too.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "a failing server gives a readable message, not a blank page"
  - `e2e/chat.e2e.ts`: "when the model list cannot be read the page says so"
  - `tests/compare.test.ts`: "truncates long provider errors"

### AC-09 MCP is read only

- **Given / when:** A program calls `/api/mcp`.
- **Then:** The only tool is `list_models`. It reports lane status and calls no provider. Any other tool name gets an error.
- **Checked by:**
  - `tests/mcp-route.test.ts`: "echoes the id and exposes only the read-only list_models tool"
  - `tests/mcp-route.test.ts`: "list_models reports each lane's real status and never calls a provider"
  - `tests/mcp-route.test.ts`: "rejects an unknown tool instead of pretending to run a prompt"

### AC-10 Unknown address

- **Given / when:** A visitor opens an address that does not exist.
- **Then:** The answer is a 404 page with a heading.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "security headers, and a real 404 page"
- **Not caught by a test:** the link back to the app on that page.

### AC-11 Error reports

- **Given / when:** Something fails in the browser or on the server.
- **Then:** With no Sentry address nothing is sent. User, request data, breadcrumbs and extra context are removed from each error, and query strings of addresses in its text are cut, but not inside structured log parameters. Free text is not searched for personal data. The SDK's own session and delivery reports do not pass this filter.
- **Checked by:**
  - `tests/sentry.test.ts`: "Sentry stays disabled when no DSN is configured"
  - `tests/sentry.test.ts`: "scrubEvent drops request data, user, breadcrumbs and extra context"
  - `tests/sentry.test.ts`: "strips queries from the top-level message, logentry and fingerprint of a thrown string"
  - `tests/sentry.test.ts`: "strips query strings from URLs in the exception message, frames and debug images"

### AC-12 Keyboard

- **Given / when:** A user works with the keyboard.
- **Then:** With a lane focused, Space switches it on or off; with Run comparison focused, Enter runs it.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "Run says why it cannot run, and the keyboard alone runs it"
- **Not caught by a test:** the Tab order, and where focus goes after Try the sample prompt (a known limit in `PRODUCT.md`).

### AC-13 Demo case page

- **Given / when:** A visitor opens `/demo`, directly or from the link on `/`.
- **Then:** The page shows a screen capture of one demo run of the sample prompt, the steps to repeat it, the exact texts to expect, how demo mode differs from live providers, and what the sample does not show. Following the steps gives the listed texts and sends nothing outside this app. It states no result of a live provider.
- **Checked by:**
  - `e2e/chat.e2e.ts`: "the demo case page shows its capture, and its steps give the answers it lists with no call outside this app"
  - `tests/demo-case.test.tsx`: "keeps the captures in step with what demo mode returns"
  - `tests/demo-case.test.tsx`: "gives a request that the demo handler answers with the listed texts, without calling a model"

## Done when

1. `npm run lint`, `npm run typecheck` and `npm test` pass, and so does CI on the pull request.
2. Every criterion above still holds. A change of behaviour changes its criterion and its test in the same pull request.
3. After the merge the live address in `PRODUCT.md` answers 200 and shows the change.
