# NEXT — Current Development Objective

**Phase:** OSS alpha — final public-release hygiene (local only)
**Do not work ahead of this file.**

## Milestone 1 result

- [x] clean demo checkout Playwright journey passes;
- [x] the expected first-party API dependencies are discovered;
- [x] static, dev-server, analytics, and third-party traffic are filtered;
- [x] repeated/dynamic forms deduplicate by method and normalized path;
- [x] terminal and JSON output are understandable without reading implementation code;
- [x] tests cover filtering, normalization, deduplication, and serialization;
- [x] implementation remains one package without speculative architecture.

## Milestone 2 result

- [x] clean live checkout still passes;
- [x] all five first-party requests are captured in an embedded HAR;
- [x] request bodies, response statuses, headers, and response bodies are preserved in the HAR;
- [x] the same journey passes entirely from strict HAR replay;
- [x] replay causes zero application API calls to the local backend;
- [x] live and replay fingerprints have identical dependency inventories and visible state;
- [x] replay mismatches produce `BASELINE_REPLAY_MISMATCH` diagnostics;
- [x] missing or altered fixtures never silently hit the backend;
- [x] typecheck, unit tests, integration tests, and demo E2E pass.

## Milestone 3 result

- [x] clean replay verification gates mutation;
- [x] only `POST /api/checkout` is fulfilled with synthetic HTTP 500;
- [x] the other four API dependencies remain on strict HAR replay;
- [x] backend API requests remain at exactly `0` in the controlled demo;
- [x] injection count, request statuses, final URL, visible text, page errors, console errors, and screenshot are captured;
- [x] machine-readable fault evidence is serialized without an oracle verdict;
- [x] missing non-target HAR entries invalidate the run before mutation;
- [x] typecheck, build, unit/integration tests, and demo E2E pass.

## Milestone 4 result

- [x] the oracle consumes `FaultObservation` rather than Playwright;
- [x] mutation detection uses HTTP method semantics;
- [x] injected failure is verified from the fault evidence;
- [x] a strong visible success signal is extracted conservatively;
- [x] failed mutation plus strong success signal produces `BROKEN` / `HIGH`;
- [x] the output includes the rule identifier and evidence used;
- [x] the seeded checkout false-success case is classified correctly;
- [x] normal error UI does not trigger the rule;
- [x] ambiguous historical-success text does not trigger a high-confidence finding;
- [x] injected HTTP 500 console noise alone does not trigger a finding;
- [x] no endpoint-specific checkout oracle configuration was added;
- [x] no LLM, matrix, additional fault mode, or dependency-wide sweep was added;
- [x] deterministic oracle fixtures record `8` cases, `2` true positives, `6` true negatives, `0` false positives, and `0` false negatives;
- [x] typecheck, build, tests, and demo E2E pass.

## Milestone 5 result

- [x] scenarios are generated from discovered `Dependency[]` data;
- [x] no endpoint list is hardcoded for the sweep;
- [x] exactly five first-party HTTP 500 scenarios are generated for the demo;
- [x] every scenario uses the same verified replay baseline;
- [x] exactly one dependency is mutated per scenario;
- [x] target mutation matches exactly once;
- [x] non-target requests remain on strict HAR replay;
- [x] backend API requests remain `0`;
- [x] unmatched replay traffic invalidates the scenario or replay gate;
- [x] the oracle runs only for verified observations;
- [x] every scenario stores machine-readable observation data and `Finding[]`;
- [x] checkout produces `BROKEN` / `HIGH` with `failed-mutation-success-signal`;
- [x] the other four scenarios produce no finding;
- [x] no-finding scenarios are not labeled `HEALTHY`;
- [x] the sweep summary distinguishes verified, invalid, replay-mismatch, finding, and no-finding states;
- [x] target matching respects HTTP method and exact paths;
- [x] M4 oracle fixtures remain unchanged and passing;
- [x] no additional fault mode or oracle rule was added;
- [x] typecheck, build, tests, and demo E2E pass.

## Milestone 6 result

