# Decision Log

Use this as a lightweight ADR log. Add a new decision only when it is durable enough to affect future work.

Format:

```text
## D-XXX — Title
Status: Accepted | Superseded | Rejected
Date: YYYY-MM-DD
Decision:
Rationale:
Consequences:
```

---

## D-001 — Build a validation prototype, not a platform

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Build only enough product to validate the failure-state matrix/oracle thesis.

**Rationale:** The low-level mechanisms already exist in Playwright and adjacent tools. The project is only valuable if the integrated workflow produces trusted findings.

**Consequences:** No cloud, accounts, billing, plugin platform, or broad framework work before validation.

---

## D-002 — Playwright companion, not replacement

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Use Playwright as the browser/test foundation.

**Rationale:** Playwright already owns browser automation, routing, traces, screenshots, contexts, workers, and HAR primitives.

**Consequences:** Product effort focuses on planning, replay safety, oracle, matrix, and evidence.

---

## D-003 — TypeScript, one package, one CLI

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Start as one TypeScript/Node package.

**Rationale:** Lowest adoption friction for Playwright/frontend teams and fastest path to validation.

**Consequences:** No monorepo or package extraction until actual pressure exists.

---

## D-004 — Record → verify replay → mutate

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Use one live clean baseline, verify deterministic replay, then run fault scenarios primarily against replayed traffic.

**Rationale:** Repeated live runs can mutate backend state and make comparisons nondeterministic.

**Consequences:** Replay mismatch is a first-class failure mode; fault sweeps should not silently continue on an invalid baseline.

---

## D-005 — One intentionally mutated dependency per standard scenario

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** v0.1 changes one dependency at a time.

**Rationale:** Preserves interpretability and keeps root-cause evidence clear.

**Consequences:** No combinatorial multi-dependency chaos in v0.1.

---

## D-006 — Verdict and confidence are separate

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Results are `HEALTHY / HANDLED / BROKEN / REVIEW` with independent `high / medium / low` confidence.

**Rationale:** A happy-path assertion can fail even when degraded UX is correct, and the tool must expose uncertainty.

**Consequences:** `REVIEW` is a valid output; CI should be conservative.

---

## D-007 — Deterministic oracle first; no authoritative LLM in v0.1

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Use high-precision deterministic rules first.

**Rationale:** Trust and reproducibility are more important than broad semantic coverage.

**Consequences:** AI may later explain or assist review, but it cannot be required for the core v0.1 verdict.

---

## D-008 — Matrix is the primary report

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** The dependency × fault matrix is the main product artifact.

**Rationale:** It expresses failure-state coverage directly and differentiates the workflow from generic test reports.

**Consequences:** Report work must prioritize matrix readability and evidence per cell.

---

## D-009 — Local-first artifacts

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Results/replay/report remain local by default.

**Rationale:** Simpler architecture and safer handling of potentially sensitive captured API data.

**Consequences:** No account or automatic upload required.

---

## D-010 — Chromium only for v0.1

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Validate the product on Chromium first.

**Rationale:** Browser parity does not test the product thesis and would multiply execution cost.

**Consequences:** Firefox/WebKit are future demand-driven additions.

---

## D-011 — Demo app is deliberately simple

**Status:** Accepted  
**Date:** 2026-08-16

**Decision:** Use a minimal React frontend plus tiny local Node HTTP API for the controlled demo.

**Rationale:** The demo exists to create deterministic failure cases, not to demonstrate framework architecture.

**Consequences:** Avoid introducing Next.js/backend frameworks solely for the demo.

---

## D-012 — Re-check competitive overlap at phase gates

**Status:** Accepted  
**Date:** 2026-08-16

**Decision:** Re-verify direct competitors before public alpha, before CI/PR expansion, and before v1.

**Rationale:** `chaosbringer`, `critical-api-finder`, Chaos Maker, and broader testing products can evolve quickly.

**Consequences:** A competitor implementing the exact workflow well is a product kill/pivot signal, not a reason to copy more features.

---

