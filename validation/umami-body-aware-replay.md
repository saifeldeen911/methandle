# Umami Body-Aware Replay Validation

Date: 2026-08-17

## Result

**External replay: BASELINE_REPLAY_MISMATCH**

The fresh Umami clone and production build ran successfully. The updated recorder completed the login-to-Boards journey and produced a fresh body-aware HAR, but native strict replay still failed before the journey reached `/boards`. No fault scenario or oracle evaluation was attempted.

## Setup

- Repository: `umami-software/umami`
- Fresh clone: a sibling directory outside this repository
- Commit: `de474a1da915d4666768cad0af0bed5b3449d661`
- Journey: `validation/m11-umami-login.journey.ts`
- Database: existing local PostgreSQL container, healthy on `127.0.0.1:5432`
- Server: generated standalone production server, with `public` and `.next/static` copied into the standalone bundle
- Application source changes: `0`

## Recording

The live body-aware recording completed successfully. During live recording, the runner captures same-origin response bodies on a best-effort basis and patches only missing HAR entries with an exact method-plus-URL match after the context closes. It does not synthesize content, normalize queries, add a custom replay matcher, or fall back to the live server.

The recorded result was:

- final path: `/boards`;
- first-party dependencies: `12`;
- page errors: `0`;
- console errors: `1` existing `401` message;
- HAR entries: `71`;
- HAR entries still missing embedded bodies: `13`, including `10` RSC entries.

The original M12 artifacts were not modified.

## Strict Replay

Replay ran with the Umami server stopped and native `routeFromHAR({ notFound: 'abort' })`:

- replay status: `BASELINE_REPLAY_MISMATCH`;
- replay dependencies: `4`;
- unmatched request: dynamic Next.js/RSC `GET /websites`;
- final URL: `chrome-error://chromewebdata/`;
- journey failure: Next navigation to `/` failed with `net::ERR_FAILED`;
- backend requests: none possible because port `3000` was closed.

The failure is the dynamic Next.js/RSC request surface: replay generates a request that does not exactly match the recorded URL, and the relevant RSC body coverage is incomplete. A temporary narrow pathname-based RSC rewrite was also tried; it removed the unmatched request but React rejected the replayed RSC payload and the page remained at `/websites`. That workaround was removed and is not part of the product.

## Decision

Stop the external Umami track here. The evidence does not justify a generalized replay matcher or custom Next.js replay engine. Fault execution remains correctly gated because clean replay is not verified, and no external fault or oracle result is claimed.