- [x] the oracle still consumes `FaultObservation` only;
- [x] technical-error extraction examines newly visible user-interface text;
- [x] injected HTTP 500 console/network noise alone never triggers a finding;
- [x] strong runtime exception text is detected;
- [x] raw JSON/server payload text is detected conservatively;
- [x] `ECONNREFUSED`, `ECONNRESET`, and `ETIMEDOUT` are detectable when visible;
- [x] stack-trace-like visible text is detectable;
- [x] normal human-readable error UX does not trigger;
- [x] generic words such as `error`, `failed`, and `server` are insufficient by themselves;
- [x] no endpoint-specific profile logic exists;
- [x] `GET /api/profile × 500` produces `BROKEN` / `HIGH` with `raw-technical-error-visible`;
- [x] `POST /api/checkout × 500` retains `failed-mutation-success-signal`;
- [x] the remaining three HTTP 500 scenarios stay `NO FINDING`;
- [x] no `HEALTHY` inference is introduced;
- [x] invalid and replay-mismatch observations skip oracle evaluation;
- [x] deterministic raw-error fixtures record `16` cases, `6` true positives, `10` true negatives, `0` false positives, and `0` false negatives;
- [x] the M4 deterministic fixture remains `8` cases, `2` true positives, `6` true negatives, `0` false positives, and `0` false negatives;
- [x] no additional fault type, matrix/report UI, LLM, or DOM semantic engine was added;
- [x] typecheck, build, tests, demo E2E, and the sweep smoke test pass.

## Milestone 7 result

- [x] the terminal matrix is derived entirely from the existing `SweepResult`;
- [x] rows come from discovered scenario dependencies without hardcoded endpoints;
- [x] one `HTTP 500` column renders the five existing scenarios;
- [x] `BROKEN / HIGH` cells preserve their complete underlying `Finding[]`;
- [x] verified scenarios with zero findings display `NO FINDING`, not `PASS` or `HEALTHY`;
- [x] invalid scenarios display `INVALID`;
- [x] replay mismatches display `REPLAY MISMATCH`;
- [x] non-verified infrastructure states are not rendered as UX verdicts;
- [x] existing sweep summary counts remain the source of summary output;
- [x] finding summaries, rule identifiers, and evidence remain accessible below the matrix;
- [x] JSON output preserves the complete raw scenario observations and findings;
- [x] no HTML, visual diff, additional oracle, additional fault, score, percentage, or AI was added;
- [x] typecheck, build, tests, demo E2E, and CLI smoke test pass.

## Milestone 8 result

- [x] one abort scenario is generated for each discovered first-party dependency;
- [x] the demo produces five HTTP 500 and five abort scenarios without hardcoded endpoints;
- [x] all ten scenarios reuse the same verified strict HAR replay baseline;
- [x] exactly one target request is injected per abort scenario;
- [x] abort evidence records a failed request and `null` HTTP status rather than inventing a response;
- [x] all observed non-target requests remain on strict HAR replay;
- [x] unmatched non-target replay traffic invalidates the scenario and never reaches the backend;
- [x] demo backend API requests remain `0` for the complete sweep;
- [x] the terminal matrix derives `HTTP 500` and `ABORT` columns from scenario results;
- [x] raw observations, screenshots, findings, confidence, and JSON serialization remain available per scenario;
- [x] the five HTTP 500 scenarios preserve the profile and checkout findings and three no-finding results;
- [x] all five abort scenarios retain request-failure observations and produce no unsupported findings;
- [x] no uncaught-page-exception or other oracle rule was added;
- [x] no delay, empty payload, HTML, AI, score, CI, provider, plugin, or speculative architecture was added;
- [x] typecheck, build, 37 tests, demo E2E, and the CLI smoke test pass.

## Milestone 9 result

- [x] one pure `new-uncaught-page-exception` rule consumes existing `FaultObservation` evidence;
- [x] only verified observations with a fault fingerprint are evaluated;
- [x] fault-state `pageErrors` are compared with clean baseline `pageErrors`;
- [x] newly introduced exception text is deduplicated while preserving first-seen fault order;
- [x] one or more new page errors produce one `BROKEN` / `HIGH` finding with the actual exception text as evidence;
- [x] console errors, request failures, HTTP statuses, journey assertion failures, and visible text do not trigger the rule;
- [x] existing baseline page errors, invalid scenarios, and replay mismatches produce no page-exception finding;
- [x] the rule is composed directly with the existing two rules without a generalized rule engine;
- [x] `GET /api/address x abort` produces `BROKEN` / `HIGH` with `new-uncaught-page-exception`;
- [x] profile HTTP 500 and checkout HTTP 500 retain their existing findings unchanged;
- [x] the other seven matrix cells remain `NO FINDING` and the complete sweep has three high-confidence findings;
- [x] the demo checkout handles transport rejection so address remains the only deliberately seeded abort page exception, without changing clean or HTTP 500 checkout behavior;
- [x] all ten scenarios preserve verified replay, exactly one mutation, and zero demo backend API calls;
- [x] typecheck, build, 45 tests, demo E2E, and the CLI smoke test pass.