## D-013 — Same journey function for clean test and discovery

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** The demo's Playwright spec exports a named `journey(page)` function, and the clean test invokes that same function as the baseline runner.

**Rationale:** This keeps discovery scoped to a trusted journey without attempting to intercept Playwright Test internals or creating a second journey definition.

**Consequences:** The baseline CLI accepts a journey module export, while the Playwright spec remains the user-facing clean E2E entry point.

---

## D-014 — Native HAR replay is the Milestone 2 safety gate

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Record the clean journey with Playwright's embedded HAR support and verify clean replay with `routeFromHAR({ notFound: 'abort' })` before any fault execution.

**Rationale:** Playwright already provides the required request, body, response, and replay primitives. Strict abort-on-miss behavior makes replay mismatch visible and prevents unsafe fallback to the live backend.

**Consequences:** The current replay experiment requires matching request URLs/methods/payloads and keeps HAR artifacts local. A custom replay matcher is deferred until a real fixture demonstrates that native HAR is insufficient.

---

## D-015 — Milestone 3 mutates only after verified replay

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Run the existing clean replay verification before the fixed `POST /api/checkout -> HTTP 500` experiment. Register the mutation after the native HAR route, fall back to HAR for all non-target traffic, and serialize evidence without classification.

**Rationale:** The first fault experiment must prove that one dependency can change while the other four remain deterministic and offline from the backend. A replay mismatch invalidates the experiment rather than weakening its safety guarantees.

**Consequences:** Milestone 3 has one hard-coded fault, one fault screenshot, and an observation artifact. Fault planning, oracle rules, verdicts, confidence, and matrix rendering remain deferred.

---

## D-016 — First oracle is a pure failed-mutation success rule

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Keep `FaultObservation` as raw runner evidence and evaluate it with a pure oracle function. The first rule reports `BROKEN` with `high` confidence only when a verified mutation request is forced to fail and the fault state contains a strong, non-negated, non-historical visible success signal.

**Rationale:** The product thesis depends on connecting dependency failure to incorrect user-facing behavior, not merely reporting an HTTP 500 or a failed Playwright journey. A pure function keeps that interpretation independently testable and prevents browser execution concerns from leaking into the oracle.

**Consequences:** The finding uses HTTP method semantics rather than endpoint-specific configuration. Console errors from the injected response remain evidence, not findings. No other verdict semantics, oracle rules, fault modes, or matrix behavior are implemented yet.

---

## D-017 — Sweep discovered dependencies with one verified replay baseline

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Generate exactly one HTTP 500 scenario per discovered first-party dependency, verify the clean replay once, then execute each scenario serially against that same replay fixture. Aggregate each raw observation with an array of findings; an empty array means `NO FINDING`, not `HEALTHY`.

**Rationale:** Milestone 5 tests scenario targeting and oracle selectivity independently from new classification logic. Reusing one verified baseline preserves the M2/M3 safety model while making each dependency a separately inspectable counterfactual.

**Consequences:** The sweep reports verified, invalid, and replay-mismatch scenarios separately. Exact method and pathname matching prevents sibling-path or method collisions. Journey assertion failures remain observation evidence when replay and mutation integrity are valid; they do not become findings or automatic health claims.

---

## D-018 — Raw technical errors require newly visible technical text

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Add one pure `raw-technical-error-visible` oracle rule over `FaultObservation`. Extract signals only from fault-state `meaningfulVisibleText` that was not present in the clean baseline. Recognize conservative runtime-exception, network-error-code, raw-JSON, and stack-trace shapes as strong signals; classify an exact standalone `Internal Server Error` message as medium confidence. Console errors, request statuses, and page errors remain evidence but never trigger this rule alone.

**Rationale:** The M6 question is whether an HTTP 500 causes implementation detail to leak into the user-visible UI, not whether Chromium reports the injected response. Baseline comparison prevents existing text from becoming a fault finding, while anchored technical shapes avoid treating ordinary copy such as `We couldn't load your profile` or `Server unavailable. Please retry.` as defects.

