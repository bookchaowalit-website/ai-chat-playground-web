# Model Bench — chat playground

Send one prompt to several configured AI models and read the answers in
parallel lanes. Provider keys live only in the deployment environment; models
without a key are shown as "needs key" and are never called.

## Configuration (server-side env vars)
| Provider | Key | Model id (required) |
| --- | --- | --- |
| OpenAI | `OPENAI_API_KEY` | `OPENAI_MODEL_ID` |
| Anthropic | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL_ID` |
| Google | `GOOGLE_GENERATIVE_AI_API_KEY` | `GOOGLE_MODEL_ID` |

A lane runs only when **both** its key and its model id are set. There are no
built-in default model ids (providers retire them); an unset, malformed, or
known-retired id (e.g. `claude-3-5-*`, `gemini-1.5-*`) marks the lane
"needs model id" / "invalid model id" with the reason, and it is never called.
`GET /api/compare` and the MCP `list_models` tool report each lane's status.

### Access gate (demo vs live)

Provider keys are spent only for callers that send
`Authorization: Bearer <COMPARE_ACCESS_TOKEN>` (the page has a "Bench access
key" field; the key is kept in `sessionStorage` for that tab only). Everyone
else gets **demo mode**: every lane returns labelled sample text and no
provider is called. If `COMPARE_ACCESS_TOKEN` is unset or shorter than 24
characters, live mode is off for everyone (fail closed). Generate one with
`openssl rand -base64 32` and keep it in Infisical.

### Demo case (`/demo`)

One sample prompt run in demo mode: a screen capture, the steps to repeat it, and how demo mode differs from live
providers. It reports no live provider result. When the demo text (`lib/demo.ts`) or the answer lanes change, take the
captures again from a running build: `node e2e/capture-demo.mjs http://localhost:3000`.

`NEXT_PUBLIC_SITE_URL` overrides the canonical origin used in metadata,
`robots.txt`, and `sitemap.xml`.

## Limits on `POST /api/compare`
- Prompt ≤ 4,000 characters, only known lane ids (`openai`, `anthropic`, `google`), duplicates removed.
- ≤ 600 output tokens per model, 30 s timeout, 1 retry.
- Rate limit: 10 comparisons per client per minute.
- Daily cap for the whole deployment: `COMPARE_DAILY_REQUEST_CAP` requests per
  UTC day (default 500). It fails closed: once reached (429 with
  `Retry-After`), if the value is not a positive integer (503), or if the
  counter store is unreachable (503), no provider is called.
- Counters are per server instance by default. Set
  `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV's
  `KV_REST_API_URL` + `KV_REST_API_TOKEN`) to share them durably across
  instances (`lib/rateLimit.ts`).
- Provider error messages are truncated before being returned.

`/api/mcp` exposes a read-only `list_models` tool (no prompt execution).

## Run
```bash
npm ci
npm run dev
```

## Checks (same as CI)
```bash
npm run lint
npm run typecheck
npm test           # Vitest: access gate, compare validation + handler, rate limit, MCP, routes, page render, Sentry
npm run build
```

CI (`.github/workflows/ci.yml`) runs the shared Node workflow (with a line-coverage gate) and the shared security
scan on every push and PR to `main`. No test calls a real provider.

## Error reporting

`lib/sentry.ts` + `instrumentation*.ts` send front-end and server errors to Sentry when `NEXT_PUBLIC_SENTRY_DSN` is
set: errors only, no tracing or replay, and request data (prompts, the access key header), user, breadcrumbs, extra
context and stack frame variables are stripped before sending.

## Related
- **Mobile App:** [bookchaowalit-chat-playground-mobile](https://github.com/bookchaowalit-mobile/bookchaowalit-chat-playground-mobile)
- **Portfolio:** [bookchaowalit.com](https://bookchaowalit.com)