## Milestone 10 result

- [x] at least three maintained React/Next candidates were researched: Umami, Payload CMS, and Strapi;
- [x] Umami was selected as the simplest credible candidate and pinned to `de474a1da915d4666768cad0af0bed5b3449d661`;
- [x] local source setup reached a successful build with PostgreSQL, with setup friction and shell-measured timings recorded;
- [x] the existing Umami login and website Playwright specs were attempted and did not establish a clean journey at the pinned commit;
- [x] passing an existing spec directly to the current CLI exposed the `test.describe()` versus exported `journey(page)` contract blocker;
- [x] no application source, Failure Matrix code, expectation, replay matcher, or live fallback was added;
- [x] discovery, HAR recording, strict replay verification, HTTP 500 mutation, and abort mutation were stopped before execution;
- [x] product-discovered dependencies: `0`; generated/executed scenarios: `0 / 0`; verified/invalid/replay-mismatch: `0 / 0 / 0`;
- [x] no findings, false-positive assessment, or manual high-confidence finding assessment was claimed;
- [x] the experiment summary is stored in `validation/m10-umami-compatibility.md`;
- [x] this result is compatibility evidence only and does not satisfy formal three-application validation or the controlled 4-of-5 kill bar.

## Milestone 11 result

- [x] the same Umami checkout at `de474a1da915d4666768cad0af0bed5b3449d661` was used;
- [x] no Umami application source or Failure Matrix execution code was changed;
- [x] only validation-side journey glue was added at `validation/m11-umami-login.journey.ts`;
- [x] the module exports `async journey(page: Page)` and performs login plus a `Websites -> Boards` UI navigation;
- [x] the wrapper uses browser `Page` behavior only, with no request fixture, direct application API setup, spec introspection, AST transformation, import rewriting, replay change, or live fallback;
- [x] the clean external journey passed through the existing CLI;
- [x] exactly `12` first-party dependencies were discovered and recorded in `validation/m11-umami-journey-adoption.md`;
- [x] the wrapper contains `9` executable journey statements, with credentials supplied through `UMAMI_USER` and `UMAMI_PASSWORD` or the local Umami defaults;
- [x] no HAR, replay, fault scenario, oracle assessment, new fault, or new oracle was required;
- [x] the result is **External compatibility: JOURNEY ADOPTED**;
- [x] this remains compatibility evidence only and does not satisfy formal three-application validation, external replay validation, or the controlled 4-of-5 kill bar.

## Milestone 12 result

- [x] the same Umami checkout at `de474a1da915d4666768cad0af0bed5b3449d661` and the M11 `journey(page)` module were used;
- [x] PostgreSQL and the local Umami server were started through the existing M10/M11 setup, with no application source change;
- [x] the unchanged `record` command ran one clean journey and exited successfully;
- [x] the journey passed, ended at `http://localhost:3000/boards`, and recorded `0` page errors;
- [x] baseline JSON and HAR artifacts were written to the explicit ignored historical `.failure-matrix/m12-umami-baseline.json` and `.failure-matrix/m12-umami-baseline.har` paths;
- [x] exactly `12` filtered first-party dependencies were covered by `71` HAR entries using method plus observed URL matching;
- [x] the HAR contained `68` GET and `3` POST entries, `67` status-200, `1` status-401, and `3` status-`-1` responses;
- [x] the existing redactor replaced all encountered `authorization` header values with `[REDACTED]`;
- [x] body sensitivity was documented: login credential fields and values were present, a response token-like field was present, and body-level redaction was not implemented;
- [x] Next.js/RSC navigation headers and `_rsc` query values, a UUID path, missing response bodies, and the authentication transition were recorded as replay risks;
- [x] replay, faults, and oracle evaluation were not attempted;
- [x] the result is **External HAR recording: SUCCESS**, acceptable only for local untracked replay evidence;
- [x] this remains compatibility evidence only and does not satisfy formal three-application validation, external replay validation, or the controlled 4-of-5 kill bar.

