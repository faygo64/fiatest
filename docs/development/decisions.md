# Architectural decision register

This register records decisions accepted for this repository. It is empty.

Technical Architecture Specification v0.3 (17 December 2026) lists decisions D1–D10 and a planned ADR sequence, ADR-001 through ADR-017, in section 22.2. Those are statements in the specification. They are summarised in `docs/architecture/technical-specification.md`. They are not entries in this register. Copy one here only when it is actually adopted, deferred, rejected, or superseded for this repository, with the context and consequences filled in.

Phase 0 constraints in `AGENTS.md` and `docs/development/phase-0.md` are the current working instructions. They are not decisions recorded below.

## Status values

| Status | Meaning |
| --- | --- |
| `proposed` | Written down for a decision that has not been accepted. |
| `accepted` | Adopted for this repository. |
| `deferred` | Explicitly postponed. The trigger that would reopen it is recorded. |
| `rejected` | Considered and not adopted. |
| `superseded` | Replaced by a later entry. The later id is recorded. |

## Template

Copy this block for each decision. Leave no field as a silent blank: write “none” or “not yet known” when that is the truth.

```markdown
## ADR-NNN: Title

- Status: proposed | accepted | deferred | rejected | superseded
- Date: YYYY-MM-DD
- Deciders:
- Sources: document, version, section

### Context

What problem forced a choice, and which constraints applied.

### Decision

What was decided, in the form that a later reader can implement or refuse.

### Alternatives considered

What else was examined, and why it was not chosen.

### Consequences

What becomes easier, what becomes harder, and what remains unresolved.

### Related

- Supersedes:
- Superseded by:
- Specification ADR, if this record corresponds to one named in v0.3 section 22.2:
- Follow-up:
```

## When to write an entry

Write an entry when a choice will bind later work and is not already fixed by the current phase instructions. For Phase 0, specification v0.3 says ADR-006 (model candidates, prompt and schema versions, and gates) is recorded before spike evaluation. That record belongs here when the gates are actually frozen. Do not create it in advance with guessed thresholds.

Do not record:

- a restatement of D1–D10 without a new repository decision
- a legal convention that a practising lawyer has not confirmed
- a parser, model, or library preference discovered while experimenting, unless it is accepted as binding
- an observation from a Phase 0 run (put that in the evaluation report)

## Log

No decisions recorded.
