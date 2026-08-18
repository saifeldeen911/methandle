# Validation Plan and Kill Criteria

This file exists to stop the project from becoming an impressive implementation of an unproven idea.

## 1. What must be proven

The key question is **not** whether Playwright can inject failures. That is already known.

The key question is:

> Can the tool automatically find meaningful degraded frontend states with little endpoint-specific configuration, understandable evidence, and very few high-confidence false positives?

## 2. Controlled demo

Create one checkout journey with deliberately planted cases.

### Case A — permanent loading

```text
GET /api/cart → HTTP 500
UI → spinner blocks meaningful content indefinitely
```

Expected: `BROKEN`, high confidence for the seeded semantic `aria-busy` signal.

### Case B — raw technical error

```text
GET /api/profile → 500
UI → raw JSON / implementation error shown to user
```

Expected: `BROKEN`, high confidence.

### Case C — graceful optional degradation

```text
GET /api/recommendations → 500
UI → recommendations disappear
checkout remains usable
```

Expected: `HEALTHY` or `REVIEW`.

The tool must not confidently call this broken without product knowledge.

### Case D — false mutation success

```text
POST /api/checkout → 500
UI → success message / success navigation / durable success state
```

Expected: `BROKEN`, high confidence.

### Case E — uncaught frontend crash

```text
GET /api/address → abort
UI → uncaught page exception
```

Expected: `BROKEN`, high confidence.

Note: Cases A (permanent loading) and E (uncaught crash) are seeded in the demo. Case E is classified by the pure baseline-diff `new-uncaught-page-exception` rule for `GET /api/address x abort`. Case A is now classified by the pure `persistent-loading-after-failure` rule using the existing `GET /api/cart × HTTP 500` scenario; no delay fault was added.

## 3. Prototype kill bar

The `methandle` working name and local productization are not validation evidence. Before adding AI or hosted infrastructure, run the controlled cases.

Continue only if:

- at least 4 of 5 cases are usefully identified/classified;
- there is no more than 1 high-confidence false positive;
- every high-confidence finding has evidence a developer can understand;
- replay reproduces the clean baseline reliably for the demo;
- the full experiment feels useful enough to run a second time.

These are project validation criteria, not industry benchmarks.

If the tool cannot reach this bar on a controlled app, **do not compensate by adding an LLM or more configuration.** Stop or pivot.

### Controlled result — Milestone 17

The controlled demo produced `4` findings across `10` verified scenarios. Cases A, B, D, and E were identified: persistent cart loading, profile raw technical error, checkout false success, and the address abort page exception. Case C, recommendations HTTP 500, remained `NO FINDING` and was not falsely labeled `BROKEN`. The result met the `4-of-5` controlled threshold, had no high-confidence false positive in the controlled matrix, and exposed understandable evidence including the injected failure, semantic loading source/text, and the bounded `1000 ms` observation window. Strict demo replay remained reliable and replay/fault execution made `0` backend API requests.

This is controlled-demo evidence only. It does not establish formal external validation, the high-confidence policy on a non-demo application, or broad high-confidence performance. Fault and oracle expansion is frozen while formal external validation continues.

## 4. Replay validation

Replay itself is a gate.

For each target application:

```text
live baseline
vs
clean replay baseline
```

Compare at least:

- original Playwright outcome;
- final URL;
- critical journey steps;
- major visible UI state;
- unexpected page errors.

A replay mismatch should invalidate the sweep instead of lowering confidence silently.

Track failure reasons so the team learns which apps are unsupported.

## 5. Oracle validation

For each oracle rule track:

- true positive;
- false positive;
- true negative when meaningful;
- ambiguous/review result;
- evidence used.

For `persistent-loading-after-failure`, persistence means a semantic source/text signal is present at the post-journey sample and in the second sample after the bounded internal observation window, then absent from the clean baseline's persistent set. The rule is gated to verified HTTP failure, exact-one injection, and a fault fingerprint. Status-only signals remain medium confidence; sampling failures and journey errors are not oracle evidence.