## Milestone 13 result

- [x] the same M11 journey module and unchanged M12 baseline JSON/HAR were used;
- [x] both local artifacts existed, were ignored and unstaged, and their SHA-256 hashes were unchanged by replay;
- [x] exactly one strict replay ran with native `routeFromHAR({ notFound: 'abort' })` and no live fallback;
- [x] the Umami application backend was unreachable before, during, and after replay;
- [x] the replay result was serialized with CLI exit `1` and shell-measured duration `5.051s`;
- [x] the mismatch evidence recorded final URL, dependency inventory, unmatched request, journey assertion, page errors, console errors, and visible-text differences without raw sensitive values;
- [x] no fixture, Umami source, or Failure Matrix execution code was modified;
- [x] no fault scenario or oracle evaluation was attempted;
- [x] the result is **External replay: BASELINE_REPLAY_MISMATCH** because one normalized `GET /` request was unmatched and the journey ended at `/` instead of `/boards`;
- [x] the evidence points to a strict Next.js/RSC `GET /` matching surface with `_rsc` query metadata and missing embedded response bodies, without establishing either surface as independently causal;
- [x] this remains compatibility evidence only and does not satisfy formal three-application validation, external replay validation, or the controlled 4-of-5 kill bar.

## Milestone 14 result

- [x] the exact M12 baseline JSON, HAR, M13 result, M11 journey, and pinned Umami checkout were reused;
- [x] artifact-only metadata inspection confirmed three identical recorded `GET /` URLs with `_rsc` query metadata, status `200`, and no embedded response bodies;
- [x] the M13 result did not expose the raw unmatched URL, so one temporary direct strict replay probe captured only sanitized request metadata;
- [x] two replay `GET /` requests matched the recorded `_rsc` URL and returned status `200`;
- [x] one replay `GET /` request had no query, no exact HAR URL match, status `null`, and a captured request failure;
- [x] the concrete blocker is an exact URL miss for a queryless `GET /` navigation request, not an unproven generic `_rsc` token mismatch;
- [x] missing embedded bodies remain a separate recorded-fixture risk on matched `200` entries and were not claimed as the cause of the unmatched request;
- [x] port `3000` remained unreachable throughout the probe and no live fallback was possible;
- [x] no original fixture, M13 result, Umami source, or Failure Matrix product code was modified;
- [x] no fault scenario or oracle evaluation was attempted;
- [x] the result is **External replay blocker: ISOLATED**;
- [x] this remains compatibility evidence only and does not satisfy formal three-application validation, external replay validation, or the controlled 4-of-5 kill bar.

## Milestone 15 result

- [x] the original M12 baseline JSON, HAR, M13 result, M11 journey, and pinned Umami checkout were reused;
- [x] one exact route for queryless `GET /` was tested, with no generalized matcher or URL normalization;
- [x] the route fulfilled exactly one request using the existing root status and content type with an empty body because no recorded body exists;
- [x] all other requests remained on strict HAR replay with `notFound: 'abort'` and no live fallback;
- [x] unmatched requests fell from `1` to `0`;
- [x] clean replay still did not verify: final path `/` instead of `/boards`, dependencies `3` instead of `12`, and visible-text lines `0` instead of `11`;
- [x] page-error counts remained `0 / 0`, while console-error counts remained `1 / 3`;
- [x] the result is **External replay: EXACT_ROUTE_REPAIR_NOT_SUFFICIENT**;
- [x] no original fixture, M13 result, Umami source, or Failure Matrix product code was modified;
- [x] the temporary validation probe was deleted after execution;
- [x] no fault scenario or oracle evaluation was attempted;
- [x] this remains compatibility evidence only and does not satisfy formal three-application validation, external replay validation, or the controlled 4-of-5 kill bar.

## Validation spike closure

