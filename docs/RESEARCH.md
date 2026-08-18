# methandle research

**Status:** ✅ BUILD — as a focused validation prototype first  
**Research updated:** 2026-08-17<br>
**Category:** Frontend resilience / failure-state coverage / Playwright developer tooling<br>
**Recommended first form:** Local-first TypeScript CLI + terminal Failure Matrix<br>
**Working project name:** methandle<br>
**CLI/package name:** methandle (`0.1.0-alpha.0` public-alpha candidate; publication remains a deliberate external release step).
**Verification reconciliation:** 2026-08-16 — Claude review independently cross-checked against current primary sources. Net effect: build verdict unchanged, `Chaos Maker` restored as verified, `chaosbringer` upgraded as a much stronger adjacent competitor, and the commercial/novelty assessment narrowed further.

---

## Verification Reconciliation — Claude Review + Independent Re-check (2026-08-16)

Claude's review was useful, but it contained one material false correction and one adoption claim that should not be treated as established fact. This section supersedes the prior addendum.

### Confirmed from Claude's review

- `critical-api-finder` is real and matches the description used in this document: it runs an existing Playwright journey, discovers runtime API patterns, then reruns the journey with each pattern forced to HTTP 500 and records whether the original test still passes.
- Marcano et al.'s 2026 Uber mobile-chaos paper is real. The reported scale is over **180,000 chaos tests across 47 critical flows**, with **23 resilience risks** identified.
- `chaosbringer` is substantially more capable than the first version of this document credited. Its release history confirms **AFL-style coverage-guided action selection using V8 precise coverage**, and its current repository includes `@mizchi/server-faults`, `@mizchi/playwright-faults`, and `@mizchi/playwright-v8-coverage`. It also supports HAR replay, scripted/verified journeys, invariants, fault timelines, regression-oriented investigation, load scenarios, and optional AI-assisted discovery.
- `chaosbringer` can correlate server-side injected faults with browser-side runs through W3C `traceparent`, so it is not merely a random browser chaos crawler.

### Rejected after verification

Claude's statement that **`Chaos Maker` / `@chaos-maker/playwright` could not be confirmed and looked fabricated is incorrect.**

Both are currently resolvable:

- repository: `https://github.com/chaos-maker-dev/chaos-maker`
- npm Playwright adapter: `https://www.npmjs.com/package/@chaos-maker/playwright`

The repository currently documents a broad multi-framework fault surface including Playwright, Cypress, WebdriverIO, Puppeteer, network faults, streaming failures, WebSocket/SSE behavior, deterministic scenarios, stream replay/mutation, and reporting.

Therefore **do not retract Chaos Maker from the competitive analysis.**

### Adoption claim corrected

Claude also described `chaosbringer` as "GitHub-only, no npm release." That should not be carried forward as a factual claim. The repository has tagged releases, package-specific release automation, install instructions using `pnpm add chaosbringer`, and release notes discussing package publishing. This document therefore avoids making an npm-availability/adoption claim unless directly verified from the registry.

What is safe to say from the repository snapshot used in this pass is that `chaosbringer` is actively developed and already has a meaningful amount of implementation depth. Its current public GitHub page showed roughly **150 commits and 44 stars** during this verification pass. These counts are time-sensitive and are not part of the product thesis.

### Additional evidence added in this pass

The 2026 CAST resilience-testing paper is highly relevant conceptually. CAST replays production traffic, injects application-level faults, and uses a multi-faceted oracle to automatically assess resilience in cloud services. It reported 137 potential vulnerabilities across four large applications, 89 confirmed by developers, and 90% coverage on a 48-bug benchmark.

CAST is server/cloud-oriented rather than frontend-UX-oriented, so it does not replace this project. But it is important evidence that the broader **replay → fault mutation → automated resilience oracle** architecture is already validated elsewhere. The novelty here must therefore come from applying that discipline to **user-visible frontend failure-state coverage**, not from the architecture pattern itself.

### Net effect on the recommendation

The verdict remains **build a focused validation prototype**, but the remaining wedge is smaller than either earlier review stated.

The project is **not differentiated by**:

- Playwright execution;
- network fault injection;
- HAR replay;
- chaos crawling;
- scripted journeys;
- invariants;
- baseline comparison;
- fault timelines;
- CI integration;
- optional AI investigation.

The project is only differentiated if it makes this workflow first-class and automatic:

> **trusted journey → runtime dependency inventory → deterministic replay verification → automatic applicable per-dependency fault sweep → automatic evidence-based degraded-UX classification with explicit uncertainty → dependency × fault coverage matrix and regression delta**

That is now the bar for continuing the project.

---

# 1. Executive Decision

methandle is still worth building, but the defensible product is narrower than the first research pass suggested.

The project should **not** try to become:

- a generic frontend chaos-engineering framework;
- a better network fault-injection library;
- an autonomous browser crawler;
- an AI testing platform;
- a replacement for Playwright;
- a broad end-to-end testing product.

Those categories are increasingly occupied.

The project should instead own one specific workflow:

> **Take a known frontend journey, discover the runtime dependencies behind it, record a deterministic baseline, replay that journey while mutating one dependency at a time, and identify whether each degraded UI state is healthy, handled, broken, or requires review.**

The central product abstraction is:

> **Failure-state coverage for frontend user journeys.**

The central engineering idea is:

> **Mutation testing for frontend dependency failures.**

Traditional mutation testing mutates source code and asks whether tests catch the change.

methandle mutates the behavior of runtime dependencies and asks whether the frontend degrades correctly.

```text
known user journey
      ↓
record real dependency behavior
      ↓
replay deterministically
      ↓
mutate one dependency
      ↓
observe degraded UI
      ↓
classify with evidence + confidence
      ↓
dependency × fault matrix
```

## Updated verdict

| Dimension | Assessment |
|---|---:|
| Problem validity | 9/10 |
| Technical feasibility | 9/10 |
| Novelty of low-level mechanisms | 2/10 |
| Novelty of exact workflow | 6/10 |
| OSS usefulness potential | 7.5/10 |
| Commercial defensibility today | 4/10 |
| Solo-developer MVP feasibility | 9/10 |
| Build recommendation | **YES — prototype now** |

The mechanisms are intentionally not novel. The product only remains worth building if the **workflow, oracle precision, evidence quality, and failure-state matrix** are meaningfully better than composing existing tools manually.

---

# 2. What Changed From the Previous Version

The previous design was directionally correct, but deeper research changed five important assumptions.

## 2.1 Fault injection and chaos execution are commodity layers for this project

Playwright already provides request interception, fulfillment, aborting, timing control through custom routing, HAR recording/replay, screenshots, traces, isolated browser contexts, and parallel test workers.

Chaos Maker is a verified, active adjacent project with a broad frontend-chaos surface across Playwright, Cypress, WebdriverIO, and Puppeteer. Its documented scope includes network failures, streaming failures, WebSockets, SSE, deterministic scenarios, stream replay/mutation, presets, and reporting.

`chaosbringer` is even closer and broader than the first research pass suggested. Its current repository/release history includes:

- Playwright-based chaos crawling;
- 500 / delay / abort injection;
- browser lifecycle and runtime faults;
- user-authored invariants;
- HAR record/replay;
- action trace replay and minimization;
- AFL-style coverage-guided action selection using V8 precise coverage;
- an optional VLM/AI advisor when heuristic exploration stalls;
- verified journey/recipe replay without requiring an LLM on every run;
- server-side fault injection through `@mizchi/server-faults`;
- browser/server correlation through W3C `traceparent`;
- direct Playwright fault primitives through `@mizchi/playwright-faults`;
- screenshots, artifacts, fault timelines, regression-oriented analysis, JUnit/CI output;
- scenario/load execution over scripted journeys.

Therefore, **do not build generic chaos infrastructure, crawling, replay, or a general invariant framework as the product.** Those layers already exist.

## 2.2 Automatic dependency discovery is not novel

`critical-api-finder` already:

1. runs a Playwright test as a baseline;
2. observes API requests;
3. normalizes dynamic paths;
4. reruns the journey once per discovered endpoint;
5. forces that endpoint to return 500;
6. marks it critical if the existing test fails.

That validates the workflow technically, but also proves that:

> “discover APIs and block each one in turn” is only a foundation.

## 2.3 Record → replay should be central, not an optimization

The first version treated replay mainly as a future efficiency improvement.

It should instead be part of the core execution model.

Repeatedly running a real checkout or mutation-heavy journey against a live backend can:

- create many orders;
- send emails;
- consume coupons;
- mutate inventory;
- trigger payment-like effects in test environments;
- alter profile state;
- make runs non-deterministic;
- make baseline/failure comparisons noisy.

The safer model is:

```text
REAL RUN ONCE
journey → backend
        ↓
capture API traffic + UI baseline

FAULT RUNS
journey → interception layer
              ├─ target request → mutate
              └─ other requests → replay baseline response
```

Playwright already supports HAR-based network replay. Custom route handlers can participate in routing and defer via `route.fallback()`, which makes a layered mutation-over-replay architecture feasible.

## 2.4 The oracle must expose uncertainty

The original `PASS / WARN / FAIL` model is too coarse.

A frontend can behave correctly even when the original happy-path Playwright assertion fails.

Example:

```text
POST /api/checkout → 500

UI:
"We couldn't complete your payment.
Your card has not been charged.
Try again."
```

The journey did not reach `/success`, but the failure was handled correctly.

The product needs semantic result states:

- **HEALTHY**
- **HANDLED**
- **BROKEN**
- **REVIEW**

and a separate confidence level:

- **HIGH**
- **MEDIUM**
- **LOW**

## 2.5 The repository should start much simpler

Do not begin with six packages, adapters, a hosted service, or a monorepo.

Start with one TypeScript package and one executable.

The product has not earned architecture yet.

---

# 3. The Problem

Modern frontends are deeply dependent on asynchronous backend behavior.

Happy-path testing usually answers:

> “Does checkout work when everything works?”

That does not answer:

> “What does checkout become when one of its dependencies stops behaving?”

Examples:

- `GET /api/cart` returns 500;
- `GET /api/me` hangs;
- `POST /api/checkout` returns 503;
- a request is aborted;
- a successful response contains an empty collection;
- a response body is malformed;
- one field disappears;
- authentication returns 401;
- a mutation fails after optimistic UI already updated;
- a non-critical widget fails and accidentally blocks the whole screen.

The frontend may then:

- crash;
- display a blank region;
- spin forever;
- expose raw implementation errors;
- claim success after a failed mutation;
- clear data incorrectly;
- redirect in a loop;
- remove the user's recovery path;
- block an otherwise usable workflow;
- degrade gracefully.

Developers can manually write tests for all of these.

The real problem is the amount of **knowledge and manual enumeration** required:

1. know every dependency used by the journey;
2. decide which faults apply to each dependency;
3. implement each fault;
4. rerun the journey safely;
5. know what degraded state to expect;
6. inspect enough evidence to determine whether the result is acceptable;
7. maintain all of these tests as the application changes.

methandle changes the workflow from:

> “Remember to write resilience tests for the endpoints that might matter.”

to:

> **“Give me this journey and show me its uncovered failure states.”**

---

# 4. Evidence That the Problem Is Real

## 4.1 `critical-api-finder` independently validates runtime dependency discovery

The project exists specifically because reading frontend source is not a reliable way to decide which backend requests are load-bearing for a real journey.

It empirically discovers dependency importance by running the journey and forcing observed endpoints to fail.

That strongly validates:

- runtime discovery;
- journey-scoped dependency analysis;
- endpoint normalization;
- one-dependency-at-a-time fault experiments.

## 4.2 Large-scale mobile chaos testing validates the user-facing resilience problem

A 2026 paper describing Uber's mobile chaos testing system reports over 180,000 automated chaos tests across 47 critical flows since Q1 2024.

The paper reports 23 resilience risks, including cases where backend failures degraded core user flows and application crashes that were detectable through client-side chaos testing rather than backend testing alone.

The scale is different from this project, but the underlying lesson is directly relevant:

> backend availability behavior and user-visible resilience are not the same problem.

## 4.3 Application-level chaos remains underrepresented

A 2025 empirical study of 971 GitHub repositories using popular chaos-engineering tools found most injected faults focused on network disruption, instance termination, and resource stress, while application-level faults represented only a small portion of observed fault scenarios.

This supports the idea that there is room for tooling focused specifically on **what the application presents to the user after faults occur**.

## 4.4 The oracle problem is a real research problem

Recent work such as WebTestPilot explicitly identifies automated test-oracle inference as difficult because a testing system must distinguish a real application defect from incorrect or unstable judgment.

That supports an important architectural rule for this project:

> **Do not make a stochastic LLM the authority for v0.1.**

Use deterministic, high-confidence signals first.

## 4.5 CAST validates replay + fault mutation + automated resilience oracles outside the frontend

The 2026 CAST paper describes an automated resilience-testing system for production cloud services that:

- replays real production traffic;
- injects application-level faults;
- prunes a large combinatorial fault space;
- automatically evaluates resilience using a multi-faceted oracle.

Across four large applications, the authors report 137 potential vulnerabilities, 89 confirmed by developers. On a 48-bug benchmark, CAST reports 90% coverage.

This is not a frontend testing product and does not evaluate degraded browser UX. Its relevance is architectural:

> **replay + systematic fault mutation + an automated resilience oracle is already a validated systems-testing pattern.**

methandle must differentiate on the **frontend/user-visible coverage model and developer workflow**, not by claiming that replay-driven resilience testing itself is novel.

---

# 5. Current Competitive Landscape

This section is the most important constraint on product scope.

---

## 5.1 Playwright

Playwright already provides the browser infrastructure this project needs.

Relevant primitives include:

- observing XHR/fetch traffic;
- request routing;
- request aborting;
- custom response fulfillment;
- custom route composition;
- HAR recording;
- HAR replay;
- screenshots;
- traces;
- console/page-error capture;
- browser contexts;
- parallel workers.

Playwright HAR replay can serve matching requests from a recorded archive instead of hitting the backend. Matching uses URL and HTTP method, and POST requests also match their payload.

### Implication

methandle should be a **Playwright companion**, not a browser-automation framework.

---

## 5.2 `critical-api-finder`

Current workflow:

```text
Playwright journey
      ↓
baseline request discovery
      ↓
normalize requests
      ↓
endpoint A → 500 → rerun
endpoint B → 500 → rerun
endpoint C → 500 → rerun
      ↓
did existing test fail?
```

It already covers:

- baseline discovery;
- dynamic path normalization;
- one-endpoint-at-a-time experiments;
- 500 injection;
- JSON output;
- existing Playwright test integration.