**Consequences:** The existing five-scenario HTTP 500 sweep can independently surface the seeded profile raw JSON error while preserving the checkout false-success finding. The rule remains conservative and does not infer `HEALTHY`, add endpoint-specific configuration, inspect DOM semantics, or introduce a rule framework.

---

## D-019 — Terminal matrix is a pure sweep projection

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Render the Milestone 7 terminal matrix directly from `SweepResult` scenario results. Keep the raw JSON artifact unchanged and show only verified findings as UX evidence; invalid and replay-mismatch scenarios remain distinct infrastructure states.

**Rationale:** The milestone tests whether the dependency × fault representation clarifies the existing counterfactual experiments. A separate report model, persistence format, score, or renderer abstraction would obscure that product question without adding evidence.

**Consequences:** The HTTP 500 CLI output has one matrix column and finding details below it. `NO FINDING` is not a health claim, and the matrix can be extended only after another real fault column earns its place.

---

## D-020 — Abort is verified as a transport failure, not an HTTP response

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Execute one native Playwright request abort per discovered first-party dependency over the same verified strict HAR baseline. Represent successful injection with exactly one matching request whose HTTP status is `null` and whose request-failure text is captured; continue treating every non-target failed request as an unmatched replay error.

**Rationale:** A network abort has no HTTP response and must not be mislabeled as status 500. Distinguishing transport evidence also prevents the existing HTTP-response oracle rules from firing on a fault class they were not designed to interpret.

**Consequences:** The sweep and terminal matrix now contain `HTTP 500` and `ABORT` columns with complete per-cell observations. Current oracle findings remain unchanged for HTTP 500 and empty for abort until an independently validated abort-relevant rule is added. No fault registry, execution provider, or plugin abstraction is introduced.

---

## D-021 — New page exceptions are a pure ordered baseline difference

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Add one pure `new-uncaught-page-exception` rule over verified `FaultObservation` data. Compare fault `pageErrors` with baseline `pageErrors`, deduplicate exact fault text in first-seen order, and return one `BROKEN` / `high` finding containing all newly introduced exception text.

**Rationale:** An uncaught browser page exception newly caused by a dependency failure is direct high-confidence evidence of broken frontend behavior. Exact baseline comparison avoids relabeling pre-existing application errors, while distinct ordered evidence prevents duplicate event delivery from inflating findings.

**Consequences:** The rule does not inspect endpoint identity, console output, request failures, HTTP statuses, journey assertions, or visible text. Invalid, replay-mismatch, and fingerprint-free observations produce no finding. The rule is composed directly with the two existing rules rather than introducing a rule engine.

---

## D-022 — Probe one external application before adding delay

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Use Milestone 10 for one early external compatibility spike of the current unmodified discovery, replay, HTTP 500, and abort workflow before adding delay.

**Rationale:** Replay and journey adoption have only been proven on the controlled demo. A small real-application probe can expose blockers before another fault mode increases scenario cost and implementation surface.

**Consequences:** Record setup friction, replay blockers, scenario counts, shell-measured durations, findings, false positives, and evidence. Do not add duration instrumentation. This probe is not formal external validation: the controlled 4-of-5 kill bar and later three-application protocol remain required.

---

## D-023 - Stop M10 at the journey adoption blocker

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Treat the inability to load Umami's existing Playwright Test wrapper as the first M10 compatibility blocker. Do not add a generalized adapter, import test registration, use request-fixture live calls, or fall back to live mutation runs to force the experiment through.

**Rationale:** The current product intentionally accepts an exported `journey(page)` function so replay and fault execution share one page-only journey. The selected upstream specs register Playwright tests, use `{ request }` helpers for live API calls, and contain stale selectors/assertions at the pinned commit. Continuing would make the evidence application-specific and would weaken the replay safety boundary before replay was even verified.

**Consequences:** M10 has zero product-discovered dependencies, no recorded baseline, no replay result, and no fault scenarios. The next milestone isolates the smallest journey-adoption seam with no new fault, oracle, replay, or report behavior until a second real journey justifies a change.

---

