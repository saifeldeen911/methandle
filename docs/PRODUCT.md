# Product Source of Truth

## 1. One-line definition

**methandle turns a trusted Playwright journey into systematic failure-state coverage for the runtime dependencies behind that journey.**

## 2. Problem

Happy-path E2E tests answer:

> Does this journey work when its dependencies behave normally?

They usually do not answer:

> What does the user experience when one dependency fails, hangs, aborts, returns an empty result, or otherwise degrades?

Developers can author those resilience tests manually, but doing so requires them to already know:

- every dependency the journey uses;
- which fault classes matter for each dependency;
- how to inject those faults safely;
- what degraded state should appear;
- how to maintain all of that as the application changes.

The product should reduce that enumeration burden.

## 3. Exact wedge

The project exists only if it makes this workflow first-class:

```text
trusted journey
→ automatic runtime dependency inventory
→ deterministic replay verification
→ automatic applicable per-dependency fault sweep
→ evidence-based degraded-UX classification
→ explicit uncertainty/confidence
→ dependency × fault matrix
→ later: regression delta
```

This is the remaining differentiation after accounting for Playwright, `critical-api-finder`, Chaos Maker, `chaosbringer`, TestSprite, and related resilience-testing work.

## 4. Mental model

Internally, think of the product as:

> **Mutation testing for runtime frontend dependencies.**

Traditional mutation testing mutates code and asks whether tests catch the mutation.

This tool mutates dependency behavior and asks whether the frontend degrades acceptably.

## 5. Target user

Primary:

- frontend developers;
- full-stack developers;
- teams already using Playwright;
- small teams without resilience-specific QA;
- AI-assisted teams shipping UI code quickly;
- products with important asynchronous flows.

Best initial journeys:

- checkout;
- login/session restoration;
- onboarding;
- payment/order initiation;
- server-backed forms;
- dashboards with independent widgets;
- account/profile flows.

Not the first target:

- infrastructure/SRE chaos teams;
- native mobile apps;
- teams with no reproducible browser journey;
- users looking for autonomous full-app QA.

## 6. Core user experience

Conceptually:

```bash
npm run check -- tests/checkout.journey.ts --base-url http://127.0.0.1:4173
```

The current productized workflow accepts an explicit module exporting `async journey(page)`. A Playwright Test spec may wrap and reuse that function, but arbitrary `test.describe()` specs are not currently accepted as CLI input.

The command:

1. run the clean journey;
2. discover first-party dependencies;
3. record a replayable baseline;
4. verify clean replay;
5. generate only applicable dependency/fault scenarios;
6. rerun from the same replay baseline;
7. mutate one dependency at a time;
8. observe the degraded UI;
9. classify findings with confidence;
10. produce a terminal summary and local matrix report.

## 7. Matrix is the product

Rows: runtime dependencies.  
Columns: applicable fault modes.

```text
Dependency             500        ABORT      DELAY      EMPTY
----------------------------------------------------------------
GET /api/me            HANDLED    HANDLED    BROKEN     —
GET /api/cart          HANDLED    HANDLED    REVIEW     BROKEN
POST /api/checkout     BROKEN     REVIEW     BROKEN     —
```

Each cell is an actual experiment, not a guessed checklist item.

## 8. Verdict model

Use two independent axes.

### Result

**HEALTHY**  
The dependency fails but the journey remains materially usable.

**HANDLED**  
The journey cannot continue normally, but the user reaches a stable, understandable failure state with appropriate recovery or explanation.

**BROKEN**  
There is strong evidence the frontend behaved incorrectly: crash, false success, permanent blocking spinner, raw technical error, redirect loop, catastrophic collapse, etc.

**REVIEW**  
The UI materially changed, but product intent is required to judge whether the behavior is correct.

### Confidence

- high;
- medium;
- low.

Default CI policy later:

- new `BROKEN + high` may fail CI;
- `REVIEW` should not fail CI by default;
- medium/low confidence should be conservative.

## 9. Current productized faults

Currently implemented:

- HTTP 500;
- network abort;

Fixed delay and conservative empty success payloads remain product vision, not this milestone.

Do not blindly create the full Cartesian product.

## 10. v0.1 oracle

High-value deterministic rules first:

- new uncaught page exception;
- failed mutation followed by strong success signal;
- persistent semantic loading after an injected HTTP failure;
- raw technical error visibly leaked to the user, if detection is precise enough.

These are the four rules currently implemented. The permanent-loading rule is intentionally narrow: it compares persistent semantic `aria-busy`, progressbar, and loading-status signals against the clean baseline after one bounded internal observation window. It does not inspect arbitrary visible text, endpoint identity, console/network noise, journey errors, or timeout wording.

The controlled demo's `GET /api/cart × HTTP 500` produces `BROKEN / HIGH` when an `aria-busy` signal persists. Status-only signals remain `BROKEN / MEDIUM` to preserve conservative uncertainty, and timing-sensitive loading evidence is not part of strict replay equivalence.

Semantic ambiguity should become `REVIEW`, not fake certainty.

## 11. Non-goals

Not v0.1 and not part of the product thesis:

- autonomous navigation;
- AI-generated tests;
- generalized chaos DSL;
- server-side chaos system;
- WebSocket/SSE chaos matrix;
- full OpenAPI fuzzing;
- multi-dependency combinatorial chaos;
- cloud dashboard;
- accounts/billing;
- mobile-native;
- multi-browser parity;
- MCP;
- generic plugin system.

This productization milestone additionally does not implement 401/403, fixed delay faults, empty payloads, redirect-loop detection, new verdict semantics, an HTML report, a config system, application server lifecycle management, product CI integration, AI, generalized/new replay engines, or plugin/provider architecture. Fault and oracle expansion is frozen while formal external validation continues.

## 12. Supported v0.1 boundary

The current local workflow is intentionally narrow:

- Chromium only;
- an exported `async journey(page)` function, not an arbitrary Playwright spec;
- same-origin/first-party fetch/XHR JSON/text dependencies;
- a deterministic strict-HAR-replayable journey;
- one live baseline followed by strict replay-gated HTTP 500 and abort scenarios;
- the current four deterministic rules;
- a terminal Failure Matrix plus complete local JSON and screenshot artifacts.

It does not support unverified replay journeys, dynamic RSC response reconstruction, WebSocket/SSE/service-worker traffic, multiple browsers, AI verdicts, or live fallback. Normalized targets with multiple concrete URLs or repeated requests are not guessed. HAR and result artifacts may contain credentials, tokens, personal data, and response bodies; default artifacts stay local under `.methandle/` and must not be committed or uploaded. Sensitive headers are redacted, but body redaction is not implemented in this milestone. Screenshot capture is best-effort and does not invalidate otherwise valid observation evidence.

## 13. Product quality bar

The tool should feel useful because it tells the developer:

> "This exact dependency failure produced this exact user-visible problem, here is the evidence, and here is how confident I am."

If it instead produces a large noisy list of speculative warnings, the product has failed.