### What it does not currently own

- multiple failure classes per dependency;
- record/replay as the default safety model;
- user-visible degraded-state classification;
- high-confidence UI anti-pattern detection;
- `HEALTHY / HANDLED / BROKEN / REVIEW`;
- dependency × fault matrix as the primary report;
- baseline-vs-fault UI evidence;
- PR failure-state delta.

### Consequence

If this project becomes:

> `critical-api-finder` + more status codes

stop.

---

## 5.3 Chaos Maker — verified adjacent fault engine

Chaos Maker is confirmed to exist and should remain in the competitive analysis.

Current primary sources:

- GitHub: `chaos-maker-dev/chaos-maker`
- npm: `@chaos-maker/playwright`

Its current repository documents support for:

- Playwright;
- Cypress;
- WebdriverIO;
- Puppeteer;
- network failures and latency;
- WebSockets;
- SSE;
- `fetch(...).body` stream mutation;
- deterministic seeded scenarios;
- stream recording/replay;
- AI-stream failure scenarios;
- human-interaction chaos;
- reports.

### What it primarily solves

It is a powerful **fault-execution layer**. The developer still configures or selects the chaos behavior and still needs an assertion/oracle for what acceptable degraded UX means.

Conceptually:

```ts
injectChaos(page, {
  network: {
    failures: [...]
  }
});
```

### Consequence

Do not compete on:

- a richer fault DSL;
- stochastic chaos;
- streaming corruption;
- WebSocket/SSE chaos;
- generic framework adapters;
- generic stream replay.

If the project later needs those capabilities, use native Playwright primitives or integrate an existing engine rather than recreating an entire chaos framework.

---

## 5.4 `chaosbringer` — strongest direct strategic threat

`chaosbringer` materially narrows the product opportunity.

Its current repository and releases show a much broader system than "random browser actions under 500s." It includes:

- Playwright chaos crawling;
- weighted and coverage-guided action selection;
- AFL-style V8 precise-coverage feedback;
- optional AI/VLM action advice when heuristic exploration stalls;
- network faults;
- page lifecycle/runtime faults;
- user-authored invariants;
- HAR record/replay;
- trace replay and minimization;
- scripted and verified journey recipes;
- recipe replay without LLM calls;
- fault timelines and investigation tooling;
- baseline/regression-oriented analysis;
- CI/JUnit outputs;
- scenario/load execution;
- integration with existing Playwright tests;
- direct fault primitives in `@mizchi/playwright-faults`;
- V8 coverage helpers in `@mizchi/playwright-v8-coverage`;
- server-side 5xx/latency injection through `@mizchi/server-faults`;
- browser/server correlation through W3C `traceparent`.

### Important consequence

Several things previously treated as differentiators are **not differentiators anymore**:

- known or scripted journeys;
- replay;
- chaos execution;
- browser artifacts;
- invariants;
- baseline comparison;
- CI;
- optional AI-guided investigation.

### What still appears missing as a first-class workflow

During this verification pass, I did **not** find a documented primary workflow that automatically:

1. takes one trusted existing journey;
2. inventories the runtime API/dependency surface of that journey;
3. normalizes/deduplicates those dependencies as explicit coverage rows;
4. generates applicable fault classes for each dependency;
5. executes a deterministic **one-dependency-at-a-time sweep**;
6. automatically classifies the resulting user-visible degraded state as `HEALTHY / HANDLED / BROKEN / REVIEW` with confidence;
7. produces a **dependency × fault coverage matrix** as the primary artifact;
8. compares that matrix between commits/PRs.

That exact workflow—not "known journeys" or "frontend chaos" broadly—is the remaining opportunity.

### Strategic kill condition

If `chaosbringer` adds that workflow cleanly, especially automatic dependency inventory + systematic per-dependency sweep + automatic degraded-UX classification + matrix/delta reporting, this project loses most of its independent reason to exist and should pivot to either:

- a specialized oracle/reporting layer that integrates with `chaosbringer`; or
- a contribution/plugin upstream rather than a competing full tool.

Treat this as a credible near-term competitive risk because `chaosbringer` is actively developed and already contains most of the lower layers this product would need.

---

## 5.5 TestSprite

TestSprite is a broad AI-driven testing platform.

Its current documentation includes:

- Playwright-driven frontend testing;
- user journeys;
- UI error handling;
- generated tests;
- live app exploration;
- reports;
- screenshots/video;
- API/resilience testing capabilities.

### Difference

TestSprite is broad and agentic.

methandle should remain:

- deterministic;
- local-first;
- journey-scoped;
- resilience-specific;
- inspectable;
- usable without an LLM;
- usable without a hosted account.

Do not try to compete with TestSprite on autonomous application understanding.

---

# 6. Competitive Feature Matrix

| Capability | Playwright | critical-api-finder | Chaos Maker | chaosbringer | TestSprite | methandle target |
|---|---:|---:|---:|---:|---:|---:|
| Browser journey execution | ✅ | ✅ | via runner | ✅ | ✅ | ✅ |
| Existing/scripted journey support | ✅ | ✅ | ✅ | ✅ | generated/agentic | **✅** |
| Runtime API observation | ✅ primitive | ✅ | configurable/primitive | ✅ traffic available | ✅ | **✅** |
| Automatic dependency inventory for one known journey | primitive only | ✅ | ❌ primary workflow | not documented as primary coverage workflow | not primary workflow | **✅ core** |
| Automatic one-dependency-at-a-time sweep | manual | ✅ for 500 | manual/config | configurable, not documented as automatic inventory sweep | not primary workflow | **✅ core** |
| Multiple fault classes | manual | ❌ 500 only | ✅ | ✅ | ✅ broad | **✅ applicable subset** |
| HAR/network replay | ✅ | ❌ core workflow | replay features | ✅ | not a local primitive | **✅ core execution model** |
| Built-in error/invariant detection | assertions manual | existing test result | assertion/manual layer | ✅ + authored invariants | ✅ AI-driven | **✅** |
| Automatic degraded-UX semantic classification | ❌ | ❌ | ❌ primary workflow | partial signals/investigation, not documented as matrix oracle | broad AI testing | **✅ core** |
| Explicit uncertainty/confidence model | ❌ | ❌ | ❌ | ❌ documented primary model | product-specific | **✅ core** |
| Dependency × fault coverage matrix | ❌ | ❌ | ❌ | ❌ documented primary artifact | ❌ documented primary artifact | **✅ core** |
| Local-first inspectable evidence | Playwright artifacts | JSON | ✅ reports | ✅ artifacts/reports | more platform-oriented | **✅** |
| Matrix regression delta across commits | manual | ❌ | not core | regression tooling exists, not dependency-matrix delta | broader regression | **✅ core later** |

The target is valuable only if the bold capabilities work together with **very low high-confidence false-positive rates**. If users still need to author endpoint lists and expected error states manually, the tool collapses into a thin wrapper around existing libraries.

---

# 7. Exact Product Wedge

The product is not:

> chaos engineering for frontend.

It is not:

> API fault injection for Playwright.

It is not:

> replay for browser tests.

It is not:

> known/scripted journeys under chaos.

All of those already exist.

The exact wedge is:

> **Automatic failure-state coverage for the runtime dependencies of a trusted frontend journey.**

More precisely:

> **Turn one trusted exported Playwright journey module into a deterministic coverage experiment: discover what it depends on, automatically exercise each meaningful dependency failure, classify the degraded user-visible result with evidence and uncertainty, and show the uncovered states as a matrix.**

The strongest internal analogy remains:

> **Mutation testing for runtime frontend dependencies.**

But the important word is **coverage**.

A developer should not have to pre-author:

- the endpoint list;
- one test per endpoint;
- one fault config per endpoint;
- a separate assertion for every obvious catastrophic failure mode.

The tool should answer:

> **“For this journey, which dependency failure states have I actually handled, which are broken, and which need a human decision?”**

Strong external positioning candidates:

> **Failure-state coverage for Playwright journeys.**

or:

> **See what your users see when each dependency fails.**

---

# 8. Target User

## Primary

- frontend developers;
- full-stack developers;
- teams already using Playwright;
- small teams without resilience-specific QA;
- teams shipping quickly with AI-assisted coding;
- products with important async workflows.

Best first journeys:

- checkout;
- login/session restoration;
- onboarding;
- payment initiation;
- order creation;
- forms with server-side mutations;
- dashboards with many independent widgets;
- account/profile flows.

## Not the first target

- generic infrastructure chaos teams;
- Kubernetes/platform reliability teams;
- mobile-native apps;
- teams without any reproducible browser journey;
- teams looking for autonomous QA of the entire application.

---

# 9. Core User Experience

## v0.1 — explicit Playwright journey module

The user supplies intent through a small exported `journey(page)` module they already trust. A Playwright Test spec can wrap and reuse that function, but the current prototype does not ingest arbitrary Playwright Test registration.

Conceptually:

```bash
npm run check -- tests/checkout.journey.ts --base-url http://127.0.0.1:4173
```

The command:

1. executes the clean journey;
2. records first-party API traffic;
3. builds a normalized dependency set;
4. records a replayable baseline;
5. verifies that replay reproduces the journey;
6. generates applicable fault scenarios;
7. reruns the journey from the same replay baseline;
8. mutates one target dependency at a time;
9. observes the resulting UI;
10. classifies findings;
11. generates a terminal Failure Matrix and local artifacts.

Example:

```text
Failure Matrix
Journey: checkout

Baseline
  ✓ live journey passed
  ✓ replay journey passed
  ✓ 6 first-party dependency patterns discovered

Matrix
  GET  /api/me          500       HANDLED  high
  GET  /api/me          abort     HANDLED  high
  GET  /api/me          delay     BROKEN   high
  GET  /api/cart        500       HANDLED  medium
  GET  /api/cart        empty     BROKEN   high
  POST /api/checkout    500       BROKEN   high
  POST /api/checkout    abort     REVIEW   medium

2 broken states
1 state needs review

Report: .failure-matrix/report/index.html
```

---

# 10. Execution Model: Record → Verify Replay → Mutate

This should be a core product decision.

---

## Phase A — live baseline

Run the original journey against the intended test/staging backend.

Capture:

- first-party XHR/fetch requests;
- method;
- URL;
- normalized URL;
- request body fingerprint where relevant;
- status;
- response headers;
- response body where safe;
- timing;
- page URL;
- console errors;
- page errors;
- screenshot;
- visible-text digest;
- selected DOM/accessibility signals;
- Playwright trace.

Also create a replay fixture, preferably using Playwright HAR primitives initially.

---

## Phase B — replay verification

Before injecting faults, rerun the journey against the recorded traffic.

This is essential.

If:

```text
live baseline = PASS
replay baseline = FAIL
```

the tool should **not** continue pretending the matrix is valid.

Return:

```text
BASELINE_REPLAY_MISMATCH

The recorded baseline could not reproduce the original journey.
Fault sweep skipped.

Possible causes:
- dynamic request payload
- missing WebSocket/SSE behavior
- service worker interception
- non-deterministic backend data
- unrecorded third-party dependency
```

This protects trust.

---

## Phase C — fault sweep

For each applicable dependency/fault pair:

```text
fresh browser context
       ↓
replay baseline responses
       ↓
target dependency matched?
       ├─ yes → inject requested fault
       └─ no  → normal recorded response
       ↓
execute same journey
       ↓
capture resulting state
```

Only one dependency should be intentionally mutated in a standard v0.1 scenario.

This preserves interpretability.

---

# 11. Replay Is a Safety Feature, Not Just a Speed Feature

Replaying baseline responses provides:

- reproducibility;
- lower backend load;
- safer mutation-heavy journey testing;
- consistent data between scenarios;
- easier visual comparison;
- offline-ish reruns after capture;
- easier bug reproduction.

However, replay has limitations.

## v0.1 limitations to acknowledge

Playwright HAR replay matches requests strictly enough that dynamic payloads can fail to match, especially POST payloads.

Service Workers can interfere with interception; Playwright documentation recommends blocking them when network interception/replay is required.

WebSockets and streaming APIs may need special treatment.

Authentication/token rotation may make a baseline stale.

Sensitive response bodies should not be silently persisted without a policy.

Therefore support two execution modes:

```text
replay      default when replay verification succeeds
live        explicit fallback / advanced mode
```

Never silently fall back from replay to live for mutation scenarios involving unsafe methods.

---

# 12. Dependency Discovery

Start with:

- first-party `fetch`;
- first-party XHR;
- JSON/text API traffic.

Ignore by default:

- images;
- fonts;
- styles;
- JS bundles;
- source maps;
- analytics;
- telemetry;
- known error-reporting traffic;
- dev-server endpoints;
- hot reload/WebSocket dev traffic.

Allow explicit include/exclude patterns.

---

# 13. Request Normalization

Normalize dynamic paths:

```text
/api/orders/98127
/api/orders/77422

→ /api/orders/:id
```

Other useful placeholders:

```text
UUID      → :uuid
date      → :date
long hash → :hash
```

Dependency key:

```text
METHOD + normalized path
```

Later:

```text
GraphQL:
operation type + operation name
```

Do not attempt sophisticated schema inference in v0.1.

---

# 14. The Failure Matrix

Rows are discovered runtime dependencies.

Columns are applicable fault modes.

```text
Dependency             500        ABORT      DELAY      EMPTY
----------------------------------------------------------------
GET /api/me            HANDLED    HANDLED    BROKEN     —
GET /api/cart          HANDLED    HANDLED    REVIEW     BROKEN
POST /api/checkout     BROKEN     REVIEW     BROKEN     —
```

Each cell is a real experiment.

Clicking a cell in the HTML report should reveal:

- verdict;
- confidence;
- injected fault;
- why the rule fired;
- screenshot;
- baseline screenshot;
- relevant visible text;
- new page errors;
- new console errors;
- final URL;
- loading signals;
- mutation/success signals;
- request evidence;
- trace link;
- raw observation JSON.

The matrix is the product.

Do not bury it underneath a generic test report.

---

# 15. Verdict Model

Use two independent axes:

## Result

### HEALTHY

The dependency fault did not materially damage the journey.

Example:

```text
recommendations API fails
→ recommendations widget disappears
→ checkout continues normally
```

### HANDLED

The intended journey cannot continue, but the user is put into a stable, understandable degraded state.

Example:

```text
checkout API returns 500
→ no success state
→ clear error
→ retry available
→ user input preserved
```

### BROKEN

There is strong evidence the frontend behaved incorrectly.

Examples:

- uncaught exception;
- false success after failed mutation;
- permanent spinner;
- catastrophic blank content;
- raw implementation error;
- redirect loop.

