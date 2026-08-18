# M12 External HAR Recording - Umami

Date: 2026-08-16

## Result

**External HAR recording: SUCCESS**

The adopted Umami `journey(page)` completed once through the existing `record` command. The clean journey passed, ended at `/boards`, wrote the requested baseline JSON and embedded HAR, and required no Umami or Failure Matrix execution change.

This is recording evidence only. Replay was not attempted, and no fault or oracle phase was started.

## Target and Setup

- Repository: `umami-software/umami`
- Pinned commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Base URL: `http://localhost:3000`
- Journey: `validation/m11-umami-login.journey.ts`
- Setup: existing built Umami checkout, local PostgreSQL-backed environment from M10/M11, seeded local account or credentials supplied through `UMAMI_USER` and `UMAMI_PASSWORD`, and `pnpm start`.
- Application source modifications: `0`
- Failure Matrix execution modifications: `0`

The application heartbeat returned HTTP `200` before recording. Credentials were not printed or copied into this evidence.

## Recording Command

```text
npm run record -- validation/m11-umami-login.journey.ts --base-url http://localhost:3000 --output .failure-matrix/m12-umami-baseline.json --har .failure-matrix/m12-umami-baseline.har
```

## Clean Outcome

- Command result: exit `0`
- Journey result: `PASS`
- Final URL: `http://localhost:3000/boards`
- Page errors: `0`
- Filtered baseline dependencies: `12`
- HAR entries: `71`
- HAR artifact size: `7,942,364` bytes
- Baseline JSON size: `12,323` bytes

The HAR contains more entries than the filtered dependency count because it includes repeated requests, assets, documents, and framework traffic. Every filtered dependency had at least one matching HAR entry by method and observed URL.

## Dependency Coverage

`Resource type(s)` and `Observed count` come from the baseline JSON. `Matching HAR entries` uses exact request method plus each baseline observed URL. No raw URLs, query values, headers, bodies, cookies, or response content are included here.

| Dependency | Resource type(s) | Observed count | Observed status(es) | Matching HAR entries | POST body present | Replay risk category |
| --- | --- | ---: | --- | ---: | --- | --- |
| `POST /api/auth/verify` | `fetch` | 2 | `401`, `200` | 2 | yes | authentication transition |
| `POST /api/auth/login` | `fetch` | 1 | `200` | 1 | yes | credential request body |
| `GET /` | `fetch` | 3 | `200` | 3 | not-applicable | Next.js/RSC navigation; missing response body |
| `GET /websites` | `fetch` | 2 | `200` | 2 | not-applicable | Next.js/RSC navigation |
| `GET /api/config` | `fetch` | 2 | `200` | 2 | not-applicable | missing response body |
| `GET /api/2fa/status` | `fetch` | 2 | `null`, `200` | 2 | not-applicable | missing response body |
| `GET /api/users/:uuid/websites` | `fetch` | 1 | `200` | 1 | not-applicable | dynamic UUID path |
| `GET /dashboard` | `fetch` | 2 | `200` | 2 | not-applicable | Next.js/RSC navigation; missing response body |
| `GET /boards` | `fetch` | 3 | `200` | 3 | not-applicable | Next.js/RSC navigation; missing response body |
| `GET /links` | `fetch` | 2 | `200` | 2 | not-applicable | Next.js/RSC navigation; missing response body |
| `GET /pixels` | `fetch` | 2 | `200` | 2 | not-applicable | Next.js/RSC navigation; missing response body |
| `GET /api/boards` | `fetch` | 1 | `200` | 1 | not-applicable | none observed |

The non-API paths `/`, `/websites`, `/dashboard`, `/boards`, `/links`, and `/pixels` were all observed as `fetch` dependencies, not document requests. They are same-origin Next.js/RSC navigation traffic under the current filtering behavior.

## HAR Metadata

Request method counts:

```text
GET:  68
POST: 3
```

Response status counts:

```text
200: 67
401: 1
-1:   3
```

The `-1` values are recorded HAR metadata for three entries; M12 did not inject or execute an abort fault.

Body and content counts:

- Entries with POST bodies: `3`
- Entries with embedded response bodies: `55`
- Entries missing embedded response bodies: `16`
- Filtered-dependency entries missing embedded response bodies: `13`

Response content types:

```text
text/html; charset=utf-8:       2
font/woff2:                     2
text/css; charset=UTF-8:        8
application/javascript; charset=UTF-8: 33
application/json:               8
text/x-component:               14
x-unknown:                      3
text/javascript:                1
```

## Sensitivity Inspection

The existing recorder's header redaction ran before the HAR was left as the final artifact.

- Sensitive header name encountered: `authorization` on requests.
- Sensitive header values: all observed values were `[REDACTED]`.
- Sensitive response header names: none observed.
- HAR request/response cookie objects outside redacted headers: none observed.
- Cookie values outside redacted headers: no.
- Rotating cookie values: not observed.
- Login request body fields: `username`, `password`.
- Actual credential values present in the login body: yes.
- Request-body token-like fields: none observed.
- Response-body token-like field/category: `token`.
- Body-level redaction: absent; no body-redaction implementation was added in M12.

The HAR and baseline remain sensitive local artifacts even though they are ignored by Git. They must not be committed, uploaded, or copied into issue reports. The local seeded-account capture is acceptable for a later local-only replay experiment, not for sharing as a sanitized fixture.

## Dynamic and Replay Risks

- Timestamp-like data was present in HAR metadata and embedded application data.
- UUID-like data was present, including a dynamic UUID path for `GET /api/users/:uuid/websites`.
- Nonce-like values: not observed.
- CSRF-like values: not observed.
- Dynamic query values were present through the `_rsc` query parameter.
- Next.js/RSC headers were present: `rsc`, `next-router-prefetch`, `next-router-segment-prefetch`, `next-router-state-tree`, and `next-url`.
- Authentication had both unauthenticated and authenticated verification observations (`401` and `200`), so replay must reproduce the transition without a live fallback.
- Thirteen filtered-dependency entries lacked embedded response bodies and require inspection during replay verification.
- Exact POST body matching remains a risk for the authentication requests.

## Stopping Point

- Replay attempted: `no`
- Faults attempted: `no`
- Oracle attempted: `no`
- Application source modifications: `0`
- Failure Matrix execution modifications: `0`

## M12 Verdict and Next Gate

M12 proves that the adopted Umami page-only journey can produce a complete, inspectable HAR baseline through the unchanged `record` command. Local artifact handling is safe only under the existing local-first rule: the fixture is ignored and remains on the machine, while body-level credentials and a response token remain persisted.

**Recommended M13:** strict external replay verification only. Compare the live baseline with a strict replay of this exact fixture, and stop before any fault execution. Do not add replay normalization or body redaction before replay produces evidence that either is necessary.

This result does not constitute formal three-application validation or the controlled 4-of-5 kill bar.