## D-024 — Keep external adoption at an explicit page-only journey boundary

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Keep the current exported `journey(page)` module as the external adoption boundary. For M11, express Umami's valid login-and-navigation flow in a small validation-side wrapper using only Playwright `Page` behavior. Do not ingest arbitrary Playwright Test specs or add setup hooks, adapters, replay changes, or live API fallbacks.

**Rationale:** The wrapper passed cleanly and discovered `12` real first-party dependencies without changing Umami or Failure Matrix execution. This is direct evidence that the explicit contract is practical, while one application is not enough evidence to justify a generalized adoption seam.

**Consequences:** Product language should say "Playwright journey module" rather than imply arbitrary Playwright Test compatibility. Authentication/setup requirements remain application-specific and outside the page-only function until a second real journey demonstrates a repeated need for a setup contract. M12 can now test clean external HAR recording as a separate hypothesis.

---

## D-025 — Keep external HAR fixtures local until replay proves further policy is needed

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Treat the Umami external HAR as a local, ignored, unshared fixture. Keep the existing sensitive-header redaction unchanged, document body-level credential and token persistence, and run strict replay verification before adding body redaction or replay normalization.

**Rationale:** The unchanged recorder passed the adopted journey and covered all `12` filtered dependencies in a `71`-entry HAR. It redacted the encountered `authorization` header, but the login body retained credential fields/values and a response body retained a token-like field. That is acceptable for a trusted local artifact under the local-first policy, but not for sharing or upload. Replay has not yet established whether those bodies or the observed Next.js/RSC and dynamic-path traffic prevent safe reproduction.

**Consequences:** M13 is strict external replay verification only and must stop before faults. The HAR and baseline must remain untracked and local. A narrowly scoped body-redaction policy or replay adjustment requires a concrete replay or distribution need; no live fallback is permitted.

---

## D-026 - Treat the first external strict replay mismatch as a blocker, not a mutation gate

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Keep external fault execution stopped until one concrete strict replay blocker is isolated and replay verifies. For M14, investigate only the observed normalized `GET /` Next.js/RSC mismatch; do not generalize the replay matcher or bypass strict no-live-fallback behavior.

**Rationale:** M13 ran with the Umami backend unreachable and still failed strict replay: one `GET /` request was unmatched, the journey stopped at a `waitForURL` assertion, and the replay fingerprint diverged. The relevant HAR entries contain `_rsc` query metadata and missing response bodies, but the run does not establish which surface is causal. Treating the mismatch as a mutation-ready baseline would weaken the state-safety guarantee.

**Consequences:** M14 is a narrow blocker-isolation experiment. URL rewriting, query normalization, body redaction, custom matching, live fallback, and fault/oracle execution remain out of scope until one concrete safe change is justified by evidence.

---

## D-027 - Keep the queryless external navigation miss distinct from empty replay bodies

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Treat the M14 queryless `GET /` request with no exact HAR URL match as the current external replay blocker. Do not attribute that unmatched request to the separate empty-body condition on matched status-200 `_rsc` entries, and do not generalize query matching to work around it.

**Rationale:** The M14 direct strict probe observed two `_rsc`-bearing root requests matching the HAR with status `200`, followed by one queryless root request with status `null`, a request failure, and no exact HAR URL match. All three recorded root entries had status `200` and no embedded response body. The evidence distinguishes the lookup miss from the empty-body surface without exposing sensitive values or changing the fixture.

**Consequences:** M15 may test only one exact-response repair for queryless `GET /` using a disposable derived fixture or an equally narrow route experiment. The original M12 HAR remains unchanged; broad URL/query normalization, custom generalized matching, live fallback, body redaction, and fault/oracle execution remain out of scope.

---

## D-028 - Do not synthesize an unrecorded external response to force replay

**Status:** Accepted
**Date:** 2026-08-16

**Decision:** Treat the M15 exact-route probe as insufficient and do not invent a response body from the empty M12 root entries. Stop the external replay loop until either a concrete captured body source is authorized or productization proceeds with the external fixture limitation documented.

