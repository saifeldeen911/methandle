# Contributing

## Setup

Use Node.js 22 or newer:

```bash
npm ci
npx playwright install chromium
```

## Verification

Run the focused checks before submitting a change:

```bash
npm run typecheck
npm run build
npm pack --dry-run --json
npm test
npm run demo:e2e
```

## Scope and artifacts

Keep the product to its documented Chromium, exported `journey(page)`, same-origin strict-replay, HTTP 500/abort, deterministic-oracle, CLI, and local-artifact boundary. Do not add generic chaos, crawling, AI, server lifecycle, hosted, or library-API features without a new product decision.

Keep `.methandle/`, HARs, screenshots, logs, `.env` files, and result JSON local. Never commit or upload them; they can contain secrets and personal data.
