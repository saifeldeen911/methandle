# AGENTS.md — Project Operating Contract

This file is the operating contract for Codex, Cursor, Claude Code, contributors, and future maintainers.

## 1. Mission

Build a focused Playwright companion for **failure-state coverage of known frontend journeys**.

The core workflow is:

```text
trusted journey
→ discover runtime dependencies
→ record and verify replay
→ mutate one applicable dependency at a time
→ observe degraded UI
→ classify with evidence + explicit uncertainty
→ render dependency × fault matrix
```

If a task does not materially improve this workflow or validate whether it is useful, it is probably out of scope.

## 2. Mandatory read order before coding

Read, in order:

1. `NEXT.md`
2. `docs/PRODUCT.md`
3. `docs/ARCHITECTURE.md`
4. `docs/VALIDATION.md`
5. `docs/COMPETITIVE_GUARDRAILS.md`
6. `docs/DECISIONS.md`

Read `docs/RESEARCH.md` when a task touches product positioning, competition, new fault engines, AI, replay strategy, or a major scope decision.

Do not infer the roadmap from old comments, TODOs, or abandoned code if these files say otherwise.

## 3. Current product boundaries

Do **not** turn this project into any of the following unless the product direction is explicitly changed after validation:

- generic frontend chaos engineering;
- a rich fault DSL;
- autonomous site crawling;
- an AI testing agent;
- test generation;
- a browser automation framework;
- a Playwright replacement;
- server-side chaos infrastructure;
- WebSocket/SSE chaos platform;
- a cloud dashboard;
- user accounts or billing;
- a monorepo of speculative packages;
- an MCP server;
- a plugin framework;
- distributed workers;
- a database-backed result service.

Adjacent tools already cover large parts of those spaces. See `docs/COMPETITIVE_GUARDRAILS.md`.

## 4. v0.1 engineering constraints

Use:

- TypeScript;
- Node.js;
- Playwright;
- one package;
- one CLI;
- Chromium first;
- local filesystem artifacts;
- native Playwright route/HAR/trace primitives where practical.

Do not add a backend framework to the product itself.

Do not add Docker as a requirement.

Do not introduce a dependency-injection container, provider architecture, event bus, queue, persistence layer, or generalized adapter system unless a real second implementation requires it.

### Rule of two

Do not abstract a concept for hypothetical future use. Extract an abstraction only when at least **two real current call sites** need the same behavior and the abstraction makes the code simpler.

## 5. AI-specific anti-overengineering rules

AI coding tools tend to create architecture faster than evidence. Counteract that deliberately.

Before adding a new module, service, package, interface hierarchy, dependency, or design pattern, answer:

1. What current milestone requires this?
2. What concrete failure occurs without it?
3. Is this capability already provided by Playwright or a small existing dependency?
4. Does this make the current validation experiment easier to understand?
5. Can it be deleted without changing the product thesis?

If answers 1 or 2 are weak, do not add it.

Never implement future roadmap items merely because they are easy for an AI to generate.

## 6. Competitive anti-drift check

Before implementing a substantial feature, classify it:

### A — core wedge

Directly improves one of:

- automatic dependency inventory;
- applicable dependency × fault planning;
- deterministic replay verification/safety;
- degraded-UX oracle precision and confidence;
- matrix/report evidence;
- later, regression delta.

Proceed if required by the current milestone.

### B — commodity plumbing

Examples: request interception, HAR replay, screenshots, traces, standard fault injection.

Use the smallest available implementation. Do not attempt to win here.

### C — adjacent-tool territory

Examples: autonomous crawling, generalized chaos DSLs, V8 coverage-guided exploration, server-fault frameworks, AI exploration agents.

Do not build unless a validated core use case cannot work without it. Prefer integration later.

### D — unrelated expansion

Reject or record in backlog.

## 7. Oracle rules

The oracle is the product's highest-risk component.

Principles:

- deterministic first;
- compare fault state against clean baseline;
- high precision beats high recall;
- expose confidence;
- prefer `REVIEW` over an unjustified `BROKEN`;
- an LLM is not an authoritative v0.1 CI oracle.

High-confidence candidates for v0.1:

- new uncaught page exception;
- failed mutation followed by a strong success signal;
- permanent blocking loading state;
- clearly visible raw technical error.

Do not casually upgrade heuristic visual/DOM differences to high-confidence failures.

## 8. Replay safety rules

Default model:

```text
1 live baseline
→ verify recorded replay
→ N replay-based fault scenarios
```

If clean replay does not reproduce the journey, stop the fault sweep with a clear replay-mismatch result.

Never silently fall back to live reruns for unsafe mutation-heavy scenarios.

Recorded fixtures may contain secrets or personal data. Redact common sensitive headers and keep artifacts local by default.

## 9. Long-running process commands

When a validation command starts a development server, preview server, watcher, or other long-running process:

- never run it in the foreground with an unbounded tool timeout;
- launch it detached/backgrounded with stdout and stderr redirected to local logs;
- return immediately after a bounded health/readiness check rather than waiting for process completion;
- retain the process ID only so the process can be stopped explicitly after dependent work;
- use a separate command for status checks, test execution, and shutdown.

This prevents a server command from blocking the agent from continuing the validation workflow.

## 10. Testing expectations

Every core behavior must have a deterministic test where practical.

At minimum, test:

- first-party filtering;
- URL normalization;
- dependency deduplication;
- fault applicability planning;
- route matching;
- baseline-vs-fault observation diffing;
- oracle rules independently;
- result serialization.

Use the demo application for end-to-end validation of the complete pipeline.

Do not replace deterministic unit/integration tests with snapshots of huge JSON structures.

## 11. Definition of done for a task

A task is done when:

- it satisfies the current milestone in `NEXT.md`;
- tests cover the important behavior;
- no unrelated scope was added;
- documentation affected by the change is updated;
- `NEXT.md` is updated only when its exit criteria are actually met;
- a meaningful product/architecture decision is recorded in `docs/DECISIONS.md`.

## 12. When to stop and reconsider

Do not solve around evidence that invalidates the project.

If work reveals that:

- the oracle requires extensive per-endpoint configuration;
- high-confidence false positives remain frequent;
- replay is unreliable for ordinary target apps;
- another maintained tool now provides the exact workflow well;
- the matrix is too slow/noisy to want to run twice;

record the evidence and evaluate the kill conditions in `docs/VALIDATION.md` and `docs/COMPETITIVE_GUARDRAILS.md`.

The goal is not to preserve the project at all costs. The goal is to discover whether this product deserves to exist.