Do not optimize for maximum recall.

A rule that fires rarely but is trusted is more valuable than a noisy rule that catches everything.

### High-confidence policy

A rule earns high-confidence status only after it behaves correctly on the controlled demo **and** at least one non-demo application or representative fixture.

## 6. External compatibility and validation

### First compatibility spike

Milestone 10 is an early feasibility probe against one unrelated open-source React/Next application and one reproducible Playwright journey. Attempt the current discover -> record -> verify replay -> HTTP 500 plus abort sweep without application-specific Failure Matrix modifications or expectations.

Record:

- setup and journey-adaptation friction;
- replay status and blockers;
- discovered dependency and generated/executed scenario counts;
- setup and command/sweep durations measured manually or with existing shell timing;
- findings, manual assessment, and false positives;
- unsupported behavior and any application-specific changes that would have been required.

Do not add product duration instrumentation for this probe. A replay mismatch or journey-contract blocker is evidence, not permission to fall back to unsafe live sweeps.

This one-application spike does **not** constitute formal external validation, satisfy the controlled 4-of-5 kill bar, or establish the high-confidence policy on its own. Its purpose is to expose replay and adoption blockers before adding delay.

### M10 observed result

The first probe selected Umami at commit `de474a1da915d4666768cad0af0bed5b3449d661`. Its existing login and website specs did not establish a clean journey at that commit, and passing a spec directly to the current CLI failed because the module registers `test.describe()` instead of exporting the required `journey(page)` function. The website helpers also use Playwright's request fixture for live API calls outside the page. The run stopped before discovery, recording, replay, and fault mutation; this is a journey-adoption blocker, not a replay mismatch or oracle result. See `validation/m10-umami-compatibility.md` for the complete evidence.

### M11 observed result

M11 isolated the contract without adapting the stale Umami specs. A validation-only module at `validation/m11-umami-login.journey.ts` exports `async journey(page)`, logs in through the rendered form, waits for the authenticated `/websites` screen, clicks the rendered `Boards` navigation item, and waits for `/boards`. It uses only `Page` behavior and environment/default credentials; it uses no request fixture, direct application API setup, Playwright Test registration, generalized adapter, replay change, or live fallback.

The clean journey passed and Failure Matrix discovered exactly these `12` normalized first-party dependencies:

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

The wrapper required `9` executable journey statements. Authentication/setup requires the existing local PostgreSQL-backed Umami checkout, its seeded `admin` / `umami` account or `UMAMI_USER` / `UMAMI_PASSWORD`, and a running Umami server. No Umami source or Failure Matrix execution code was changed. The first `getByTestId` attempt exposed that the product runner does not inherit Umami's `data-test` test-id configuration; direct locators against the current `data-test` attributes resolved that wrapper-only friction.

M11 stopped after discovery. HAR recording, replay verification, fault scenarios, oracle assessment, and formal external validation were not attempted. Full evidence is in `validation/m11-umami-journey-adoption.md`.

### M12 observed result

M12 ran the same Umami checkout and `validation/m11-umami-login.journey.ts` through the unchanged `record` command. The clean journey passed, ended at `/boards`, and produced the requested local baseline JSON plus an embedded HAR with `71` entries. All `12` filtered first-party dependencies had matching HAR traffic by method and observed URL; the non-API paths were observed as `fetch` Next.js/RSC navigation dependencies rather than document requests.

Metadata-only HAR inspection found `68` GET entries, `3` POST entries, `67` status `200`, `1` status `401`, `3` status `-1`, `55` embedded response bodies, and `16` entries without embedded response bodies. The existing redactor replaced encountered `authorization` header values with `[REDACTED]`. The login POST body still contained `username` and `password` fields with actual credential values, and an embedded response contained a token-like `token` field; body-level redaction remains unimplemented. `_rsc` query values, Next.js/RSC headers, a UUID path, an authentication transition, and missing dependency response bodies were recorded as replay risks.

