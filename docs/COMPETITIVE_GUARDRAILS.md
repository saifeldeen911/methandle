# Competitive Guardrails — How Not to Drift Into an Existing Product

This file is intentionally restrictive.

## 1. Why it exists

Most low-level mechanisms needed by this project are already available elsewhere.

The project will become useless if it spends its effort reproducing adjacent tooling instead of proving its remaining wedge.

## 2. Commodity/adjacent capabilities already available

### Playwright

Already provides the browser primitives:

- journey execution;
- request observation and routing;
- abort/fulfill;
- HAR record/replay;
- traces;
- screenshots;
- browser contexts;
- workers;
- console/page-error observation.

Do not compete with Playwright.

### `critical-api-finder`

Already validates this foundation:

```text
existing Playwright journey
→ discover runtime API patterns
→ normalize them
→ force each endpoint to HTTP 500
→ rerun journey
→ record whether the existing test failed
```

Therefore automatic discovery + per-endpoint 500 alone is **not a product**.

### Chaos Maker / `@chaos-maker/playwright`

Already covers broad frontend fault injection across multiple browser-testing frameworks, including richer network/stream/WebSocket/SSE fault territory and deterministic/replay/reporting features.

Do not build a richer generic chaos engine.

### `chaosbringer`

This is the most important strategic threat.

It already covers a wide adjacent surface including:

- Playwright chaos execution;
- network/runtime/lifecycle faults;
- scripted and explored journeys;
- invariants;
- HAR replay;
- action replay/minimization;
- V8 coverage-guided exploration;
- optional AI-assisted discovery;
- verified recipes;
- server-side fault injection and browser/server correlation;
- regression investigation;
- load/scenario execution;
- CI/artifacts.

Do not attempt to win by building crawling, AI exploration, coverage-guided action selection, server chaos, generic invariants, or generalized replay infrastructure.

### Broad AI testing platforms

Tools such as TestSprite target autonomous/broad testing.

Do not turn this project into a general AI QA agent.

## 3. Remaining wedge

The project should continue only if it is materially better at this exact integrated workflow:

> **known journey + automatic runtime dependency inventory + verified safe replay + automatic applicable per-dependency fault sweep + confidence-aware degraded-UX oracle + dependency × fault matrix + later regression delta**

The matrix and oracle are not decoration. They are the reason the project exists.

## 4. Feature admission test

Before building a non-trivial feature, answer all of these:

1. Which part of the remaining wedge does this improve?
2. Is it necessary for the **current** milestone in `NEXT.md`?
3. Is this already a first-class capability in Playwright, Chaos Maker, `chaosbringer`, or another maintained tool?
4. If yes, can we use/integrate that capability rather than reproduce it?
5. Does the feature improve oracle precision, replay trust, useful coverage, evidence, or adoption?
6. Does it increase runtime/complexity enough to make developers less likely to run the tool?

If the feature does not clearly survive this test, do not implement it.

## 5. Explicit no-build list until validation

Do not build:

- generic chaos DSL;
- packet/network emulation platform;
- autonomous crawler;
- AI web agent;
- V8 coverage-guided exploration;
- server-side fault framework;
- WebSocket/SSE chaos suite;
- general invariant framework;
- hosted dashboard;
- distributed execution;
- multi-framework adapters;
- test-generation platform;
- generic API fuzzer.

These may be good projects. They are not this project's wedge.

## 6. When to re-check competitors

Do not obsessively monitor competitors every day. Re-check at phase gates where the result could change investment:

- before public alpha/npm release;
- before building CI/PR delta;
- before starting a v1 expansion;
- whenever a user points to a tool that appears to do the same workflow.

On each check, answer:

```text
Can competitor X now:
[ ] take an existing trusted journey
[ ] automatically inventory runtime dependencies
[ ] automatically plan/sweep applicable faults per dependency
[ ] replay safely/deterministically
[ ] automatically classify degraded UX with uncertainty
[ ] render a dependency × fault coverage matrix
[ ] compare matrix regressions across changes
```

If a maintained competitor answers yes to most of these **and does it well**, reassess before writing more code.

## 7. Pivot logic

If the exact workflow becomes commoditized, possible pivots must be based on observed user pain, not imagination.

Examples of evidence-driven pivot questions:

- Is the oracle itself valuable as a library used by other chaos/test engines?
- Is failure-state coverage useful as a Playwright reporter/plugin rather than standalone CLI?
- Is the dependency/fault planning layer valuable to existing testing tools?
- Is PR regression delta the actual repeated pain users care about?

Do not pre-build these pivots.

## 8. Competition is not the only kill signal

Even if nobody copies the exact workflow, stop if users do not care.

A technically unique matrix that developers do not want to run is still a failed product.
