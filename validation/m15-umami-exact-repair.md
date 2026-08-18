# M15 External Exact Replay Repair - Umami

Date: 2026-08-16

## Result

**External replay: EXACT_ROUTE_REPAIR_NOT_SUFFICIENT**

M15 tested one narrowly scoped exact route for the missing queryless `GET /` request. The route was fulfilled from the existing root HAR metadata with status `200`, content type `text/x-component`, and an empty body because the M12 fixture contains no embedded body for that response. The route removed the unmatched request, but the journey still did not reproduce the M12 baseline.

This was an isolation probe, not a product change. The original M12 HAR and M13 result were not modified. No broader matcher, URL normalization, live fallback, fault scenario, or oracle evaluation was attempted.

## Target and Artifacts

- Repository: `umami-software/umami`
- Pinned Umami commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Base URL: `http://localhost:3000`
- Journey: `validation/m11-umami-login.journey.ts`
- M12 baseline: `.failure-matrix/m12-umami-baseline.json`
- M12 HAR: `.failure-matrix/m12-umami-baseline.har`
- M13 result: `.failure-matrix/m13-umami-replay.json`

| Artifact | M15 SHA-256 | Unchanged from M14 |
| --- | --- | --- |
| M12 baseline JSON | `7e8bddc10544cb7baf85bac8173214edeba094ec88487c7e0d7c77cd9fed301` | yes |
| M12 HAR | `7de660c2c40862900d2e9916251ce4b794d8a9f8d21e02b5963bb7f4f6780237` | yes |
| M13 replay JSON | `45318d19243841e31981e02e09d872375c5f38779533d0e067fdadcc2eabed21` | yes |

All artifacts remained local, ignored, untracked, and unstaged. Raw URLs, query values, headers, cookies, credentials, tokens, request bodies, and response bodies were not printed.

## Repair Probe

The probe registered one exact route for `GET http://localhost:3000/` only. It fulfilled exactly one request using:

- response status: `200` from an existing M12 root entry;
- response content type: `text/x-component` from that entry;
- response body: empty, because no recorded root body exists;
- all other requests: existing HAR replay with `notFound: 'abort'`;
- live fallback: impossible.

The temporary validation probe was deleted after execution. No result artifact was written.

## Sanitized Outcome

- Probe status: completed
- Exact route injection count: `1`
- Unmatched requests: `0`
- Expected final path: `/boards`
- Probe final path: `/`
- Expected dependencies: `12`
- Probe dependencies: `3`
- Journey error present: yes
- Expected page errors: `0`
- Probe page errors: `0`
- Expected console errors: `1`
- Probe console errors: `3`
- Expected meaningful visible-text lines: `11`
- Probe meaningful visible-text lines: `0`
- Fingerprint mismatch categories: `final-url`, `dependency-inventory`, `console-errors`, `visible-text`

Root request observations after the narrow repair:

| Request | Query parameter names | URL hash | Status | Failure |
| --- | --- | --- | --- | --- |
| root request 1 | `_rsc` | `dc524bec5778` | `200` | no |
| root request 2 | `_rsc` | `dc524bec5778` | `200` | no |
| repaired queryless root request | none | `f960fc983a2b` | `200` | no |

The repair changed the infrastructure symptom from one unmatched request to zero unmatched requests, but it did not restore the journey or fingerprint.

## Isolation and Change Audit

- Port `3000` listeners before: `0`;
- Port `3000` reachable observations during polling: `0`;
- Port `3000` listeners after: `0`;
- Application backend reachable: no;
- Original M12 fixture modifications: `0`;
- M13 result modifications: `0`;
- Umami source modifications: `0`;
- Failure Matrix product modifications: `0`;
- Faults attempted: no;
- Oracle attempted: no.

## Conclusion

The exact queryless URL miss was real and necessary, but supplying an empty response for that URL was not sufficient to reproduce the journey. The remaining evidence is that the recorded `_rsc` responses lack bodies and the replay still diverges after the unmatched request is removed. M15 does not justify synthesizing an application response body or adding broader replay behavior.

The next action should be a product/validation decision: either begin hardening the already-proven local/demo tool while documenting this external fixture limitation, or explicitly authorize one separate body-source experiment. No additional replay loop should start implicitly.