The artifacts are acceptable only as local, ignored, unshared fixtures for the next replay experiment. Replay, faults, oracle assessment, and formal external validation were not attempted. M13 is therefore strict external replay verification only and must stop before fault execution. Full evidence is in `validation/m12-umami-har-recording.md`.

### M13 observed result

M13 ran exactly one strict replay of the unchanged M12 HAR against the M11 journey while the Umami application server was unreachable. The CLI exited `1` after `5.051s` with `BASELINE_REPLAY_MISMATCH`. Port `3000` had no listener before or after the run and a shell-only poll observed no reachable listener during it, so no live application response or fallback was possible.

The replay ended at `/` instead of `/boards`, failed at a `waitForURL` assertion, and recorded one unmatched normalized request: `GET /`. The expected dependency inventory had `12` keys; replay had `3`. Expected and replay page-error counts were both `0`. Console-error counts were `1` and `3`; meaningful visible-text line counts were `11` and `0`. Both authentication POST requests replayed with their recorded statuses, so this result does not establish an exact POST-body mismatch.

The evidence-backed blocker surface is strict matching of a Next.js/RSC `GET /` navigation. Three same-method/same-path HAR entries used `_rsc` query metadata and lacked embedded response bodies. The run does not isolate query matching from missing response bodies as the causal blocker. No replay normalization, body redaction, custom matcher, fixture change, Umami source change, live fallback, fault scenario, or oracle evaluation was introduced. M14 should isolate this one blocker before any external mutation experiment. Full evidence is in `validation/m13-umami-strict-replay.md`.

### M14 observed result

M14 first compared safe artifact metadata, then ran one temporary direct strict replay probe using the unchanged M12 HAR and M11 journey. The M13 result did not retain the raw URL for its normalized unmatched `GET /`, so the artifact-only step could not distinguish the candidate causes. The direct probe did.

Two root `GET` requests matched the same recorded `_rsc` URL and returned status `200`. A third root request had no query parameter, no exact HAR URL match, status `null`, and a captured request failure. All three recorded root entries had status `200` and no embedded response body. The concrete blocker is therefore a missing exact queryless `GET /` URL variant. Missing response bodies remain a separate fixture risk on matched responses, not the established cause of the unmatched request.

The Umami backend remained unreachable before, during, and after the probe. The original M12 artifacts, M13 result, Umami source, and Failure Matrix product code were unchanged. No replay repair, fault scenario, or oracle evaluation was attempted. M15 may test one exact-response repair for queryless `GET /` using a disposable derived fixture or equally narrow route experiment; generalized query matching and live fallback remain prohibited. Full evidence is in `validation/m14-umami-replay-blocker.md`.

### M15 observed result

M15 tested one exact route for the queryless `GET /` request. The route fulfilled exactly one request with the existing root status `200`, content type `text/x-component`, and an empty body because the M12 HAR contains no embedded root body. All other requests stayed on strict HAR replay with `notFound: 'abort'`.

The repair removed the unmatched request, but it did not restore clean replay. The journey still ended at `/` instead of `/boards`; dependencies remained `3` instead of `12`; meaningful visible-text lines remained `0` instead of `11`; and console errors remained `3` instead of `1`. Page-error counts remained `0`. The M12 baseline, HAR, M13 result, Umami source, and Failure Matrix product code were unchanged. No fault scenario or oracle evaluation was attempted.

M15 therefore establishes that the missing exact URL was necessary but that an empty exact response is insufficient. The remaining body condition cannot be safely repaired by inventing content from the current fixture. The body-aware closure result below resolves the replay-loop decision without changing the original fixture. Full evidence is in `validation/m15-umami-exact-repair.md`.

### Body-aware replay closure result

