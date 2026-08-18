# M11 External Journey-Module Adoption - Umami

Date: 2026-08-16

## Result

**External compatibility: JOURNEY ADOPTED**

One currently valid Umami browser flow runs through the existing exported `journey(page)` contract. The experiment stopped after clean discovery, as required; it did not record HAR traffic, verify replay, run fault scenarios, or assess oracle findings.

## Target and boundaries

- Repository: `umami-software/umami`
- Exact checkout: `de474a1da915d4666768cad0af0bed5b3449d661`
- Base URL: `http://localhost:3000`
- Journey module: `validation/m11-umami-login.journey.ts`
- Journey contract: `journey(page)`
- Application modifications: `0`
- Failure Matrix execution modifications: `0`
- Validation-side wrapper required: `yes`
- Wrapper executable journey statements: `9`
- Uses browser `Page` only: `yes`
- Uses Playwright request fixture: `no`
- Uses direct application API setup: `no`

## Journey

The wrapper performs the smallest current authenticated flow established from the pinned UI:

```text
open /login
-> fill the rendered username and password fields
-> submit the rendered login form
-> arrive at /websites
-> click the rendered Boards navigation item
-> arrive at /boards
```

Credentials are supplied by `UMAMI_USER` and `UMAMI_PASSWORD`, defaulting to the local seeded Umami account `admin` / `umami`. The database, application process, and seeded account are setup outside the journey. No request fixture, Node fetch, Umami helper, or direct application API call is used by the wrapper.

The first wrapper attempt used `getByTestId`, which timed out because the product runner does not inherit Umami's Playwright config `testIdAttribute: 'data-test'`. The final wrapper uses the current rendered `data-test` attributes directly. This was validation-side adoption friction; no runner or application change was needed.

## Clean discovery

Command:

```text
npm run discover -- validation/m11-umami-login.journey.ts --base-url http://localhost:3000
```

Result:

```text
Clean journey: PASS
First-party dependencies discovered: 12
```

The exact normalized dependency inventory emitted by Failure Matrix was:

```text
POST /api/auth/verify
POST /api/auth/login
GET  /
GET  /websites
GET  /api/config
GET  /api/2fa/status
GET  /api/users/:uuid/websites
GET  /dashboard
GET  /boards
GET  /links
GET  /pixels
GET  /api/boards
```

The discovery fingerprint ended at `http://localhost:3000/boards` with no page errors. The browser observed one initial unauthorized auth verification and the later authenticated verification; Failure Matrix deduplicated those by method and normalized path while retaining statuses `401` and `200` in the baseline artifact. Same-origin Next.js navigation fetches are included because they are browser-observed fetch dependencies under the current filtering rules.

## Setup and stopping point

Umami required the existing M10 setup: the pinned source checkout, PostgreSQL with the temporary host-port override, the local `.env`, the successful source build, and `pnpm start`. No application source was changed by M11. The checkout retained an unrelated pre-existing working-tree change in `src/tracker/index.d.ts`; it was not touched or reverted by this experiment.

No clean HAR was recorded. No strict replay was attempted. No HTTP 500 or abort scenarios were generated or executed. No oracle assessment, finding, false-positive assessment, or external bug claim was made.

This result proves that an explicit page-only journey wrapper is practical for one real application. It does not prove external replay, external fault execution, oracle precision, or formal three-application validation.