**Rationale:** A narrowly scoped exact queryless `GET /` response removed the unmatched request, but the journey still ended at `/`, retained only `3` dependencies, and had no meaningful visible text. The M12 fixture contains no embedded body for the relevant root responses, so a synthetic body would weaken replay evidence rather than repair it.

**Consequences:** No generalized replay matcher, live fallback, or fabricated application response is added. The next step is an explicit productization decision or one separately designed disposable body-source experiment; faults remain gated on verified replay.

---

## D-029 - Capture exact response bodies during recording

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** During live recording, capture same-origin response bodies on a best-effort basis and fill only missing native HAR entries with the exact method-plus-URL response body after the browser context closes.

**Rationale:** The Umami fixture showed that native HAR metadata can contain successful response statuses without embedded bodies, especially for Next.js/RSC traffic. Real captured bytes are the smallest safe experiment for that limitation; query normalization, synthetic bodies, and live fallback would weaken replay trust.

**Consequences:** Streaming or otherwise unavailable bodies may remain unsupported and are not invented. Captured bodies remain local sensitive artifacts. Native strict HAR matching and replay verification remain unchanged, and fault execution is still gated on verified replay.

---

## D-030 - Stop external replay after the narrow RSC experiment

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Treat the fresh Umami body-aware recording plus native strict replay result as an external compatibility limitation. Do not add a generalized query matcher or custom Next.js/RSC replay engine to force the journey through.

**Rationale:** The fresh production checkout recorded the complete journey and captured additional response bodies, but strict replay still mismatched a dynamic RSC navigation request. A narrow pathname-based RSC response rewrite removed the unmatched request but produced a React RSC parse failure and did not restore the journey. Continuing would trade replay trust for an application-specific engine before any fault finding evidence exists.

**Consequences:** Umami fault execution is stopped and no external finding is claimed. The proven demo workflow remains the product validation base. A future external replay strategy requires a separate concrete evidence gate rather than incremental matcher exceptions.

---

## D-031 - Productize one safe check workflow under methandle

**Status:** Superseded by D-034 for the default artifact directory
**Date:** 2026-08-17

**Decision:** Adopt `methandle` as the working package and CLI name, and expose one `check` workflow that records exactly one live baseline, writes that baseline artifact, passes the same in-memory `BaselineResult` to `runFaultSweep`, and writes the complete sweep artifact. The sweep remains responsible for the single strict replay verification gate. The original default check output was `.failure-matrix/check.json`; D-034 supersedes that artifact location with `.methandle/`.

**Rationale:** The local/demo engine already proves discovery, replay safety, isolated HTTP 500/abort mutation, deterministic findings, and terminal matrix output. A thin composition removes the unsafe/manual gap between `record` and `fault` without adding another replay engine, fault, or oracle. Reusing the in-memory baseline also prevents a just-written artifact from becoming an accidental second source of execution state.

**Consequences:** `check` is the supported high-level command, while `discover`, `record`, `replay`, and `fault` remain diagnostic commands. Replay mismatch or invalid infrastructure is nonzero; findings alone do not fail the command. The supported boundary at this decision was Chromium, exported page-only journeys, same-origin/first-party fetch/XHR, strict-HAR-replayable traffic, HTTP 500/abort, the then-current deterministic rules, terminal/local artifacts, and no live fallback. HAR and result artifacts are sensitive local files; body redaction, HTML, broader replay, and provider/plugin architecture remain deferred.

---

## D-032 - Observe persistent loading semantically and conservatively

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Add a minimal `LoadingState` to each `JourneyFingerprint`. At the existing post-journey seam, capture visible `[aria-busy="true"]`, ARIA/native progressbar, and narrow loading `role="status"` signals, then sample once more after a private bounded `1000 ms` window only when an initial signal exists. Store the initial signals, their persistent source/text intersection, and the window duration. Add the pure `persistent-loading-after-failure` rule beside the existing three rules; gate it to verified HTTP failure, exact-one injection, and a fault fingerprint, and diff persistent fault signals against the baseline.