A fresh clone of the pinned Umami checkout was built and run with the M11 page-only journey. The live journey passed and ended at `/boards`; it discovered `12` first-party dependencies and recorded `71` HAR entries. The recorder's body-aware correctness change is intentionally general: it captures same-origin response bodies on a best-effort basis and fills only missing native HAR entries with an exact method-plus-URL match after recording. It does not synthesize content, normalize queries, add a custom replay matcher, or fall back to the live server.

Native strict replay with the Umami backend unreachable still produced `BASELINE_REPLAY_MISMATCH` at a dynamic Next.js/RSC `GET /websites` request. A narrow pathname-based RSC rewrite removed the unmatched request, but React rejected the replayed RSC payload and the journey still did not verify. The workaround was removed. No fault scenario or oracle evaluation was run.

This closes the external Umami track for the spike. The evidence does not justify a generalized Next.js replay engine, and no external fault finding or product usefulness claim is made. This remains compatibility evidence only: it is not formal external validation and does not show that the controlled 4-of-5 kill bar passed. The proven local/demo pipeline is the appropriate base for future productization; revisit the external replay limitation only through a separately justified evidence gate. Full evidence is in `validation/umami-body-aware-replay.md`.

### Interim external verified-sweep gate

The next validation experiment is intentionally narrower than formal three-application validation. Use two deliberately simple, non-demo applications that fit the current boundary: same-origin frontend and API traffic, stable deterministic responses, an exported page-only journey, and no OAuth, split frontend/API origins, Next.js/RSC, WebSockets, or SSE.

For each application, consume methandle from a local tarball in a disposable consumer and run the packaged `check` command. Require:

- at least two in-scope dependencies;
- a completed live baseline;
- strict replay `VERIFIED` before any mutation;
- HTTP 500 and abort scenarios with every planned scenario accounted for;
- a normal terminal matrix and complete local artifacts;
- no live fallback and no application-specific Failure Matrix, fault, oracle, or replay changes;
- manual review of every finding as confirmed defect, false positive, or ambiguous;
- no-finding cells preserved as `NO FINDING`.

Zero findings still pass this pipeline gate if the complete external sweep executes correctly. They do not establish external oracle precision or a high-confidence policy claim.

**Interim replay kill condition:** if two deliberately simple, same-origin, deterministic applications cannot complete strict replay without application-specific replay changes, stop productization and reconsider strict HAR replay as the product foundation. Conversely, two complete sweeps without methandle-specific app changes earn continued productization. This gate does not replace the later three-application external validation or the requirement for a confirmed external bug.

### M19 observed result

M19 completed the interim gate. The pinned `neu-se/spring-26-fullstack` transcript application and `Fahad-BA/todo-tanstack` Todo application each ran from the local tarball in a disposable consumer. Each discovered `3` dependencies, completed a live baseline, verified strict replay, executed `6` scenarios (`HTTP 500` and `ABORT` for each dependency), and produced `6/6` verified scenarios with no invalid or replay-mismatch results. Diagnostic replay and fault runs also passed with the application server stopped.

The transcript app produced three `raw-technical-error-visible` findings showing methandle's synthetic `Error: Injected HTTP 500` payload. Manual review labeled all three **ambiguous**, not confirmed defects, because the synthetic response body does not establish the real service's failure body. Its abort cells and all six Todo cells remained `NO FINDING`. No confirmed external defect or external precision claim is made. Full evidence is in [`validation/m19-external-verified-sweeps.md`](../validation/m19-external-verified-sweeps.md).

### M20 observed result

M20 completed the formal third full sweep with the pinned `signalnine/habit-casino` application. The packaged tarball installed into a disposable consumer, the page-only journey discovered `8` dependencies, and the unchanged workflow completed `16/16` verified scenarios: one HTTP 500 and one abort per dependency, `0` invalid, `0` replay mismatch, and `0` backend requests during the sweep. Clean strict replay was `VERIFIED`; diagnostic replay and fault execution also remained verified with the application server stopped.