- [x] a fresh clone of the pinned Umami checkout completed the live journey and ended at `/boards`;
- [x] the journey discovered `12` first-party dependencies and recorded `71` HAR entries;
- [x] recording retains the general body-aware HAR correctness improvement: same-origin response bodies are captured best-effort and only missing exact method-plus-URL HAR bodies are filled;
- [x] native strict replay still mismatched at dynamic Next.js/RSC `GET /websites`;
- [x] a narrow pathname-based RSC rewrite was rejected by React when it parsed the replayed payload;
- [x] no fault scenario or oracle evaluation was run;
- [x] the external Umami track is closed for this spike, with no generalized Next.js replay engine added;
- [x] the result remains compatibility evidence only; formal external validation and the controlled 4-of-5 kill bar are not claimed as passed.

Full closure evidence: [`validation/umami-body-aware-replay.md`](./validation/umami-body-aware-replay.md).

## Milestone 16 — methandle check productization

**Status:** complete. This is a thin orchestration milestone over the proven local/demo engine, not a new fault or oracle milestone.

### Acceptance criteria

- [x] the working project/package/CLI name is `methandle`; alpha package metadata and the CLI-only release shape are established;
- [x] exported `runCheck` calls `recordBaseline` exactly once for the live run, writes the recorded baseline JSON, and passes that in-memory baseline directly to `runFaultSweep`;
- [x] `runCheck` does not call standalone `verifyReplay` and does not reread the just-written baseline for the sweep;
- [x] `npm run check -- <journey> --base-url <url>` uses `.methandle/baseline.har`, `.methandle/baseline.json`, `.methandle/check.json`, and the existing per-scenario screenshot naming by default;
- [x] `check` prints the existing terminal Failure Matrix and writes the complete `SweepResult` JSON;
- [x] replay mismatch and invalid infrastructure exit nonzero, while findings alone do not;
- [x] replay mismatch output explains that the clean journey could not be reproduced, fault experiments were skipped, and no live fallback was used, using sanitized evidence only;
- [x] recording and check output/documentation warn that local HAR/result artifacts can contain credentials, tokens, personal data, and response bodies and must not be committed or uploaded;
- [x] diagnostic `discover`, `record`, `replay`, and `fault` commands remain available;
- [x] deterministic integration coverage exercises one live record, one clean strict replay gate, ten scenarios, three findings, zero replay/fault backend API calls, and baseline/check artifacts;
- [x] the supported boundary is documented: Chromium; exported `async journey(page)`; same-origin/first-party fetch/XHR dependencies; deterministic strict-HAR-replayable journeys; HTTP 500/abort; the current three rules; terminal matrix and local artifacts;
- [x] unsupported replay cases and explicit non-goals remain documented, and external Umami validation plus the controlled 4-of-5 kill bar remain unclaimed.

### Explicit non-goals

Do not add 401/403, empty payload, delay/loading rules, redirect-loop detection, new verdict semantics, an HTML report, a config system, application server lifecycle management, user-project CI integration, AI, live fallback, generalized replay, dynamic RSC response reconstruction, WebSocket/SSE/service-worker support, multiple browsers, or plugin/provider architecture in this milestone.

The external Umami limitation remains closed for the spike. Do not run faults on an unverified replay, reopen the replay-repair loop, or claim formal external validation without a new evidence-gated milestone. The controlled five-case demo must still meet the 4-of-5 kill bar in `docs/VALIDATION.md`.

## Milestone 17 result — permanent loading-state validation

