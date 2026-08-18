# Validation Results

**Status:** OSS-alpha evidence summary
**Date:** 2026-08-17

This report describes what the current methandle workflow has demonstrated. It
does not claim broad oracle precision or production readiness.

## Controlled Demo

- Five seeded degraded-state behaviors were exercised.
- Four intended degraded states were detected.
- The optional recommendations failure was not labeled broken.
- Controlled high-confidence false positives: `0`.
- Strict replay remained reliable, and replay/fault execution made `0` backend API requests.

## External Full Sweeps

Each full sweep used the packaged CLI, an exported page-only journey, one live
baseline, strict replay verification, HTTP 500 and abort scenarios, and local
artifacts.

| Application | Dependencies | Planned | Verified | Findings | Manual classification |
| --- | ---: | ---: | ---: | ---: | --- |
| Transcript app | 3 | 6 | 6 | 3 | 3 ambiguous synthetic-body findings |
| Todo app | 3 | 6 | 6 | 0 | no findings |
| Habit Casino | 8 | 16 | 16 | 6 | 6 ambiguous synthetic-body findings |

All three full sweeps completed without invalid scenarios or replay
mismatches. Diagnostic replay and fault execution also remained verified with
the application server stopped. No live fallback was used.

## Confirmed External Defect

A supplemental Inventra probe verified the dashboard journey and found:

```text
GET /api/dashboard x ABORT
BROKEN / HIGH
new-uncaught-page-exception
Failed to fetch
```

An independent Playwright reproduction aborted the same request and observed
the uncaught `Failed to fetch` page error and persistent `Loading...` state.
The reproduction used no synthetic HTTP response body. This is a confirmed
external frontend degraded-state defect.

Inventra's two settings scenarios were marked `INVALID` because the journey
issued the same target request twice. They were not converted into findings.

## Precision Boundary

The nine HTTP 500 findings from the Transcript and Habit Casino sweeps remain
**AMBIGUOUS**. The current injector supplies a deterministic synthetic
`{"error":"Injected HTTP 500"}` body, and that response shape materially
influenced the observed frontend behavior. Those findings are useful resilience
risk signals, but they do not prove that the unchanged application would show
the same state for its real backend failure response.

Across the reviewed external findings:

- confirmed external false positives: `0` observed;
- confirmed external defects: `1`;
- broad oracle precision: **not claimed**.

`BROKEN / HIGH` therefore means high confidence in the observed state under the
injected scenario. It is not a guarantee about every real production payload.

## Unsupported Boundary

The ACDC notes application was screened through the packaged workflow. Its
clean journey changed the response for a repeated `GET /api/notes` request, so
strict replay returned `BASELINE_REPLAY_MISMATCH`. methandle stopped before
mutation, made no fault claim, and did not add a replay workaround.

This stop is expected safety behavior:

```text
cannot prove clean replay
-> stop
-> no fault sweep
-> no degraded-state claim
```

## Detailed Evidence

- [M19 external verified sweeps](../validation/m19-external-verified-sweeps.md)
- [M20 external precision validation](../validation/m20-external-precision.md)
- [Validation plan and kill criteria](./VALIDATION.md)