### REVIEW

The tool has evidence that the state changed materially, but cannot safely say whether the product behavior is correct.

Example:

```text
recommendations API fails
→ recommendation panel disappears
→ no message
→ journey continues
```

That may be ideal graceful degradation.

Do not label it a failure without product knowledge.

---

# 16. Confidence Model

Every automated verdict should include confidence.

```ts
type Confidence = 'high' | 'medium' | 'low';
```

Example:

```json
{
  "verdict": "broken",
  "confidence": "high",
  "reasons": [
    "failed-mutation-success-signal"
  ]
}
```

CI should behave conservatively.

Suggested defaults:

```text
BROKEN + HIGH confidence
→ eligible to fail CI

BROKEN + MEDIUM
→ report, optional policy to fail

REVIEW
→ never fail CI by default

HANDLED / HEALTHY
→ pass
```

This is important for developer trust.

---

# 17. v0.1 Fault Modes

Do not begin with dozens.

## 17.1 HTTP 500

Applies broadly to first-party APIs.

Purpose:

- ordinary server failure handling.

## 17.2 Network abort

Purpose:

- dropped request / disconnected dependency behavior.

## 17.3 Fixed delay

Example:

```text
3000ms or configurable threshold
```

Purpose:

- reveal loading-state and interaction failures.

Important:

A delay is not necessarily a timeout.

The oracle cares about what the UI does while the dependency is slow.

## 17.4 Empty success payload

Apply conservatively.

Initially limit to obvious GET/read responses where a safe transformation can be derived.

Examples:

```json
[]
```

or possibly:

```json
{}
```

Do not mutate arbitrary schemas blindly.

---

# 18. Later Fault Modes

After the basic matrix is useful:

- 401;
- 403;
- 404;
- 429;
- malformed JSON;
- truncated response;
- missing field;
- null field;
- delayed response beyond policy threshold;
- stale response;
- GraphQL `errors`;
- partial GraphQL data;
- streaming interruption.

Do not build these until real usage asks for them.

---

# 19. Fault Applicability

Do not produce meaningless N × M scenarios.

Examples:

```text
GET collection
→ 500, abort, delay, empty

GET authenticated resource
→ 500, abort, delay, 401, 403

POST mutation
→ 500, abort, delay
→ false-success oracle enabled

analytics endpoint
→ ignored
```

Each scenario should have an explanation for why it was generated.

---

# 20. The UX Oracle

This is the hardest and most valuable part of the project.

The oracle should be:

1. deterministic first;
2. conservative;
3. evidence-driven;
4. confidence-aware;
5. extensible with user expectations;
6. optionally AI-assisted later.

The system should prefer:

```text
REVIEW
```

over an unjustified:

```text
BROKEN
```

---

# 21. High-Confidence v0.1 Oracle Rules

Implement very few rules.

---

## 21.1 New uncaught page exception

Capture:

```ts
page.on('pageerror', ...)
```

If the failure run introduces an uncaught exception not present in baseline:

```text
BROKEN
confidence: HIGH
```

---

## 21.2 Failed mutation presents success

For:

```text
POST / PUT / PATCH / DELETE
```

if the tool deliberately forces failure but observes a strong success signal that was absent before the mutation completed:

```text
BROKEN
confidence: HIGH
```

Possible success signals:

- success toast;
- success alert;
- navigation to success/receipt page;
- durable optimistic state with no rollback;
- button state claiming completion.

This rule needs careful implementation but has extremely high product value.

---

## 21.3 Permanent loading state

If after the configured settle deadline:

- loading indicator remains;
- meaningful UI is blocked;
- no error/recovery state appears;

then:

```text
BROKEN
confidence: HIGH or MEDIUM
```

Do not detect spinners only by CSS class names.

Use multiple signals:

- ARIA busy;
- progressbar role;
- common loading text;
- baseline-vs-fault repeated state;
- disabled action with unresolved request.

---

## 21.4 Raw technical error leakage

Examples:

```text
TypeError:
ECONNREFUSED
ECONNRESET
Internal Server Error
{"statusCode":500,"message":"Internal server error"}
stack traces
```

If newly visible to the user:

```text
BROKEN
confidence: HIGH
```

Maintain conservative patterns to avoid matching legitimate developer-oriented apps.

---

## 21.5 Catastrophic content collapse

Compare meaningful root content between baseline and fault state.

Potential signals:

- large drop in visible text;
- major interactive regions disappear;
- root exists but contains almost nothing;
- no explicit degraded/error state.

Initially:

```text
REVIEW or BROKEN
confidence: MEDIUM
```

Only upgrade to high confidence after real-world validation.

---

# 22. Do Not Use an LLM as the v0.1 Oracle

An LLM can eventually help answer:

- Is the user informed what happened?
- Is there a recovery action?
- Does the wording expose technical implementation details?
- Is the missing panel likely optional?
- Does screenshot + DOM evidence suggest false success?

But it should receive structured evidence.

Example:

```json
{
  "fault": "POST /api/checkout -> 500",
  "deterministicFindings": [
    "success-toast-after-failed-mutation"
  ],
  "newPageErrors": [],
  "baselineVisibleText": "...",
  "faultVisibleText": "...",
  "baselineScreenshot": "...",
  "faultScreenshot": "..."
}
```

AI should initially produce:

```text
explanation / review assistance
```

not:

```text
authoritative CI verdict
```

Recent research into automated web-test oracles reinforces why this problem should be treated carefully.

---

# 23. User-Authored Expectations

Automatic heuristics will never understand every product decision.

Support optional policies.

Example:

```ts
export default {
  maxLoadingMs: 5000,

  policies: {
    uncaughtPageError: 'broken',
    rawTechnicalError: 'broken',
    failedMutationSuccess: 'broken'
  }
};
```

Later:

```ts
expectFailure('/api/recommendations', {
  behavior: 'optional',
  journeyCanContinue: true
});
```

or:

```ts
expectFailure('/api/checkout', {
  behavior: 'block-with-recovery'
});
```

The product should remain useful without config.

Explicit expectations should increase confidence, not become mandatory boilerplate.

---

# 24. Baseline Comparison

Every oracle should ask:

> “What changed relative to the clean run?”

This reduces false positives.

Example:

```text
baseline already has one console warning
fault has same warning
→ ignore

baseline has no page error
fault introduces TypeError
→ relevant
```

Capture comparable signals:

```ts
type UIState = {
  url: string;
  visibleTextDigest: string;
  pageErrors: string[];
  consoleErrors: string[];
  loadingSignals: LoadingSignal[];
  successSignals: UISignal[];
  errorSignals: UISignal[];
  interactiveElementCount: number;
  meaningfulRegionDigest?: string;
};
```

---

# 25. State Safety

This is a first-class design concern.

A Playwright journey may mutate server state.

Never assume repeated test execution is safe.

## Default strategy

```text
1 live baseline
N replay-based fault scenarios
```

## If replay cannot reproduce the journey

The tool should require one of:

- explicit live mode;
- user-provided setup/reset hook;
- known disposable environment;
- user-provided network fixture.

Do not secretly spam the backend with destructive reruns.

---

# 26. Replay Fixture Security

Recorded API traffic can contain:

- auth tokens;
- cookies;
- email addresses;
- user identifiers;
- personal information;
- internal URLs;
- secrets accidentally returned by APIs.

Therefore:

- store results under a clearly named local artifact directory;
- add generated artifact path to recommended `.gitignore`;
- redact common secret headers by default;
- do not automatically upload anything;
- do not require an account;
- document that HAR fixtures can contain sensitive data;
- eventually support custom redaction callbacks.

Local-first is a product feature here.

---

# 27. Efficiency

The naïve matrix is:

```text
dependencies × applicable faults × full journey
```

Replay helps, but browser work is still real.

Start with straightforward optimizations.

## 27.1 Deduplicate dependencies

Normalize method + path.

## 27.2 Filter noise

Ignore assets/analytics/dev traffic.

## 27.3 Generate only applicable faults

Do not run 401 against every public endpoint or empty-body mutations against every POST.

## 27.4 Bounded parallel execution

Use independent browser contexts/workers.

```text
baseline / replay verification = serial
fault scenarios               = bounded parallel
report                         = incremental
```

## 27.5 Fail-soft artifact generation

A screenshot/reporting failure should not invalidate all successful scenario observations.

## Do not build yet

- browser checkpointing;
- distributed workers;
- cloud queue;
- scenario cache database;
- remote artifact storage.

---

# 28. Architecture

## Language

**TypeScript / Node.js**

Reasons:

- native Playwright ecosystem;
- easiest adoption for frontend teams;
- npm distribution;
- good DX;
- strong JSON/HTML/report ecosystem;
- no justification for another language in v0.1.

---

# 29. Repository Shape

Do **not** start with a monorepo.

Start:

```text
methandle/
├─ src/
│  ├─ cli.ts
│  ├─ runner.ts
│  ├─ baseline.ts
│  ├─ replay.ts
│  ├─ dependencies.ts
│  ├─ faults.ts
│  ├─ oracle.ts
│  ├─ observations.ts
│  ├─ report.ts
│  └─ types.ts
├─ demo/
│  └─ shop/
├─ tests/
├─ package.json
├─ tsconfig.json
└─ README.md
```

One package.

One build.

One CLI.

Extract packages only after actual pressure appears.

---

# 30. Avoid Overengineering

Do not add:

- NestJS;
- Express server;
- database;
- Redis;
- Docker requirement;
- message queue;
- hosted dashboard;
- auth;
- accounts;
- billing;
- telemetry backend;
- plugin framework;
- dependency injection container;
- generic provider abstraction;
- MCP server;
- agent architecture.

None are needed to prove the idea.

---

# 31. Minimal Internal Model

```ts
type Dependency = {
  id: string;
  method: string;
  url: string;
  pattern: string;
  host: string;
  firstParty: boolean;
};

type FaultKind =
  | 'http-500'
  | 'abort'
  | 'delay'
  | 'empty';

type FaultScenario = {
  id: string;
  dependencyId: string;
  fault: FaultKind;
  reasonGenerated: string;
  config?: Record<string, unknown>;
};

type Observation = {
  finalUrl: string;
  durationMs: number;
  pageErrors: string[];
  consoleErrors: string[];
  visibleTextDigest: string;
  loadingSignals: string[];
  successSignals: string[];
  errorSignals: string[];
  screenshotPath: string;
  tracePath?: string;
};

type Verdict =
  | 'healthy'
  | 'handled'
  | 'broken'
  | 'review';

type Confidence =
  | 'high'
  | 'medium'
  | 'low';

type Finding = {
  scenarioId: string;
  verdict: Verdict;
  confidence: Confidence;
  rules: string[];
  evidence: string[];
};
```

Do not design a universal schema before the first real findings exist.

---

# 32. HTML Report

Static local files.

No account.

No upload.

No database.

Structure:

## Header

```text
checkout
6 dependencies
19 scenarios
2 broken
3 review
```

## Matrix

```text
                    500       ABORT      DELAY      EMPTY
/api/me             handled   handled    broken     —
/api/cart           handled   handled    review     broken
/api/checkout       broken    review     broken     —
```

## Cell detail

Example:

```text
POST /api/checkout × 500

BROKEN · HIGH CONFIDENCE

Injected
POST /api/checkout → HTTP 500

Detected
✕ success signal appeared after failed mutation
✕ cart cleared after failure
✓ no uncaught exception

Baseline              Failure
[screenshot]           [screenshot]

Timeline
12.20 click "Pay"
12.34 POST /api/checkout
12.34 injected 500
12.46 success toast appeared
12.60 cart became empty

Evidence
- visible success text: "Order placed"
- injected request never succeeded

Trace
Open Playwright trace
```

The report should make findings understandable without opening source code first.

---

# 33. Playwright Trace Integration

Do not recreate every debugging tool.

Playwright traces already expose rich execution evidence.

Use the matrix as the **index into the resilience experiment**, then link to the Playwright trace for deep debugging.

methandle should own:

- experiment meaning;
- verdict;
- confidence;
- baseline comparison;
- evidence summary.

Playwright should keep owning:

- detailed browser trace inspection.

---

# 34. CI / Pull Request Mode

CI comes after local value is proven.

The useful concept is not a generic score.

It is a delta.

Example:

```text
Failure-state coverage

main
2 broken
4 review

PR
3 broken
3 review

New BROKEN
POST /api/checkout × 500
  false success after failed mutation

Resolved
GET /api/cart × delay
  permanent loading state fixed
```

Suggested machine result:

```json
{
  "newHighConfidenceBroken": 1,
  "resolvedBroken": 1,
  "newReview": 0
}
```

Default CI behavior:

```text
new HIGH-confidence BROKEN
→ exit 1

REVIEW
→ annotate/report only
```

---

# 35. Product Validation Before Product Expansion

The first milestone should not be:

> ship npm package.

It should be:

> prove the oracle can find seeded and real bugs.

---

# 36. Validation Demo App

Build a tiny local shop with deliberately planted resilience bugs.

Example cases:

## Case A — infinite spinner

```text
GET /api/cart → delayed/fails
UI → loading forever
```

Expected:

```text
BROKEN · HIGH/MEDIUM
```

## Case B — raw JSON error

```text
GET /api/profile → 500
UI → {"statusCode":500,"message":"Internal server error"}
```

Expected:

```text
BROKEN · HIGH
```

## Case C — optional recommendations

```text
GET /api/recommendations → 500
UI → widget disappears
checkout still works
```

Expected:

```text
HEALTHY or REVIEW
```

The tool must **not** confidently call this broken.

## Case D — false checkout success

```text
POST /api/checkout → 500
UI → "Order placed successfully"
```

Expected:

```text
BROKEN · HIGH
```

## Case E — frontend crash

```text
GET /api/address → abort
UI → uncaught exception
```

Expected:

```text
BROKEN · HIGH
```

---

# 37. Prototype Kill Bar

Before investing in packaging or branding, the prototype should meet a deliberately strict bar.

Suggested experiment:

```text
5 planted degraded-state cases
```

Continue only if:

```text
≥ 4 correctly identified/classified
≤ 1 high-confidence false positive
all high-confidence findings have understandable evidence
replay reproduces the baseline reliably
full run feels useful enough to run a second time
```

These are project validation criteria, not industry benchmarks.

If the oracle cannot meet this on a controlled demo, do not add AI, a cloud service, or more faults to hide the problem.

---

# 38. Real-World Validation

After the controlled demo:

1. select 3 open-source React/Next applications;
2. prefer applications with existing Playwright tests;
3. run one important journey from each;
4. do not modify frontend behavior;
5. run the matrix;
6. manually verify every high-confidence finding.

