# Development Playbook

## 1. Working style

Build vertical slices, not horizontal infrastructure layers.

Good:

```text
one demo journey
→ discover its dependencies
→ prove replay
→ mutate one request
→ observe one useful failure
```

Bad:

```text
build framework
→ adapter interfaces
→ plugin registry
→ generic event system
→ someday run a real journey
```

## 2. Branch/task discipline

One change should correspond to one current milestone outcome.

Examples:

- `baseline/request-capture`
- `baseline/path-normalization`
- `replay/clean-verification`
- `fault/http-500`
- `oracle/page-error`

Avoid broad tasks such as "build engine" or "finish architecture."

## 3. Dependency policy

Before adding a dependency:

- check whether Node/Playwright already provides the capability;
- prefer a small focused dependency to a framework;
- record a meaningful long-term dependency choice in `DECISIONS.md`;
- do not add a library merely to reduce ten lines of straightforward code.

## 4. Code organization

Keep pure logic separate from browser effects where it improves testability.

Good candidates for pure functions:

- URL normalization;
- first-party classification;
- dependency deduplication;
- fault applicability planning;
- baseline/fault observation comparison;
- oracle rules;
- serialization.

Browser execution should remain thin and explicit.

## 5. Testing pyramid for this project

### Unit tests

Use for deterministic logic:

- normalization;
- filtering;
- applicability;
- oracle rule inputs/outputs.

### Integration tests

Use for:

- Playwright route mutation;
- HAR/fixture replay behavior;
- artifact creation;
- result serialization.

### Demo E2E

Use the deliberately broken shop to validate the complete user-facing pipeline.

Do not make every test a slow browser test.

## 6. Error handling

Prefer explicit domain results to swallowed errors.

Examples:

- `BASELINE_FAILED`
- `BASELINE_REPLAY_MISMATCH`
- `UNSUPPORTED_STREAMING_DEPENDENCY`
- `SCENARIO_EXECUTION_ERROR`

A failed screenshot should not erase a valid captured finding.

A failed replay should stop classifications whose assumptions are invalid.

## 7. Logging/output

Terminal output should answer:

- what journey is running;
- what phase is running;
- how many dependencies were discovered;
- which scenario is being executed;
- whether replay is trusted;
- where artifacts were written.

Do not print noisy internal debug logs by default.

## 8. Performance

Correctness first.

Only after deterministic serial execution works:

- use bounded parallel browser contexts for fault scenarios;
- measure scenario runtime;
- avoid scenario combinations that do not apply.

Do not build checkpointing, distributed execution, caching databases, or cloud workers without measured need.

## 9. Security hygiene

Artifacts can contain sensitive network data.

- keep artifacts local by default;
- redact `authorization`, `cookie`, `set-cookie`, `proxy-authorization`, and `x-api-key` headers;
- recommend artifact directories in `.gitignore`;
- never upload automatically;
- avoid storing full bodies if a digest/structured subset is enough for the current feature.

## 10. Documentation maintenance

When behavior changes:

- update `PRODUCT.md` for product semantics;
- update `ARCHITECTURE.md` for durable architecture;
- update `VALIDATION.md` when evidence changes a gate;
- update `COMPETITIVE_GUARDRAILS.md` only after verified competitive research;
- record meaningful choices in `DECISIONS.md`;
- update `NEXT.md` only after its current exit criteria pass.

Do not duplicate the same rule into five documents. Link to the source of truth instead.
