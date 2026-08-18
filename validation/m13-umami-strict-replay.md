# M13 External Strict Replay - Umami

Date: 2026-08-16

## Result

**External replay: BASELINE_REPLAY_MISMATCH**

The existing M12 fixture did not reproduce the adopted M11 journey under one strict Playwright HAR replay. The run stopped at replay verification. No live fallback, fault scenario, or oracle evaluation was attempted.

## Target and Artifacts

- Repository: `umami-software/umami`
- Pinned Umami commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Base URL: `http://localhost:3000`
- Journey: `validation/m11-umami-login.journey.ts`
- M12 baseline: `.failure-matrix/m12-umami-baseline.json`
- M12 HAR: `.failure-matrix/m12-umami-baseline.har`
- M13 result: `.failure-matrix/m13-umami-replay.json`

Both M12 artifacts existed before replay, were Git-ignored, were not tracked, and were not staged. Raw artifact contents were not printed or copied into this evidence.

| Artifact | Pre-replay SHA-256 | Post-replay SHA-256 | Unchanged |
| --- | --- | --- | --- |
| M12 baseline JSON | `7e8bddc10544cb7baf85bac8173214edeba094ec88487c7e0d7c77cd9fed301` | `7e8bddc10544cb7baf85bac8173214edeba094ec88487c7e0d7c77cd9fed301` | yes |
| M12 HAR | `7de660c2c40862900d2e9916251ce4b794d8a9f8d21e02b5963bb7f4f6780237` | `7de660c2c40862900d2e9916251ce4b794d8a9f8d21e02b5963bb7f4f6780237` | yes |

The M12 metadata remained `12` baseline dependencies and `71` HAR entries. The new M13 result is also Git-ignored and was not staged.

## Replay Execution

Sanitized command:

```text
npm run replay -- validation/m11-umami-login.journey.ts --base-url http://localhost:3000 --baseline .failure-matrix/m12-umami-baseline.json --har .failure-matrix/m12-umami-baseline.har --output .failure-matrix/m13-umami-replay.json
```

- Replay attempted: yes
- Replay mode: strict native Playwright HAR replay with `routeFromHAR({ notFound: 'abort' })`
- CLI exit code: `1`
- Shell-measured duration: `5.051s`
- Replay status: `BASELINE_REPLAY_MISMATCH`
- Fault scenarios attempted: no
- Oracle attempted: no

## Application Isolation

No process was listening on port `3000` before replay, so there was no Umami application process to stop. No unrelated process was killed. A shell-only port poll ran during the command and observed zero reachable listeners; the post-replay and post-inspection listener counts were also zero.

- Port 3000 listeners before: `0`
- Port 3000 reachable observations during polling: `0`
- Port 3000 listeners after: `0`
- Application backend reachable: no
- Live fallback possible: no

The Umami checkout remained at the pinned commit. Its unrelated pre-existing `src/tracker/index.d.ts` change was not modified, reverted, staged, or committed. Credential values were not printed or recorded.

## Sanitized Comparison

- Expected final URL path: `/boards`
- Replay final URL path: `/`
- Expected dependencies: `12`
- Replay dependencies: `3`
- Unmatched requests: `1`
- Unmatched requests by method and normalized path: `GET /`
- Journey assertion: failed at a `waitForURL` assertion
- Expected page errors: `0`
- Replay page errors: `0`
- Expected console errors: `1`
- Replay console errors: `3`
- Expected meaningful visible-text lines: `11`
- Replay meaningful visible-text lines: `0`
- Fingerprint mismatch categories: `final-url`, `dependency-inventory`, `console-errors`, `visible-text`
- Sanitized replay reason categories: journey assertion failure, unmatched request, final URL, dependency inventory, console errors, visible text

Expected normalized dependency keys:

```text
POST /api/auth/verify
POST /api/auth/login
GET /
GET /websites
GET /api/config
GET /api/2fa/status
GET /api/users/:uuid/websites
GET /dashboard
GET /boards
GET /links
GET /pixels
GET /api/boards
```

Replay normalized dependency keys:

```text
POST /api/auth/verify
POST /api/auth/login
GET /
```

Both authentication POST requests replayed with their recorded `401` and `200` statuses. This does not provide evidence of an exact POST-body mismatch. The unmatched request was a normalized `GET /`; three same-method/same-path HAR entries existed, and their query metadata used `_rsc` without exposing any query values. Those three entries also lacked embedded response bodies.

## Blocker Classification

The smallest evidence-backed blocker is a strict Next.js/RSC navigation replay mismatch around `GET /`. `_rsc` query matching and missing embedded response bodies are both observed on the relevant HAR entries, but this run does not isolate which surface caused the mismatch.

- Likely blocker: strict `_rsc`-bearing Next.js/RSC navigation matching
- Also observed: missing embedded response bodies for the three `GET /` HAR entries
- Exact POST-body mismatch: not established; both authentication POSTs replayed
- Authentication/cookie transition: authentication verification and login responses replayed; not established as the unmatched surface
- Dynamic UUID: not reached by the replay; not established as the blocker
- Redacted response-header behavior: no evidence establishing it as the blocker
- Visible-text nondeterminism: replay text was empty after the failed journey; not isolated as an independent cause

No replay normalization, URL rewriting, query stripping, body redaction, custom matcher, cookie handling, or fixture change was attempted.

## Change Audit

- Fixture modifications: `0`
- Umami source modifications: `0`
- Failure Matrix execution modifications: `0`
- Live fallback: none
- Faults attempted: no
- Oracle attempted: no

## Final M13 Verdict

**BASELINE_REPLAY_MISMATCH.** Strict replay did not verify the external journey, so the fault sweep remains correctly unattempted. M14 should isolate only the smallest evidence-backed `GET /` Next.js/RSC replay blocker; it should not introduce a generalized replay system or proceed to external mutation until strict replay verifies.