Habit Casino produced six `new-uncaught-page-exception` findings for HTTP 500 scenarios. The exceptions were client-generated array-operation errors (`e.map is not a function`, `n.map is not a function`, `e.reduce is not a function`, `n.find is not a function`, `n is not iterable`, and `e is not iterable`), but all six were manually labeled **ambiguous** because the injector supplied `{"error":"Injected HTTP 500"}` where the clean application supplied arrays. They do not count as confirmed external defects. The registration/stats HTTP 500 cells and all abort cells remained `NO FINDING`.

A supplemental pinned Inventra dashboard probe discovered `GET /api/dashboard` and `GET /api/settings`, verified clean replay, and produced one verified `GET /api/dashboard x abort` `new-uncaught-page-exception` finding. A direct Playwright reproduction confirmed `Failed to fetch` and a persistent `Loading...` surface from the frontend's uncaught fetch rejection, without any synthetic response body. This finding is **confirmed**. Inventra's two identical `/api/settings` requests correctly made its two settings scenarios `INVALID`; they were not counted as findings.

The M19 transcript, M19 Todo, and M20 Habit Casino results complete the three-app full-sweep pipeline. The supplemental Inventra result supplies the first confirmed external degraded-state defect. Across all reviewed findings, no false positive was observed. Full evidence, including the ACDC replay-screening result and the synthetic-body classification table, is in [`validation/m20-external-precision.md`](../validation/m20-external-precision.md).

### Formal external validation

After the controlled demo passes:

1. choose 3 unrelated open-source React/Next applications;
2. prefer apps with existing Playwright tests;
3. select one important reproducible journey from each;
4. do not modify the application's failure handling before the experiment;
5. run the matrix;
6. manually reproduce every high-confidence finding;
7. record whether the behavior is a real bug, intentional behavior, or false positive.

The strongest evidence is:

```text
tool reports a degraded-state bug
→ manual reproduction confirms it
→ upstream maintainer accepts issue/fix or independently agrees it is a bug
```

One legitimate external bug is more valuable than another large feature.

### Formal gate result - M20

The formal gate is met for continued OSS-alpha preparation: three unrelated
applications completed full packaged sweeps, strict replay remained a hard safety
gate, one external defect was confirmed independently of the synthetic HTTP 500
body, and no high-confidence false positive was observed. This does not establish
broad oracle precision. Findings materially shaped by the injector body remain
ambiguous until a separate evidence-backed policy or oracle change is justified.

The concise public-facing version of this evidence is in
[`VALIDATION-RESULTS.md`](./VALIDATION-RESULTS.md).

## 7. User validation

After an external bug is found, ask a small number of Playwright users to run the tool on one important journey.

The questions that matter:

- Did the matrix reveal anything you had not already tested?
- Did you trust the high-confidence findings?
- Was the evidence enough to debug the problem?
- Was setup cheaper than writing the resilience tests manually?
- Would you run it on another journey?
- Which scenario felt useless or noisy?

The strongest early success signal is **repeat use**, not stars.

## 8. Hard kill conditions

Stop or materially pivot if any of these become true:

1. A maintained competitor implements the same known-journey → automatic dependency sweep → degraded-UX matrix workflow well.
2. The five-case demo cannot reach useful precision without lots of hand-authored expectations.
3. High-confidence false positives remain common.
4. Replay is unreliable for ordinary target React/Next apps.
5. Several representative external apps produce no useful findings.
6. Developers consistently prefer explicit resilience tests over generated matrix findings.
7. Useful classification requires an expensive LLM call for every state.
8. Typical journeys require so many browser runs that local/PR use becomes impractical.

## 9. Evidence log

When a validation experiment runs, record:

```text
Date:
Repo/app:
Journey:
Dependencies discovered:
Scenarios executed:
Replay status:
High-confidence broken findings:
Review findings:
Confirmed bugs:
False positives:
Unsupported behavior:
Would run again? yes/no
Notes:
```

Store experiment summaries in a future `validation/` directory only when actual experiments exist.
