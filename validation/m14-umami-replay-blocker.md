# M14 External Replay Blocker Isolation - Umami

Date: 2026-08-16

## Result

**External replay blocker: ISOLATED**

M14 used the unchanged M12 artifacts and M11 journey to distinguish the two observed `GET /` surfaces. An artifact-only comparison was inconclusive because the M13 serialized result stores only the normalized unmatched path. One temporary direct strict replay probe then captured sanitized request metadata. It showed that the unmatched request was a queryless `GET /` with no exact HAR URL match, while the two `_rsc`-bearing `GET /` requests matched and returned status `200`.

No replay behavior was changed. No original fixture was changed. No fault scenario or oracle evaluation was attempted.

## Target and Artifacts

- Repository: `umami-software/umami`
- Pinned Umami commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Base URL: `http://localhost:3000`
- Journey: `validation/m11-umami-login.journey.ts`
- M12 baseline: `.failure-matrix/m12-umami-baseline.json`
- M12 HAR: `.failure-matrix/m12-umami-baseline.har`
- Prior replay result: `.failure-matrix/m13-umami-replay.json`

All artifacts remained local and Git-ignored. No raw URL, query value, header, cookie, credential, token, request body, or response body was printed.

| Artifact | M14 SHA-256 | Matches M13 |
| --- | --- | --- |
| M12 baseline JSON | `7e8bddc10544cb7baf85bac8173214edeba094ec88487c7e0d7c77cd9fed301` | yes |
| M12 HAR | `7de660c2c40862900d2e9916251ce4b794d8a9f8d21e02b5963bb7f4f6780237` | yes |
| M13 replay JSON | `45318d19243841e31981e02e09d872375c5f38779533d0e067fdadcc2eabed21` | yes |

## Isolation Method

The first step parsed only safe metadata from the existing M12 HAR and M13 result. It found:

- M13 serialized unmatched requests: `1`, normalized path `GET /`;
- raw unmatched URL in the M13 result: unavailable because `verifyReplay` serializes only normalized unmatched paths;
- M12 HAR `GET /` entries: `3`;
- all three recorded root URLs: same URL hash `dc524bec5778`;
- all three recorded root query parameter names: `_rsc`;
- all three recorded root statuses: `200`;
- all three recorded root entries: no embedded response body or file reference;
- the two serialized replay root requests: exact matches for the recorded root URL.

Because the raw unmatched request was not serialized, one temporary direct probe invoked the existing `loadJourney` and `runJourney` functions with the same journey, base URL, HAR path, `settleMs: 100`, and strict `routeFromHAR({ notFound: 'abort' })` behavior. The probe wrote no result artifact and made no product or fixture changes.

## Sanitized Probe Evidence

- Probe status: completed
- Probe observed requests: `21`
- Probe failed requests: `1`
- Probe root `GET /` requests: `3`
- Probe root final path: `/`
- Probe dependency count: `3`
- Probe page errors: `0`
- Probe console errors: `3`
- Probe meaningful visible-text lines: `0`
- Journey error present: yes

Root request observations:

| Request | Query parameter names | URL hash | Exact HAR URL match | Status | Failure |
| --- | --- | --- | --- | --- | --- |
| root request 1 | `_rsc` | `dc524bec5778` | yes | `200` | no |
| root request 2 | `_rsc` | `dc524bec5778` | yes | `200` | no |
| root request 3 | none | `f960fc983a2b` | no | `null` | yes |

Application isolation during the probe:

- Port `3000` listeners before: `0`;
- Port `3000` reachable observations during polling: `0`;
- Port `3000` listeners after: `0`;
- Application backend reachable: no;
- Live fallback possible: no.

## Conclusion

The concrete blocker is an exact URL miss for a queryless `GET /` navigation request. The existing HAR contains only the `_rsc`-bearing root URL variant. Native Playwright HAR replay matches the full URL and method, so `routeFromHAR({ notFound: 'abort' })` leaves the queryless request unmatched and failed.

The missing embedded bodies on the three matched `200` `_rsc` entries are a separate recorded-fixture defect. M14 does not claim that they independently caused the unmatched request. They remain relevant because the matched responses are empty and the replay fingerprint still diverges.

No broad query normalization, URL rewriting, custom matcher, body redaction, live fallback, or synthetic response was added. No safe repair was selected before deciding how to obtain a valid response for the exact queryless navigation without weakening strict replay.

## Change Audit

- Original M12 fixture modifications: `0`
- M13 replay result modifications: `0`
- Umami source modifications: `0`
- Failure Matrix product modifications: `0`
- Faults attempted: no
- Oracle attempted: no

## Next Evidence Gate

M15 should test one narrowly scoped exact-response repair for queryless `GET /`, using a disposable derived fixture or an equally narrow route experiment while preserving the original M12 HAR. It must not generalize query matching or use a live fallback, and fault execution remains gated on verified clean replay.
