# methandle v0.1 Architecture

## 1. Architectural principle

Build the smallest architecture that can validate the product thesis.

The product has not earned a platform architecture.

## 2. Stack

- TypeScript;
- Node.js;
- Playwright;
- one npm package named `methandle`;
- one CLI;
- Chromium initially;
- local files for artifacts/results;
- terminal Failure Matrix and local JSON artifacts (static HTML is deferred).

Use the current active Node LTS selected at repository initialization and pin it in the repo/CI. Avoid coupling the product thesis to a specific Node version.

## 3. Initial repository shape

Start smaller than the final possible module layout:

```text
src/
  cli.ts
  check.ts
  runner.ts
  baseline.ts
  dependencies.ts
  types.ts

demo/
  shop/
  api/
  tests/

tests/
```

Add these only when the corresponding milestone begins:

```text
src/
  replay.ts
  faults.ts
  observations.ts
  oracle.ts
  report.ts
```

Do not create separate packages for these concepts in v0.1.

## 4. Execution pipeline

Final v0.1 target:

```text
1. load trusted Playwright journey
2. run live clean baseline
3. observe first-party dependencies + UI state
4. normalize/filter/deduplicate dependencies
5. record replay fixture
6. rerun clean journey against replay
7. stop if replay is not equivalent enough
8. plan applicable dependency × fault scenarios
9. run scenarios in fresh contexts with bounded concurrency
10. replay normal dependencies; mutate only target dependency
11. capture observation evidence
12. compare against clean baseline
13. run deterministic oracle rules
14. assign result + confidence
15. serialize JSON
16. render the local terminal Failure Matrix (static HTML later)
```

The productized `check` command is a thin orchestration over the proven engine:

```text
one recordBaseline (live)
        ↓
write the in-memory BaselineResult to the baseline JSON path
        ↓
runFaultSweep with that same BaselineResult
        ↓
runFaultSweep performs the one strict clean replay gate
        ↓
write the complete SweepResult to the check JSON path
```

`check` does not call standalone `verifyReplay`, reread the baseline JSON, or fall back to live traffic. A replay mismatch produces replay-mismatch scenario results and skips fault execution.

## 5. Replay model

Replay is a safety and reproducibility feature, not just a performance optimization.

Default:

```text
LIVE BASELINE ONCE
journey → real test/staging backend
            ↓
      record traffic

FAULT SCENARIOS
journey → route layer
            ├─ target dependency → fault
            └─ everything else   → recorded baseline response
```

Before faults:

```text
live clean journey = pass
replayed clean journey = must also pass sufficiently
```

If replay verification fails, produce a replay-mismatch result and do not pretend downstream classifications are valid.

### Replay limitations to handle explicitly

- dynamic POST payload matching;
- rotating authentication/tokens;
- service workers;
- WebSocket/SSE/streaming behavior;
- third-party traffic;
- nondeterministic backend data.

Do not solve all of these in v0.1. Detect unsupported/mismatched cases and explain them.

## 6. Dependency model

Start with first-party fetch/XHR JSON/text traffic.

```ts
type Dependency = {
  id: string;
  method: string;
  url: string;
  pattern: string;
  host: string;
  firstParty: boolean;
};
```

Identity initially:

```text
METHOD + normalized path
```

Normalize only obvious patterns first: numeric IDs, UUIDs, dates, long hashes.

GraphQL operation awareness can come later.

## 7. Fault planning

```ts
type FaultScenario = {
  method: string;
  pattern: string;
  dependency: string;
  fault: 'http-500' | 'abort';
};
```

Every generated scenario must be able to answer:

> Why does this fault apply to this dependency?

Do not create meaningless Cartesian products.

Milestone 8 uses two intentionally small planners: `createHttp500Scenarios(dependencies)` and `createAbortScenarios(dependencies)`. Each creates one scenario per discovered first-party dependency. This is the first real dependency x fault matrix, but it still does not introduce a registry, provider, plugin, or general fault-planning engine.

## 8. Observation model

Capture evidence, not interpretations, at the runner level.

```ts
type Observation = {
  finalUrl: string;
  durationMs: number;
  pageErrors: string[];
  consoleErrors: string[];
  visibleTextDigest: string;
  loadingState: LoadingState;
  successSignals: string[];
  errorSignals: string[];
  screenshotPath: string;
  tracePath?: string;
};

type LoadingSignal = {
  source: 'aria-busy' | 'progressbar' | 'status';
  text: string;
};

type LoadingState = {
  initial: LoadingSignal[];
  persistent: LoadingSignal[];
  observationWindowMs: number;
};
```

Keep raw observation separate from oracle verdicts.

