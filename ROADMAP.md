# Roadmap — Evidence-Gated, Not Feature-Gated

This roadmap is a sequence of **validation gates**. It is not permission to implement later phases early.

The only active phase is the one named in `NEXT.md`.

## Phase 0 — Controlled demo

Build a small React shop with known degraded-state bugs and one clean Playwright checkout journey.

**Gate:** clean journey is deterministic and the seeded behaviors are manually reproducible.

## Phase 1 — Runtime dependency discovery

Observe the clean journey, filter noise, normalize paths, deduplicate dependencies, emit JSON/terminal inventory.

**Gate:** dependency inventory is correct and understandable.

## Phase 2 — Record and verify replay

Record the clean API traffic, replay it without relying on the live backend, and compare the replayed clean journey with the live baseline.

**Gate:** replay reliably reproduces the clean journey. On mismatch, the tool fails clearly instead of continuing.

## Phase 3 — One dependency, one fault

Mutate one known dependency, initially `POST /api/checkout → 500`, while replaying everything else.

Capture screenshot, page errors, console errors, visible text, final URL, and trace.

**Gate:** manual inspection makes the value of the experiment obvious.

## Phase 4 — Dependency sweep with HTTP 500

Generate one 500 scenario per applicable first-party dependency.

This intentionally reaches roughly the foundation provided by `critical-api-finder`.

**Gate:** scenarios are deterministic and state-safe.

## Phase 5 — Applicable fault matrix

Add only:

- abort;
- fixed delay;
- conservative empty success response where semantically safe.

Generate dependency × applicable-fault results.

**Gate:** matrix execution remains interpretable; useless combinations are not generated.

## Phase 6 — High-confidence oracle

Implement a few deterministic rules:

1. new uncaught page exception;
2. failed mutation + strong success signal;
3. blocking permanent loading state;
4. clearly visible raw technical error if precision is acceptable.

Add `HEALTHY / HANDLED / BROKEN / REVIEW` and independent confidence.

**Gate:** controlled validation in `docs/VALIDATION.md` meets the precision bar.

## Early compatibility spike - Milestone 10

Before adding delay, run the current discover -> record -> verify replay -> HTTP 500 plus abort sweep against one unrelated open-source React/Next Playwright journey without application-specific Failure Matrix modifications or expectations.

Measure setup friction, replay blockers, dependency/scenario counts, command durations using existing shell timing, findings, false positives, and unsupported behavior. Do not add duration instrumentation for this probe.

**Gate:** this is diagnostic evidence only. It should reveal whether the current replay and journey contract can survive first contact with an unrelated application; it does not replace the controlled kill-bar evaluation or formal external validation.

**M10 result:** The Umami probe stopped before discovery because its existing Playwright Test wrappers did not export the current `journey(page)` contract, and the pinned specs also contained stale route and selector expectations. No baseline, replay, or fault result was produced. The next narrow step is to isolate journey adoption, not to add delay or a generalized replay adapter.

## Milestone 11 - external journey-module adoption

Use the same pinned Umami checkout to answer one question: can a currently valid real application flow be expressed as a small exported `journey(page)` module without changing Umami or Failure Matrix execution? The experiment must use browser interactions only, prohibit request-fixture/direct API setup, and stop after clean discovery.

**M11 result:** The answer was yes. A 9-statement validation-only wrapper logged in through the current UI, navigated from `/websites` to `/boards`, passed cleanly, and produced an exact 12-dependency first-party inventory. No HAR, replay, fault, oracle, or generic Playwright-spec adapter work was added. See [`validation/m11-umami-journey-adoption.md`](./validation/m11-umami-journey-adoption.md).

## Milestone 12 - external clean HAR recording

Use the same pinned Umami checkout and M11 page-only journey to record one clean baseline through the existing `record` command. Keep the HAR and baseline local, inspect only safe metadata, and stop before replay or faults.