**Rationale:** The seeded cart failure is a useful test of whether the tool can recognize a fault-induced blocking state without confusing ordinary copy, transient loading, or optional degradation with a bug. Semantic browser state is more precise than CSS/test-id conventions, and an independent second sample provides temporal evidence without creating an event engine. Timing can vary, so loading state must not destabilize strict replay equivalence.

**Consequences:** New persistent `aria-busy` or progressbar signals produce `BROKEN` / `HIGH`; status-only signals produce conservative `BROKEN` / `MEDIUM`. Evidence contains the verified injected HTTP failure, semantic source/text, and bounded observation duration. Sampling errors, page transitions, journey errors, console/network noise, endpoint identity, and generic timeout text cannot trigger the rule. The existing `GET /api/cart × HTTP 500` scenario is reused; no fault class or endpoint-specific cart configuration is added.

---

## D-033 - Freeze expansion and dogfood the validated local wedge

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Treat the controlled demo result—Cases A/B/D/E identified, recommendations degradation not falsely marked broken, four of five cases meeting the kill threshold, no high-confidence false positive, understandable evidence, and reliable strict replay—as sufficient to start dogfooding, but not as external or broad-performance validation. Freeze fault and oracle expansion and make the next objective package usability on simple deterministic-replayable apps.

**Rationale:** The controlled experiment now tests the intended matrix/oracle wedge rather than only injection plumbing. More fault classes, verdicts, replay engines, or AI would obscure whether developers want to run the current workflow and would weaken the evidence gate.

**Consequences:** `401/403`, empty payloads, fixed delay faults, redirect-loop detection, HTML reporting, user-project CI integration, AI, generalized/new replay engines, and additional fault/oracle rules remain deferred. No high-confidence policy claim is made without non-demo evidence, and no live fallback or unverified fault sweep is permitted.

---

## D-034 - Make the alpha package runnable outside its repository

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Add a compiled `methandle` bin to the alpha package, ship `playwright` and `tsx` as runtime dependencies, and use `.methandle/` for default local artifacts. Keep the package CLI-only and retain the narrow documented execution boundary.

**Rationale:** Source-checkout scripts are not the experience a first-time user will have. A disposable tarball install must expose the same CLI, load TypeScript journey modules, and make sensitive local artifacts recognizable and easy to ignore without changing the execution engine.

**Consequences:** Consumers need Node.js 22 or newer and a locally installed Chromium browser. The package supports `npx methandle check <journey> --base-url <url>` and actionable CLI errors, while HAR/result body redaction, upload, user-project CI integration, and a library API remain out of scope.

---

## D-035 - Keep cross-origin traffic outside the v0.1 sweep

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Treat cross-origin API traffic and CORS-dependent authentication bootstrap as compatibility evidence, not a reason to broaden first-party filtering or add a live fallback. A same-origin deterministic harness may be used for a representative experiment, but the current product boundary remains unchanged.

**Rationale:** A packaged CLI adoption probe verified a page-only login journey with zero in-scope dependencies. A separate authentication-bootstrap journey recorded cross-origin requests, then stopped at strict replay mismatch because the CORS/preflight and API traffic could not be reproduced from the fixture. This is an ordinary unsupported-boundary result, and treating it as fault-ready would weaken replay safety.

**Consequences:** The experiment makes no external finding or high-confidence precision claim. The evidence records setup friction, the replay mismatch, and the exact stop condition. No cross-origin dependency exception, CORS workaround, auth adapter, or application-specific oracle is added.

---

## D-036 - Validate the narrow same-origin contract before broadening it

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Run the packaged workflow against two deliberately simple, same-origin, deterministic applications before adding cross-origin support, replay compatibility work, or new fault/oracle behavior. Treat strict replay as a hard gate and count a complete sweep with zero findings as pipeline evidence, not as proof of oracle precision.

**Rationale:** Package adoption evidence showed that cross-origin auth/bootstrap traffic and a temporary same-origin harness can expose replay limitations before mutation. Umami showed that a sophisticated Next.js/RSC application can consume the replay investigation without producing a fault-ready baseline. The current product question is whether the narrower supported model provides end-to-end value at all.

