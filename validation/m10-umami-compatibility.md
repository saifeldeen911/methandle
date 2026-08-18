# M10 External Compatibility Spike - Umami

Date: 2026-08-16

## Result

**Blocked before dependency discovery.** The selected application's existing Playwright specs are not a clean journey at the pinned upstream commit, and they do not satisfy the current exported `journey(page)` module contract. The experiment stopped before HAR recording, replay verification, or fault mutation. No live fallback was used.

This is compatibility evidence, not formal external validation. It does not evaluate the controlled 4-of-5 kill bar.

## Candidate Research

| Application | Upstream evidence | Journey/setup | Decision |
| --- | --- | --- | --- |
| [Umami](https://github.com/umami-software/umami) | Next.js 16.3, React 19, active MIT project; pinned below | Existing `tests/e2e/login.spec.ts` and `website.spec.ts`; one local PostgreSQL service | Selected: simplest credible candidate |
| [Payload CMS](https://github.com/payloadcms/payload) | Next.js/React, active MIT project; observed head `76091c0d3ae30a91e872d9ee6e1a2a8a620bf986` | Existing Playwright coverage, but monorepo feature apps and Docker database harness | Rejected for this first probe: heavier setup |
| [Strapi](https://github.com/strapi/strapi) | React admin, active upstream; observed head `acf0ce20345e17fc443a7c79f2744fb072da6080` | Existing Playwright coverage, but Yarn/Nx workspace, generated test apps, and database matrix | Rejected for this first probe: heavier setup |

## Selected Application

- Repository: `umami-software/umami`
- Exact upstream commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Version: `3.3.0`
- Framework: Next.js `16.3.0`, React `19.2.8`
- Temporary checkout: an external temporary directory outside this repository
- Intended journey: existing `tests/e2e/login.spec.ts`, `logs user in with correct credentials and logs user out`
- Secondary journey attempted: existing `tests/e2e/website.spec.ts`, `adds a website`

## Setup

The setup used the upstream source checkout without changing Umami source files.

1. Cloned the repository at the exact commit above.
2. Ran `pnpm install --frozen-lockfile` with Node `v22.20.0` and pnpm `10.13.1`.
3. Started the upstream PostgreSQL `15-alpine` Compose service after starting Docker Desktop.
4. Created a temporary local `.env` containing `DATABASE_URL` and an `APP_SECRET`.
5. The upstream Compose file does not publish PostgreSQL to the host, so a temporary Compose override outside the checkout published `5432:5432`; no Umami source or product file was changed.
6. Ran the source build and used `pnpm start` through the existing Playwright web-server configuration.

Measured setup commands:

- `pnpm install --frozen-lockfile`: `131.2s` (pnpm-reported).
- First `pnpm run build`: `61.405s`, failed because host-side source mode could not reach the unexposed database port.
- Successful `pnpm run build` after the temporary port override: `184.143s`.
- Existing login spec attempt: `35.472s` by PowerShell `Measure-Command`.
- The measured setup steps total at least `412.2s` (`6m 52s`), excluding clone time and the PostgreSQL image pull.

## Journey Evidence

The existing login spec did not establish a clean journey:

- The successful login landed at `/websites`, while the spec expects `/dashboard`.
- The same spec's blank-input assertion fails strict mode because `/Required/i` matches two elements.
- The logout helper depends on selectors that are not present in the current UI (`button-profile` and `item-logout`).

The existing website spec also failed before its substantive flow:

- `website.spec.ts` timed out waiting for `data-test="button-website-add"` on `/settings/websites`.
- Source inspection shows the current settings page has no such selector and the spec also assumes stale edit-link and tab selectors.

Passing the existing login spec directly to the current product produced:

```text
Playwright Test did not expect test.describe() to be called here.
```

The current product requires a module exporting `async journey(page)`. Umami's specs register `test.describe()` and export no journey function. The website helpers also use Playwright's `{ request }` fixture to make live `POST /api/auth/login`, create, and delete calls outside the browser page. Importing or wrapping those helpers would bypass the product's strict HAR replay safety model.

An application-specific page-only adapter would therefore be required. It was not created because the M10 contract rule says to stop at this blocker rather than build around it.

## Discovery and Replay

| Measure | Result |
| --- | --- |
| Product discovery | Not run successfully; journey-module import failed |
| Dependencies discovered by product | `0` |
| Trace/source-inferred API patterns | `5`, not product output: `POST /api/auth/verify`, `GET /api/config`, `POST /api/auth/login`, `GET /api/2fa/status`, `GET /api/users/:uuid/websites` |
| Normalized inventory | Not established by the product; the five entries above are source-derived only |
| Clean HAR baseline | Not recorded |
| Strict replay verification | Not attempted |
| Replay status | `NOT ATTEMPTED - JOURNEY_CONTRACT_BLOCKED` |
| Replay mismatch reasons | Not applicable; the run stopped before recording |
| HTTP 500 scenarios generated/executed | `0 / 0` |
| Abort scenarios generated/executed | `0 / 0` |
| Verified / invalid / replay-mismatch counts | `0 / 0 / 0`; no scenario phase was reached |
| Full sweep duration | Not measured; the sweep was not started |

No application-specific Failure Matrix modification, expectation, replay matcher, or live mutation fallback was used.

## Findings and Assessment

- Automated findings: none; no fault scenarios ran.
- High-confidence findings manually assessed: none; no high-confidence finding existed to inspect.
- False positives: none observed, but the oracle was not exercised.
- Confirmed external bugs: none.
- Intentional behavior: no fault-state behavior was evaluated.
- Unsupported behavior exposed: Playwright Test wrapper modules, specs with stale selectors/assertions at this upstream commit, request-fixture backend calls, and the lack of a journey-module adapter.
- Potential replay risks if an adapter were attempted: dynamic authentication tokens, Next.js RSC/dev-server traffic, and relative-time text in the website list. These were not used to justify a workaround and were not experimentally classified.

Setup was not shown to be cheaper than manually writing resilience tests. The probe required a database, source build, temporary host-port wiring, and spec/contract incompatibility work, then produced no matrix. It is not worth rerunning for these exact specs without an upstream journey refresh and an explicit decision about the journey-module adoption blocker.

## Conclusion

M10 failed as a compatibility run at the smallest observed blocker: the current product accepts exported journey modules, while the selected maintained application's existing Playwright coverage is test-runner-specific and stale against the pinned UI. The correct next experiment is to isolate journey adoption with the smallest possible supported contract, without changing replay or fault behavior. This result is not a reason to add a generalized adapter or unsafe live mode.