- [x] the existing dependency-derived `GET /api/cart × HTTP 500` scenario was used; no fault class or endpoint-specific cart logic was added;
- [x] each per-run `JourneyFingerprint` records minimal semantic loading evidence: initial signals, persistent intersection, and a bounded `1000 ms` observation window;
- [x] visible `[aria-busy="true"]`, visible ARIA/native progressbars (`[role="progressbar"]` and `progress`), and narrow loading phrases in visible `role="status"` elements are captured;
- [x] loading evidence uses non-empty bounding rectangles, computed visibility, normalized whitespace, and stable source/text deduplication; arbitrary visible copy, CSS classes, and test IDs are not scanned;
- [x] persistence sampling is fail-soft on page transitions, closed pages, and sampling exceptions; `journeyError` and wait/timeout errors are not oracle inputs;
- [x] loading evidence is intentionally excluded from strict replay equivalence comparison because timing can vary;
- [x] the pure `persistent-loading-after-failure` rule uses the existing verified HTTP-failure gate, exact-one injection, a fault fingerprint, and a baseline persistent-signal diff;
- [x] new persistent `aria-busy` or progressbar evidence produces `BROKEN / HIGH`; status-only evidence is conservative `BROKEN / MEDIUM`;
- [x] rule evidence includes the verified injected HTTP failure, semantic source/text, and the bounded observation duration without reading endpoint identity, console/network noise, journey errors, or generic timeout text;
- [x] temporary loading, identical baseline loading, incidental loading copy, human-readable error UI, noise-only runs, aborts, invalid/replay-mismatch runs, missing fingerprints, and duplicate injections produce no loading finding;
- [x] M4 remains `8` cases / `2` true positives / `6` true negatives / `0` false positives / `0` false negatives, and M6 remains `16` cases / `6` true positives / `10` true negatives / `0` false positives / `0` false negatives;
- [x] the controlled demo now has `4` findings across `10` verified scenarios: cart loading, profile raw technical error, checkout false success, and address abort exception;
- [x] recommendations HTTP 500 remains `NO FINDING`, all abort cells retain their previous behavior, and the demo makes `0` replay/fault backend API requests;
- [x] controlled evaluation identified Cases A/B/D/E, did not falsely call graceful recommendations degradation broken, met the `4-of-5` threshold, had no high-confidence false positive in the controlled matrix, and produced understandable evidence with reliable strict demo replay;
- [x] this is controlled-demo evidence only: it does not establish external validation or broad high-confidence performance;
- [x] typecheck, build, tests, demo E2E, the check smoke test, and diff validation pass.

## Next objective — formal external validation

The first external verified-sweep gate is complete on two simple same-origin applications. Continue with the formal three-application validation protocol and seek the first confirmed external degraded-state defect without broadening the current engine.

Keep the supported boundary narrow: Chromium, exported `async journey(page)`, same-origin/first-party fetch/XHR, deterministic strict-HAR-replayable journeys, the existing HTTP 500/abort faults, the current four rules, terminal matrix, and local artifacts.

Deferred explicitly: `401/403`, empty payloads, fixed delay faults, redirect-loop detection, HTML reports, user-project CI integration, AI, generalized/new replay engines, cross-origin support, and additional fault/oracle classes.

The formal gate requires a third unrelated application where possible, manual review of every high-confidence finding, and at least one confirmed external defect with understandable evidence. A zero-finding sweep remains valid pipeline evidence but does not satisfy the real-finding claim.

## M18 observed result — package dogfood

The first local alpha tarball was installed into a disposable npm consumer, the
compiled CLI loaded an external TypeScript `async journey(page)` module, and a
replay mismatch stopped an unsupported authenticated journey before mutation.
This was package-adoption evidence only; no external finding or oracle claim was
made. The private application details and validation artifacts are intentionally
not part of the public tree.

## M19 observed result — first external verified sweeps

- [x] the same local tarball installed into two disposable npm consumers with no source import or link tricks;
- [x] `npx methandle --help` and packaged TypeScript journeys loaded outside the methandle repository;
- [x] App 1 discovered `3` dependencies and App 2 discovered `3` dependencies;
- [x] both live baselines completed and both clean strict replay gates were `VERIFIED`;
- [x] both applications executed `6` planned scenarios with `6/6` verified, `0` invalid, and `0` replay-mismatch results;
- [x] both terminal matrices rendered normally with HTTP 500 and ABORT columns;
- [x] isolated diagnostic replay and fault runs remained verified with each application server stopped;
- [x] App 1 produced `3` raw-technical-error findings, all manually labeled ambiguous because the visible payload was methandle's synthetic injected error body;
- [x] App 2 produced `0` findings, with every cell retained as `NO FINDING`;
- [x] no confirmed external defect, false-positive rate, or high-confidence external oracle claim was made;
- [x] no application source, fault, oracle, or replay implementation was changed; only validation-side journeys were added.

Full evidence: [`validation/m19-external-verified-sweeps.md`](./validation/m19-external-verified-sweeps.md). This completes the interim two-application pipeline gate, earns continued productization of the current replay model, and does not satisfy formal three-application validation or the external real-finding claim.

## M20 observed result - formal external precision validation