**M12 result:** The unchanged command passed the journey, ended at `/boards`, wrote a `71`-entry HAR and baseline JSON, and covered all `12` filtered first-party dependencies by method and observed URL. The existing redactor scrubbed encountered `authorization` header values. The HAR still contains login credential fields/values and a response token-like field because body redaction is not implemented; it is acceptable only as a local untracked artifact. See [`validation/m12-umami-har-recording.md`](./validation/m12-umami-har-recording.md).

## Milestone 13 - external strict replay verification

Use the exact M12 local baseline and HAR with the M11 page-only journey. Stop before fault execution if strict replay does not reproduce the clean journey.

**M13 result:** Strict replay was attempted once while port `3000` remained unreachable. The result was `BASELINE_REPLAY_MISMATCH` with CLI exit `1`: one normalized `GET /` request was unmatched, the journey failed at a `waitForURL` assertion, the replay ended at `/`, and the replay inventory contained `3` dependencies instead of `12`. Both authentication POST requests replayed; the evidence points to a Next.js/RSC `GET /` matching surface with `_rsc` query metadata and missing embedded response bodies, without isolating either as independently causal. No fixture, Umami source, or Failure Matrix execution code changed, and no fault or oracle phase ran. Full evidence is in [`validation/m13-umami-strict-replay.md`](./validation/m13-umami-strict-replay.md).

**Next evidence gate:** M14 must isolate only the smallest evidence-backed `GET /` Next.js/RSC replay blocker. Do not add generalized replay matching, URL rewriting, body redaction, or live fallback before that concrete blocker is confirmed.

## Milestone 14 - isolate the external replay blocker

Use the exact M12 artifacts and the M11 journey. Distinguish strict URL lookup failure from missing response content without changing the original fixture or running faults.

**M14 result:** Artifact-only inspection was inconclusive because the M13 result retained only normalized unmatched paths. One temporary direct strict replay probe showed two `_rsc`-bearing `GET /` requests matching the HAR's status-200 entries, followed by one queryless `GET /` request with no exact HAR URL match, status `null`, and a request failure. All three recorded root entries had status `200` and no embedded response body. The concrete blocker is therefore the missing exact queryless `GET /` URL variant; missing bodies remain a separate fixture risk. The backend stayed unreachable, and no fixture, Umami source, Failure Matrix code, fault, or oracle phase changed. Full evidence is in [`validation/m14-umami-replay-blocker.md`](./validation/m14-umami-replay-blocker.md).

**Next evidence gate:** M15 may test one narrowly scoped exact-response repair for queryless `GET /` using a disposable derived fixture or equally narrow route experiment. Preserve the original M12 HAR, do not generalize query matching, and do not run faults until clean replay verifies.

## Milestone 15 - exact queryless navigation repair probe

Test only one exact route for the missing queryless `GET /`, preserving strict HAR replay for every other request and preserving the original M12 HAR.

**M15 result:** The exact route fulfilled one queryless `GET /` using the existing root status and content type with an empty body. This removed the unmatched request, but clean replay still failed: the journey ended at `/`, dependencies were `3` instead of `12`, and meaningful visible text was `0` instead of `11`. The empty recorded `_rsc` bodies remain an external fixture limitation, but no synthetic body or broader replay behavior was added. Full evidence is in [`validation/m15-umami-exact-repair.md`](./validation/m15-umami-exact-repair.md).

**Next gate:** This replay-loop decision is closed by the body-aware result below. Do not begin another replay repair implicitly.

## External replay closure — body-aware recording

Retain the general body-aware HAR correctness improvement: during live recording, capture same-origin response bodies on a best-effort basis and fill only missing native HAR entries with an exact method-plus-URL match. Do not synthesize content, normalize queries, add a custom replay matcher, or fall back to the live server.

