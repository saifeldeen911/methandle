# Launch and Adoption Plan

The project should become public only after it has evidence worth showing.

## 1. What "make it live" means first

For this project, the first useful public form is **open-source local developer tooling**, not a SaaS product.

Initial distribution target:

```text
GitHub repository
+ npm package/CLI
+ local static report
+ small example app
+ reproducible real bug evidence
```

No hosted backend is required.

## 2. Do not launch before evidence

Do not optimize for:

- landing page;
- logo;
- product hunt;
- pricing;
- accounts;
- cloud dashboard;
- telemetry pipeline;
- broad social launch.

First earn one strong story:

> "We extracted one trusted browser flow into a small `journey(page)` module, the tool automatically exercised its dependency failures, and it found this real degraded-state bug."

## 3. Public-alpha gate

Before public alpha, require:

- controlled demo meets validation kill bar;
- replay is reliable on the demo;
- at least one external real bug is confirmed;
- report makes the bug easy to understand;
- setup is documented from zero to first matrix;
- package/CLI has a non-conflicting name;
- artifact security warnings/redaction defaults are documented.

M20 satisfies the evidence portion of this gate: three unrelated packaged full
sweeps completed safely, one external degraded-state defect was independently
confirmed, and no high-confidence false positive was observed. M21 is the
release-readiness pass around that evidence, not an execution expansion.

M21 release checks:

- README leads with install, one journey module, `check`, and the matrix;
- synthetic HTTP 500 body provenance, `NO FINDING`, and replay-stop semantics are explicit;
- the public validation summary includes both positive and negative evidence;
- `npm pack --dry-run` shows only the deliberate CLI/runtime payload, README, and license;
- a disposable consumer installs the exact candidate tarball and runs the packaged CLI;
- `.methandle/` is ignored, local-only, and not presented as a CI artifact.

## 4. Repository presentation

At alpha, README should show:

1. one-sentence value proposition;
2. one 15–30 second terminal/report example;
3. dependency × fault matrix screenshot/GIF;
4. minimal install/use flow;
5. one real bug case study;
6. explicit limitations;
7. why this is not generic chaos engineering;
8. link to architecture and validation docs.

The report itself should do most of the selling.

## 5. npm strategy

Do not choose a name until the prototype earns release.

Before publishing:

- verify npm/package-name availability;
- verify GitHub name discoverability;
- avoid names colliding with established developer packages;
- start as an alpha/prerelease if the interface is still moving.

The `methandle` name was checked against the npm registry during M21 and was
not registered at that time. Re-run the check immediately before publication.
Keep the package files allowlist intentionally small and inspect it with
`npm pack --dry-run`.

Keep one package until real integration pressure demands more.

## 6. CI for the project itself

The repository now has one small Node 22 workflow for release hygiene. It runs:

- typecheck;
- the clean runtime package build;
- package inspection;
- unit/integration tests;
- the deterministic demo E2E.

This is CI for the repository, not the future product feature that comments on
users' pull requests. User-project CI integration remains deferred.

## 7. First users

Target developers who already use Playwright and have important API-heavy journeys.

Ask each early user to test **one** journey, not their whole application.

Best initial prompts:

- checkout;
- login restoration;
- order creation;
- onboarding submission;
- important dashboard load.

## 8. Feedback loop

For each user run, capture:

- setup friction;
- replay failures;
- scenario count;
- true bugs found;
- false positives;
- `REVIEW` usefulness;
- time from finding to understanding;
- whether they would run another journey.

Prioritize changes that improve:

1. trust;
2. setup simplicity;
3. useful bug yield;
4. evidence quality;
5. runtime.

Do not prioritize breadth before those.

## 9. What could make it better after validation

Only after repeated use, likely high-value directions are:

- better fault applicability planning so the matrix stays small;
- better high-confidence oracle precision;
- explicit user expectations that increase certainty without creating boilerplate;
- PR delta showing new/resolved degraded states;
- better unsupported/replay diagnostics;
- optional AI explanation for ambiguous `REVIEW` cases;
- adapters to existing fault engines instead of reimplementing them.

## 10. Commercialization rule

Do not build a company-shaped architecture until adoption shows a company-shaped problem.

Potential paid value could eventually be collaboration/history/policy/CI scale, but none of that should be assumed now.

OSS usefulness comes first.