**Consequences:** The first external applications must fit the existing page-only, same-origin, strict-HAR contract. If two such applications require application-specific replay changes, stop productization and reconsider native strict HAR replay as the foundation. If both complete full sweeps unchanged, continue validation without expanding the engine.

---

## D-037 - Keep synthetic-body-dependent external findings ambiguous

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** During external precision review, do not count a finding as a confirmed defect when the evidence materially depends on methandle's canonical synthetic HTTP 500 response body. Keep the current injector body and oracle implementation unchanged while collecting more evidence.

**Rationale:** M19 transcript and M20 Habit Casino both exposed frontend technical behavior after receiving `{"error":"Injected HTTP 500"}`, but the real backend failure payload is unknown. The frontend-generated exception can be a genuine error-handling risk without proving that the unchanged application would fail for its real service response. Inventra's abort page exception is a stronger body-independent evidence class.

**Consequences:** Synthetic-body-dependent findings are manually labeled **AMBIGUOUS**, not promoted to confirmed external precision. Body-independent evidence such as a new page exception after an abort may still be confirmed after direct reproduction. No response-body provenance subsystem, canonical-body change, or new oracle rule is added before another evidence-gated decision.

---

## D-038 - Continue toward OSS alpha without expanding the engine

**Status:** Accepted
**Date:** 2026-08-17

**Decision:** Treat the M20 evidence as sufficient to prepare an OSS alpha around the existing workflow, while keeping the replay, fault, and oracle engine frozen. Three unrelated applications completed full packaged sweeps, and a supplemental external probe produced one confirmed body-independent degraded-state defect with no observed high-confidence false positive.

**Rationale:** The product thesis now has evidence beyond the demo: packaged adoption, strict offline replay, automatic dependency-derived sweeps, explicit uncertainty for synthetic-body findings, and one independently reproduced external frontend failure. More engine breadth would obscure the trust question that the evidence now makes measurable.

**Consequences:** Alpha preparation may improve reproducible evidence presentation, setup documentation, and launch hygiene. It may not add a new fault, oracle, replay engine, synthetic HTTP 500 body, live fallback, or generalized configuration system without a new validation decision.

---

## D-039 - Release a bounded OSS alpha around the proven workflow

**Status:** Accepted

**Date:** 2026-08-17

**Decision:** Prepare `methandle@0.1.0-alpha.0` as a public, MIT-licensed npm package with a deliberately small tarball, a user-first README, and an explicit validation/safety boundary. Treat the package as an experimental local-first alpha rather than a production-ready precision oracle.

**Rationale:** M20 established three safe packaged full sweeps and one independently reproduced external defect. The next uncertainty is adoption and trust, not whether to add another fault or oracle. Public documentation must distinguish deterministic observation confidence from synthetic fault realism and must make replay mismatch a visible safety stop.

**Consequences:** The package is no longer private, but its execution engine remains frozen. `.methandle/` stays local and must not be uploaded. Synthetic-body-dependent HTTP 500 findings remain manually ambiguous, broad oracle precision remains unclaimed, and the next evidence gate is first-user repeat use rather than capability expansion.

---

## D-040 - Continue alpha after the 2026-08-18 competitor phase gate

**Status:** Accepted
**Date:** 2026-08-18

**Decision:** Proceed with the public alpha. `critical-api-finder` remains the closest competitor but does not provide verified replay, a degraded-UX oracle, or the dependency × fault matrix as the integrated workflow. Chaos Maker and `chaosbringer` remain generic adjacent tools, and no reviewed competitor implements most of the combined wedge.

**Rationale:** The existing competitive research supports a narrow distinction around automatic applicable planning, replay safety, confidence-aware degraded-UX evidence, and matrix presentation rather than low-level fault execution.

**Consequences:** Recheck competition before adding CI/PR-delta capability or beginning v1. Keep the alpha engine and product scope frozen while collecting first-user evidence.