The strongest proof is:

```text
tool finds degraded-state bug
       ↓
manual reproduction confirms it
       ↓
upstream maintainer accepts issue / fix
```

A single legitimate bug found in an unrelated project is more meaningful than another month of architecture work.

---

# 39. First Build Sequence

> **Historical and superseded by `NEXT.md`.** This sequence was written before implementation and its
> milestone numbering no longer matches the executed milestones. As built: M1 = dependency
> discovery, M2 = record/replay, M3 = one HTTP 500 fault, M4 = first oracle rule, M5 =
> five-dependency HTTP 500 sweep, M6 = second oracle rule, M7 = minimal matrix (current).
> `NEXT.md` is the milestone source of truth and `ROADMAP.md` defines the forward phases.
> Items listed below such as abort/delay/empty faults and the additional oracle rules are
> historical scope notes, not current implementation instructions.

## Milestone 0 — demo app

Create the deliberately broken shop.

No tool architecture yet.

---

## Milestone 1 — baseline discovery

Input:

```bash
npm run check -- demo/tests/checkout.journey.ts --base-url http://127.0.0.1:4173
```

Implement:

- run Playwright journey;
- capture first-party requests;
- normalize request patterns;
- save observation JSON.

Success:

```text
correct dependency list
```

---

## Milestone 2 — record and replay

Implement:

- record API HAR/fixtures;
- rerun journey against replay;
- compare baseline outcome;
- fail safely on replay mismatch.

Success:

```text
live journey ≈ replay journey
```

This milestone is mandatory before broad mutation sweeps.

---

## Milestone 3 — one dependency, one fault

Pick:

```text
POST /api/checkout → 500
```

Capture:

- screenshot;
- page errors;
- console errors;
- final URL;
- visible text.

No matrix yet.

Success:

```text
the result is obviously useful when inspected manually
```

---

## Milestone 4 — dependency sweep

For every normalized first-party dependency:

```text
500
```

Now the project roughly overlaps `critical-api-finder`.

This is intentionally only the foundation.

---

## Milestone 5 — multiple applicable faults

Add:

- abort;
- delay;
- conservative empty payload.

Generate the first matrix.

---

## Milestone 6 — three high-confidence oracle rules

Implement only:

1. new uncaught exception;
2. failed mutation + success signal;
3. permanent loading.

Do not add AI.

---

## Milestone 7 — verdict + confidence

Add:

```text
HEALTHY
HANDLED
BROKEN
REVIEW
```

plus confidence.

---

## Milestone 8 — HTML matrix

Make the output satisfying enough to inspect and share.

---

## Milestone 9 — seeded-bug evaluation

Run the five-case validation.

If it fails badly:

**stop or pivot.**

---

## Milestone 10 — external repositories

Find real bugs.

Only after this milestone should the project be treated as validated.

---

# 40. Historical MVP Scope

> This section is a preserved research record. The current supported boundary is
> defined by `NEXT.md`, `PRODUCT.md`, and the public README.

## v0.1

Support:

- one explicit exported `journey(page)` module;
- Chromium only;
- first-party XHR/fetch;
- request normalization;
- live baseline;
- HAR/fixture recording;
- replay verification;
- deterministic replay;
- 500;
- abort;
- fixed delay;
- conservative empty payload;
- fresh browser context per scenario;
- page errors;
- console errors;
- loading signals;
- simple success/error signals;
- screenshots;
- trace links;
- JSON result;
- static HTML matrix;
- `HEALTHY / HANDLED / BROKEN / REVIEW`;
- confidence.

Explicitly do not support:

- autonomous navigation;
- AI test generation;
- WebSocket fault matrix;
- SSE fault matrix;
- mobile-native;
- Firefox/WebKit parity;
- OpenAPI schema mutation;
- arbitrary JSON fuzzing;
- simultaneous multi-dependency failures;
- hosted service;
- user accounts;
- billing;
- MCP;
- cloud workers;
- generic chaos DSL.

---

# 41. v0.2 — Only If v0.1 Finds Real Bugs

Potential additions:

- 401/403;
- 429;
- malformed JSON;
- GraphQL operation identification;
- explicit failure expectations;
- better DOM region comparison;
- visual evidence diff;
- CI artifact mode;
- baseline finding diff;
- GitHub Action example.

---

# 42. v1 — Only If Teams Actually Use It

Potential additions:

- PR annotations;
- historical matrix delta;
- user-authored resilience policies;
- selective scenario caching;
- optional AI explanation/review;
- more browsers;
- richer response mutation;
- optional integration with existing chaos engines.

Do not pre-commit to these.

---

# 43. Relationship to Existing Fault Engines

The project should own:

```text
what to test
+
which dependency/fault combinations matter
+
how to replay safely
+
what the degraded UI means
+
how confidently we know
+
how to present the matrix
```

It does not need to own every way of physically creating a fault.

Potential future architecture:

```text
Failure-state coverage planner/oracle
          ↓
Execution adapter
          ├─ native Playwright routes
          ├─ @mizchi/playwright-faults
          ├─ Chaos Maker
          └─ another engine only if justified
```

But v0.1 should simply use native Playwright routes/HAR primitives.

Do not create an adapter abstraction before a second engine is genuinely needed. The value is in **automatic experiment planning + oracle + matrix**, not in abstracting fault providers.

---

# 44. Naming

The previous working CLI name `wreck` should be dropped before publication.

Reasons:

- `wreck` already exists on npm;
- `@hapi/wreck` is an active hapi ecosystem package;
- CLI/package discoverability would be confusing.

Use **methandle** as the working product name while retaining Failure Matrix as the matrix artifact/technical concept.

The pre-alpha private/publication gate is superseded by D-039; the current package
status is the bounded public alpha described by `NEXT.md`.

Naming is not a milestone.

---

# 45. Moat / Defensibility

The low-level mechanisms have almost no moat.

Any competitor can implement:

```text
route → 500
```

The defensibility, if any, comes from:

## 45.1 Oracle precision

Developers trust the findings.

## 45.2 Low false-positive rate

The tool is conservative enough to remain enabled.

## 45.3 Good evidence

Every finding explains itself.

## 45.4 Safe deterministic replay

Failure experiments are reproducible and do not create backend chaos.

## 45.5 Applicability planning

The tool chooses sensible faults rather than brute-force nonsense.

## 45.6 Failure-state delta

PRs answer:

> “What degraded states did this change introduce?”

## 45.7 Dataset/knowledge later

If the tool eventually learns from confirmed findings across many real frontends, that could become more defensible.

Do not assume this moat exists yet.

---

# 46. Biggest Risks

## Risk 1 — adjacent tools converge on the exact coverage workflow

This is now the largest strategic risk.

The two most obvious convergence paths are:

- `critical-api-finder` adds multiple fault classes, replay safety, degraded-UX analysis, and a matrix report;
- `chaosbringer` adds automatic runtime dependency inventory plus deterministic one-dependency-at-a-time sweeping and turns its existing signals/invariants into an automatic coverage oracle.

Both start from substantial pieces of the proposed workflow already.

Mitigation:

- validate the **automatic matrix/oracle** before building generic infrastructure;
- keep the scope intentionally narrower than `chaosbringer`;
- reuse Playwright primitives rather than racing competitors on fault engines;
- be willing to become an oracle/reporting layer or upstream integration if another tool owns execution better.

