# M19 — First External Verified Sweeps

Date: 2026-08-17  
Package: local `methandle-0.0.0.tgz`, shasum `6ddd276420ddd560a712cc4f8d87b32fe7936e7d`  
Execution: two disposable npm consumers, no `npm link`, source import, or package-path shortcut

## Scope

This milestone tested the current narrow contract only: Chromium, exported `async journey(page)`, same-origin first-party fetch/XHR traffic, strict HAR replay, HTTP 500, abort, terminal matrix, and local artifacts. Only validation-side journey wrappers were added. Neither external application was changed.

## Results

| Measure | App 1: transcript | App 2: todo |
| --- | ---: | ---: |
| Repository | `neu-se/spring-26-fullstack` | `Fahad-BA/todo-tanstack` |
| Pinned commit | `b07458609d5e7d74a29dc12000e175c3895c883f` | `5955a6f781f5867bbbb7a41b696b5efbbd5aeb59` |
| Package install | PASS | PASS |
| External TypeScript journey | PASS | PASS |
| In-scope dependencies | 3 | 3 |
| Live baseline | PASS | PASS |
| Strict replay | VERIFIED | VERIFIED |
| Planned scenarios | 6 | 6 |
| Verified scenarios | 6 | 6 |
| Invalid scenarios | 0 | 0 |
| Replay mismatches | 0 | 0 |
| Findings | 3 | 0 |
| Confirmed defects | 0 | 0 |
| False positives | 0 | 0 |
| Ambiguous findings | 3 | 0 |

## App 1 — Transcript

Repository: `https://github.com/neu-se/spring-26-fullstack`  
Application setup: `npm ci`, `npm run build`, and the unchanged production Express server. The app serves the React/Vite build and API from one origin and stores data in an in-memory transcript database.  
Journey: authenticate, create student `Hank`, add grade `87` for `CS4530`, and view the transcript.  
Dependencies: `POST /api/addStudent`, `POST /api/addGrade`, and `POST /api/getTranscript`.

The packaged command was:

```text
npx methandle check ./transcript.journey.ts --base-url http://127.0.0.1:3010
```

It produced six verified scenarios and a normal two-column matrix. The diagnostic `replay` and `fault` commands were then run from the same consumer after the application server was stopped. Replay remained `VERIFIED`, all six fault scenarios remained verified, and port `3010` had no listener during those phases.

The three HTTP 500 cells reported `raw-technical-error-visible` with visible `Error: Injected HTTP 500` text. Screenshots confirmed that the application renders the injected response error in its feedback area. These are **ambiguous**, not confirmed external defects: the response body is methandle's synthetic HTTP 500 payload and does not establish how the real service would fail. The three abort cells rendered `TypeError: Failed to fetch` but produced no supported oracle finding and remain `NO FINDING`.

## App 2 — Todo PWA

Repository: `https://github.com/Fahad-BA/todo-tanstack`  
Application setup: `npm ci`, `npm run build`, and the unchanged Express server with a local embedded SQLite database. The disposable run supplied `PORT` and `TODO_PASSWORD` through the process environment; no application `.env` or source file was changed.  
Journey: log in, wait for the task screen, and create `M19 external task`.  
Dependencies: `POST /api/login`, `GET /api/todos`, and `POST /api/todos`.

The packaged command was:

```text
npx methandle check ./todo.journey.ts --base-url http://127.0.0.1:3011
```

It produced six verified `NO FINDING` scenarios and a normal two-column matrix. The application generates token and todo identifiers dynamically, but the unchanged strict HAR workflow replayed the recorded responses without a matcher, resolver, or live fallback. The diagnostic `replay` and `fault` commands were run after stopping the application server; replay remained `VERIFIED`, all six scenarios remained verified, and port `3011` had no listener during those phases. The runner's service-worker blocking kept the PWA service worker outside the experiment without an application change.

## Manual Review

Every App 1 finding was reviewed against its fault screenshot, clean fingerprint, fault fingerprint, injected request evidence, and visible text. All three were labeled ambiguous. App 2 generated no findings; its six cells remain `NO FINDING`, not `HEALTHY`.

No confirmed external defect is claimed. This milestone validates that a packaged methandle tarball can complete two external same-origin sweeps safely; it does not establish external oracle precision or satisfy the formal three-application real-finding gate.

Would run again: **yes**. The current replay model earned continued productization on these two applications without methandle-specific application changes.