The implemented model is `FaultObservation` plus `JourneyFingerprint` in `src/types.ts`, capturing final URL, dependency keys, page/console errors, meaningful visible text, minimal semantic loading evidence, injection and network evidence, a screenshot path when capture succeeds, and concise artifact diagnostics when it does not. HTTP 500 injection evidence carries status `500`; abort injection evidence carries status `null` plus the captured Playwright request failure (currently `net::ERR_FAILED` in Chromium). At the existing post-journey fingerprint seam, visible `[aria-busy="true"]`, ARIA/native progressbars, and narrow loading phrases in visible `role="status"` elements are sampled, then sampled once more after a private bounded `1000 ms` window only when an initial signal exists. `persistent` is the stable source/text intersection; closed, navigating, or sampling-error pages fail soft to an empty persistent set. This timing evidence is serialized but deliberately excluded from strict replay equivalence. During live recording, same-origin response bodies are also captured on a best-effort basis and used to fill missing HAR entries with an exact method-plus-URL match; unavailable streaming bodies remain unsupported. The flat `Observation` sketch above is the target shape for the later report boundary; trace capture is not implemented yet.

## 9. Oracle boundary

```ts
type Verdict = 'healthy' | 'handled' | 'broken' | 'review';
type Confidence = 'high' | 'medium' | 'low';

type Finding = {
  verdict: Verdict;
  confidence: Confidence;
  rule: string;
  summary: string;
  evidence: string[];
};
```

The oracle consumes the clean baseline and fault observation and returns optional findings. Milestone 4 implements `BROKEN` with `high` confidence for a failed mutation followed by a strong success signal. Milestone 6 adds one independently testable raw-technical-error rule: it extracts conservative signals from newly visible fault-state text, then classifies strong signals as `BROKEN` / `high` and standalone `Internal Server Error` as `BROKEN` / `medium`. Those two rules remain gated to verified HTTP failure evidence. Milestone 9 adds one pure `new-uncaught-page-exception` rule for any verified observation with a fault fingerprint. It reports one `BROKEN` / `high` finding when fault-state `pageErrors` contain distinct text absent from the clean baseline, preserving first-seen fault order in evidence. Milestone 17 adds one pure `persistent-loading-after-failure` rule beside those three rules: it uses the existing verified HTTP-failure gate, exact-one injection, and fault fingerprint, then diffs persistent loading signals against the baseline. New `aria-busy` or progressbar signals are `BROKEN` / `high`; status-only signals are `BROKEN` / `medium`. It reads no journey error, endpoint identity, console/network noise, or generic timeout text.

Rules should be independently testable functions where practical.

The raw technical-error rule reads `meaningfulVisibleText` only. The page-exception rule reads `pageErrors` only. The persistent-loading rule reads only the structured loading state, injection status, and verified observation gate. Console errors, request failures, journey assertion failures, arbitrary visible text, and timeout wording cannot trigger it.

Do not make the oracle responsible for browser execution, route mutation, or report rendering.

For the first sweep, each scenario retains its raw `FaultObservation` and an array of findings. An empty array means no implemented rule fired; it is not a `HEALTHY` verdict.

## 10. Report boundary

The current report boundary is a terminal projection over serialized results; static HTML is deferred.

Milestone 7 adds only a terminal matrix projection over the existing `SweepResult`. Milestone 8 generalizes that projection into discovered dependency rows with `HTTP 500` and `ABORT` columns while preserving complete observations and findings in JSON. The productized check uses this terminal matrix; a static HTML report remains deferred.

It should own:

- matrix navigation;
- verdict/confidence presentation;
- concise evidence summary;
- baseline/fault screenshots;
- trace links.

It should **not** recreate Playwright Trace Viewer.

## 11. Concurrency

- baseline and replay verification: serial;
- fault scenarios: bounded parallel contexts only after correctness is proven;
- report generation: incremental/simple.

Do not optimize before measuring.

## 12. Security

Recorded traffic may include secrets or personal information.

Default rules:

- local artifacts only;
- generated artifact directory in `.gitignore`;
- redact `authorization`, `cookie`, `set-cookie`, `proxy-authorization`, and `x-api-key` headers;
- redact a partial HAR before propagating a failed live baseline, or remove/quarantine it if redaction fails;
- never auto-upload results;
- document HAR/fixture sensitivity;
- print an artifact safety notice for recording and check usage;
- add custom redaction callbacks only when needed.

## 13. Supported productized boundary

The current v0.1 workflow supports Chromium, an exported `async journey(page)` module, same-origin/first-party fetch/XHR JSON/text dependencies, deterministic strict-HAR-replayable journeys, one live baseline, HTTP 500 and abort faults, the current four deterministic oracle rules, terminal matrix output, complete local JSON, and scenario screenshots.

It does not support arbitrary Playwright specs, unverified replay journeys, dynamic RSC response reconstruction, WebSocket/SSE/service-worker traffic, multiple browsers, AI verdicts, or live fallback. HAR and result files may contain credentials, tokens, personal data, and response bodies; default artifacts are local under `.methandle/` and must not be committed or uploaded. Body redaction is not implemented in this milestone.

## 14. What not to add

No:

- NestJS/Express product backend;
- database;
- Redis;
- queues;
- Docker requirement;
- remote artifact service;
- DI container;
- speculative engine adapters;
- package monorepo;
- cloud control plane.

A future second real execution engine may justify an adapter. Until then, native Playwright is the engine.