**Result:** A fresh clone of the pinned Umami checkout completed the live login-to-Boards journey at `/boards`, discovered `12` first-party dependencies, and produced `71` HAR entries. Native strict replay still mismatched at a dynamic Next.js/RSC `GET /websites` request. A narrow pathname-based rewrite was rejected by React when it parsed the replayed RSC payload, so the workaround was removed. No fault scenario or oracle evaluation ran.

This closes the external Umami track for the spike. The evidence does not justify a generalized Next.js replay engine, and it is compatibility evidence only: formal external validation remains unproven. At that point the controlled 4-of-5 bar was also still open; Milestone 17 later closes that controlled gate below. The next direction is the productization milestone below, not another implicit Umami replay repair or fault run. See [`validation/umami-body-aware-replay.md`](./validation/umami-body-aware-replay.md).

## Productization milestone — methandle check

The proven local/demo engine is now composed behind one high-level command:

```bash
npm run check -- demo/tests/checkout.journey.ts --base-url http://127.0.0.1:4173
```

`runCheck` records exactly one live baseline, writes `.methandle/baseline.json`, passes that in-memory baseline directly to `runFaultSweep`, and writes the complete sweep to `.methandle/check.json`. `runFaultSweep` remains the only replay gate; a mismatch skips fault execution and never falls back to live traffic. Existing `discover`, `record`, `replay`, and `fault` commands remain diagnostic entry points.

The supported boundary is deliberately explicit: Chromium; an exported `async journey(page)` module; same-origin/first-party fetch/XHR JSON/text dependencies; deterministic strict-HAR-replayable journeys; HTTP 500 and abort; the current four deterministic rules; terminal Failure Matrix output; and local JSON/HAR/screenshot artifacts. The `methandle` alpha package is CLI-only, and its local artifacts use `.methandle/`.

HAR and result artifacts may contain credentials, tokens, personal data, and response bodies. Default artifacts remain local under `.methandle/` and must not be committed or uploaded. Body redaction is not implemented. Unsupported replay cases include arbitrary Playwright specs, unverified journeys, dynamic RSC response reconstruction, WebSocket/SSE/service-worker traffic, multiple browsers, AI verdicts, and live fallback.

This milestone added no 401/403, empty payload, fixed delay, redirect-loop, verdict, HTML, config, server-lifecycle, user-project CI, AI, generalized/new replay, or plugin/provider capability. The controlled demo now meets the 4-of-5 kill bar, but formal external validation and broad high-confidence performance remain unclaimed.

## Phase 7 — External package dogfooding (M18 complete)

Freeze fault and oracle expansion after the controlled permanent-loading result. Use the current `methandle check` workflow on simple deterministic-replayable apps and improve package setup, journey-module adoption, artifact handling, and replay diagnostics without adding endpoint-specific expectations.

**Controlled result:** the demo produced four findings across ten verified scenarios. Cases A/B/D/E were identified; recommendations HTTP 500 remained `NO FINDING`; the result met the 4-of-5 threshold with no high-confidence false positive in the controlled matrix; evidence was understandable; strict demo replay remained reliable; and replay/fault execution made zero backend API requests. This does not establish external validation or broad high-confidence performance.

**Deferred:** `401/403`, empty payloads, fixed delay faults, redirect-loop detection, HTML, CI, AI, generalized/new replay engines, and additional fault/oracle classes.

**Gate:** a first-time Playwright user can run the existing check against a simple non-demo journey without weakening the replay safety boundary, and the workflow is useful enough to run again.

**M18 result:** A local alpha tarball installed into a disposable consumer, the compiled `methandle` bin loaded TypeScript journeys outside the repository, and an unsupported authenticated journey stopped at replay mismatch before fault execution. This validates package adoption and safety diagnostics, but produces no external finding and does not satisfy the later three-application validation gate. Private application details and artifacts are intentionally omitted from the public tree.

## Phase 8 — First external verified sweeps