---

## Risk 2 — oracle false positives

If developers see incorrect red failures, they will stop running the tool.

Mitigation:

- confidence;
- REVIEW state;
- baseline comparison;
- few high-precision rules;
- user expectations later.

---

## Risk 3 — replay mismatch

Real apps contain dynamic traffic that may not replay cleanly.

Mitigation:

- explicit replay-verification phase;
- clear diagnostics;
- opt-in live/setup mode later;
- start with fetch/XHR JSON apps.

---

## Risk 4 — execution cost

Large journeys may create too many scenarios.

Mitigation:

- applicable faults only;
- endpoint normalization;
- filtering;
- bounded parallelism;
- later risk-based selection.

---

## Risk 5 — this is a feature, not a standalone product

A larger testing tool could add the workflow.

Mitigation:

Treat the project as OSS developer tooling first.

Do not build a company around it before adoption exists.

---

# 47. Hard Kill Conditions

Stop or pivot if any of these happen.

1. `chaosbringer`, `critical-api-finder`, TestSprite, Playwright, or another maintained tool implements the same **automatic runtime dependency inventory → applicable fault sweep → degraded-UX oracle → dependency × fault matrix** workflow well.

2. The controlled five-bug demo cannot reach useful precision without large amounts of hand-authored configuration.

3. High-confidence false positives remain common.

4. Replay is unreliable for ordinary React/Next applications.

5. Real open-source applications produce no useful findings after several representative trials.

6. Developers consistently prefer writing explicit resilience tests over inspecting generated matrix findings.

7. Useful classification requires an expensive LLM call for every state.

8. A normal journey requires so many browser runs that local/PR use is impractical.

---

# 48. Success Criteria

The project becomes worth continuing when all of these are true:

```text
[ ] controlled demo passes the kill bar
[ ] baseline replay is trustworthy
[ ] at least one real external bug is found
[ ] report explains that bug clearly
[ ] another developer can run the tool without understanding internals
[ ] at least one person wants to run it again on another journey
```

Stars, branding, landing pages, and npm download counts come later.

---

# 49. Why This Is Still Interesting to Build

Even after discovering closer competition, the project remains technically strong because it combines:

- Playwright internals;
- network interception;
- traffic recording/replay;
- runtime dependency discovery;
- request normalization;
- mutation testing concepts;
- deterministic orchestration;
- UI-state observation;
- test-oracle design;
- false-positive reduction;
- developer-experience design;
- report visualization;
- CI regression analysis.

The project can produce value before needing infrastructure.

That is an excellent shape for a solo developer project.

---

# 50. Final Recommendation

**Build the validation prototype. Do not yet commit to building a standalone product/company.**

The evidence is now clearer than in either earlier review.

The category is real and active:

- Playwright provides almost all browser-level primitives needed;
- `critical-api-finder` already proves runtime journey dependency discovery + one-endpoint-at-a-time failure experiments;
- Chaos Maker is real and provides a broad multi-framework fault engine;
- `chaosbringer` already provides deep chaos execution, coverage-guided exploration, replay, scripted journeys, invariants, server/browser correlation, investigation, and CI/load tooling;
- TestSprite occupies broad AI-driven testing;
- CAST shows that replay + application fault mutation + automated resilience oracles is a validated pattern at the cloud-service layer;
- Uber's mobile-chaos work shows that client-visible resilience failures are operationally real and worth testing systematically.

Therefore the project **cannot** justify itself by saying:

> “Nobody has built frontend chaos tooling like this.”

That is false.

It only justifies itself at this remaining intersection:

> **Trusted frontend journey + automatic runtime dependency inventory + verified deterministic replay + automatic applicable per-dependency fault sweep + confidence-aware degraded-UX classification + dependency × fault coverage matrix + regression delta.**

That intersection is narrower than the original idea, but it is still specific enough to test and useful enough to be interesting.

## The correct next move

Do not start with packaging, branding, a monorepo, a hosted service, generic chaos adapters, or AI agents.

Prove this sequence:

```text
seed a small app with known resilience bugs
      ↓
run one trusted Playwright journey
      ↓
automatically inventory its runtime dependencies
      ↓
verify deterministic replay
      ↓
automatically sweep one dependency × fault at a time
      ↓
classify only high-confidence degraded-state failures
      ↓
render the dependency × fault matrix
      ↓
measure false positives
      ↓
run against unrelated real applications
```

The decisive question is **not** whether the interception engine works. Existing tools already answer that.

The decisive question is:

> **Can the tool discover useful degraded-UX bugs with little or no endpoint-specific configuration, while staying conservative enough that developers trust its red findings?**

If yes, continue aggressively.

If no, stop or pivot toward a narrower authored-invariant/reporting integration instead of covering the weakness with more fault types or an LLM.

## Current assessment after reconciliation

- **Build as an OSS validation spike:** yes.
- **Build generic chaos infrastructure:** no.
- **Assume a strong moat:** no.
- **Assume a standalone commercial company:** no.
- **Most important technical asset:** the oracle + confidence model + evidence model.
- **Most important product asset:** the dependency × fault coverage matrix and its PR delta.
- **Strongest competitive threat:** `chaosbringer` converging upward or `critical-api-finder` converging outward.
- **Best escape hatch if that happens:** become a specialized failure-state oracle/coverage layer that integrates with the winning execution engine.

---

# 51. Research Sources

Research checked/updated on **2026-08-16**.

## Primary tooling sources

- Playwright — Network  
  https://playwright.dev/docs/network

- Playwright — Mock APIs / HAR recording and replay  
  https://playwright.dev/docs/mock

- Playwright — Route API / route fallback  
  https://playwright.dev/docs/api/class-route

- Playwright — BrowserContext `routeFromHAR`  
  https://playwright.dev/docs/api/class-browsercontext

- `critical-api-finder` repository  
  https://github.com/kterashi02/critical-api-finder

- Chaos Maker repository  
  https://github.com/chaos-maker-dev/chaos-maker

- `@chaos-maker/playwright` on npm  
  https://www.npmjs.com/package/@chaos-maker/playwright

- `chaosbringer` repository  
  https://github.com/mizchi/chaosbringer

- `chaosbringer` releases (coverage-guided crawling, replay fidelity, server-fault correlation, recipe/load features)  
  https://github.com/mizchi/chaosbringer/releases

- TestSprite documentation — UI testing overview  
  https://docs.testsprite.com/web-portal/core/ui/ui-testing

- TestSprite documentation — test types/lifecycle  
  https://docs.testsprite.com/mcp/concepts/test-type-lifecycle

## Research / validation sources

- Teoh et al. — *WebTestPilot: Agentic End-to-End Web Testing against Natural Language Specification by Inferring Oracles with Symbolized GUI Elements*  
  https://arxiv.org/abs/2602.11724

- Marcano et al. — *Scaling Mobile Chaos Testing with AI-Driven Test Execution*  
  https://arxiv.org/abs/2602.06223

- Owotogbe et al. — *Chaos Engineering in the Wild: Findings from GitHub*  
  https://arxiv.org/abs/2505.13654

- Chen et al. — *CAST: Automated Resilience Testing for Production Cloud Service Systems*  
  https://arxiv.org/abs/2602.00972

## Naming check

- npm `wreck`  
  https://www.npmjs.com/package/wreck

- npm `@hapi/wreck`  
  https://www.npmjs.com/package/@hapi/wreck