- [x] the freshly packed `methandle-0.0.0.tgz` was installed into disposable consumers with no source linking or package-path shortcuts;
- [x] the pinned `signalnine/habit-casino` application completed the third full external sweep: `8` dependencies, `16/16` verified scenarios, `0` invalid, `0` replay mismatch, and `0` backend requests during replay/fault execution;
- [x] clean strict replay was `VERIFIED` for Habit Casino, and diagnostic replay plus fault execution remained verified with the application server stopped;
- [x] Habit Casino produced `6` HTTP 500 `new-uncaught-page-exception` findings, all manually labeled ambiguous because the injector's synthetic `{"error":"Injected HTTP 500"}` body materially shaped the array-operation exceptions;
- [x] the M20 Habit Casino registration/stats HTTP 500 cells and all abort cells remained `NO FINDING`;
- [x] a supplemental pinned Inventra probe produced a verified `GET /api/dashboard x abort` `new-uncaught-page-exception` finding; direct Playwright reproduction confirmed the frontend throws `Failed to fetch` and remains on `Loading...` without any synthetic response body;
- [x] Inventra's duplicate `GET /api/settings` requests correctly made its two settings scenarios `INVALID`, not findings;
- [x] all M19 and M20 findings were manually classified; synthetic-body-dependent evidence was excluded from confirmed precision and no false positive was observed;
- [x] the three-app full-sweep pipeline is complete, and the Inventra dashboard abort is the first confirmed external degraded-state defect;
- [x] no application source, methandle engine, fault body, replay behavior, or oracle implementation was changed; only validation-side journeys and evidence were added.

Full evidence: [`validation/m20-external-precision.md`](./validation/m20-external-precision.md). M20 establishes the external pipeline and one confirmed body-independent defect, while retaining explicit uncertainty around synthetic HTTP 500 payload findings. This is enough evidence for continued OSS-alpha preparation; it does not authorize changing the synthetic body or claiming broad oracle precision.

## Milestone 21 - OSS-alpha readiness

**Status:** complete. M21 prepares the smallest public package and presentation
around the proven workflow; it does not expand execution behavior.

### Acceptance criteria

- [x] the README leads with the user-facing value proposition, install command, exported `journey(page)` example, `check` command, and Failure Matrix;
- [x] `BROKEN / HIGH`, synthetic HTTP 500 response-body provenance, `NO FINDING`, `INVALID`, and `REPLAY MISMATCH` semantics are explicit in public documentation;
- [x] a concise public validation report records the controlled result, three external full sweeps, strict offline replay safety, the confirmed Inventra defect, the nine ambiguous HTTP 500 findings, zero observed confirmed external false positives, and the ACDC safety stop;
- [x] the supported and unsupported boundaries are explicit, including Chromium, same-origin page traffic, arbitrary Playwright specs, request fixtures, cross-origin APIs, dynamic RSC replay, WebSockets/SSE, service workers, repeated targets, and strict replay gating;
- [x] package metadata identifies `0.1.0-alpha.0`, the MIT license, repository links, Node requirement, CLI bin, and an intentional package files allowlist;
- [x] package inspection confirms that local artifacts, HARs, screenshots, validation files, tests, and `node_modules` are not shipped;
- [x] a disposable consumer installs the exact packed alpha candidate, loads an external TypeScript journey, prints `methandle --help`, and runs `methandle check` without repository-relative source imports or live fallback;
- [x] no fault, oracle, replay, cross-origin, CI, HTML, AI, or server-lifecycle capability was added.

M21 evidence is summarized in [`docs/VALIDATION-RESULTS.md`](./docs/VALIDATION-RESULTS.md).

Keep the supported boundary unchanged: Chromium, exported `async journey(page)`, same-origin/first-party fetch/XHR, deterministic strict-HAR-replayable journeys, HTTP 500/abort, the existing four rules, terminal matrix, and local artifacts.

Deferred explicitly: `401/403`, empty payloads, fixed delay faults, redirect-loop detection, HTML reports, product CI integration, AI, generalized/new replay engines, cross-origin support, additional fault/oracle classes, and changing the canonical HTTP 500 response body.

## Next objective - publish alpha and collect first-user evidence

After a final package review, publish the `0.1.0-alpha.0` tarball and ask Playwright users to run one important journey. Measure setup friction, replay stops, useful findings, ambiguity, and whether they would run another journey. Do not broaden the engine before that evidence exists.