Run the packaged `methandle check` workflow against two deliberately simple, non-demo, same-origin deterministic applications. Require at least two discovered dependencies, a live baseline, strict replay verification, HTTP 500 and abort execution, complete scenario accounting, a normal matrix, and manual finding labels. Keep cross-origin support, replay changes, new faults, new oracle rules, HTML, CI, and live fallback deferred.

**M19 result:** Two pinned non-demo applications completed packaged sweeps: each discovered `3` dependencies, verified `6/6` HTTP 500/abort scenarios, rendered a normal matrix, and passed server-stopped diagnostic replay/fault runs. App 1 produced three ambiguous synthetic-body findings; App 2 produced zero findings. No application or product engine changes were made. Full evidence is in [`validation/m19-external-verified-sweeps.md`](./validation/m19-external-verified-sweeps.md).

**Kill condition:** if two deliberately simple applications cannot complete strict replay without application-specific replay changes, stop productization and reconsider strict HAR replay as the foundation. This condition did not trigger.

**M20 result:** The pinned `signalnine/habit-casino` application completed the third full packaged sweep with `8` dependencies, `16/16` verified HTTP 500/abort scenarios, strict replay `VERIFIED`, server-stopped diagnostic replay/fault execution, and zero backend requests during replay/faults. Six HTTP 500 page-exception findings were manually labeled ambiguous because the synthetic injector body materially shaped the errors. A supplemental Inventra dashboard abort probe independently confirmed the first body-independent external frontend defect; its duplicate settings requests correctly produced two `INVALID` cells. Full evidence is in [`validation/m20-external-precision.md`](./validation/m20-external-precision.md).

**Next gate:** prepare the smallest evidence-backed OSS alpha without expanding the fault, oracle, or replay engine. Synthetic-body-dependent findings remain ambiguous and broad precision remains unclaimed.

## Phase 9 — Static HTML matrix

Build the local report around the matrix as the primary artifact.

Each cell should expose evidence and link to Playwright trace rather than recreating Playwright's debugger.

**Gate:** a developer can understand why a scenario was classified without opening source code first.

## Phase 10 — Controlled kill-bar evaluation (complete)

The Milestone 17 controlled demo evaluation identified Cases A/B/D/E, preserved `NO FINDING` for graceful recommendations degradation, met the 4-of-5 threshold, had no high-confidence false positive in the controlled matrix, produced understandable evidence, and retained reliable strict demo replay. This is not formal external validation or broad high-confidence evidence.

**Gate:** met for the controlled demo; continue only through the external validation objectives above.

## Phase 11 — External validation

Run important journeys in three unrelated open-source React/Next applications with existing Playwright coverage where possible.

Manually verify every high-confidence finding.

The earlier one-application compatibility spike is not part of this three-application validation claim and cannot satisfy this gate by itself.

**Gate:** at least one legitimate degraded-state bug is confirmed in an external project, and the report explains it usefully.

## Phase 12 — Public alpha

Only after the validation gates above:

- prepare the `methandle` package/CLI for public release;
- clean the README;
- publish an alpha package;
- provide one minimal integration example;
- publish the demo report as evidence;
- ask real Playwright users to try one important journey.

**Gate:** at least one external developer wants to run it again on another journey.

**M21 readiness result:** The `0.1.0-alpha.0` package candidate now has public
metadata, an MIT license, an intentional tarball allowlist, a user-first
README, explicit artifact/support boundaries, and a concise validation report.
The exact packed candidate passed disposable-consumer rehearsal. Publication
and first-user repeat-use evidence remain the next release actions.

## Phase 13 — CI/PR delta

Add result comparison and PR-facing output only after local use has value.

The key feature is:

> "What new degraded states did this change introduce?"

Not a generic resilience score.

## Phase 14 — Possible v1 directions

Only based on demand:

- 401/403/429;
- GraphQL operation awareness;
- explicit failure expectations;
- better DOM-region comparison;
- richer visual evidence;
- optional AI explanation for `REVIEW` states;
- more browsers;
- integration with existing fault engines.

No item here is promised.
