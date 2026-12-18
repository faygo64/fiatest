# AGENTS.md

Persistent instructions for coding agents working in this repository.

This file is repository guidance. If it conflicts with a source PDF on a product or architecture fact, the PDF wins. If it conflicts with a later entry in `docs/development/decisions.md`, the decision record wins for that decision only.

## Project

Fia is an AI-native workflow layer for legal practice. Lawyers keep matter facts, chronology, issues, authorities, deadlines, notes and drafts as persistent structured state. Agents read that state and propose changes. A lawyer keeps or undoes each change. Legal conventions for a jurisdiction, forum and document type are loaded with the task and checked on the draft.

The first market is New Zealand employment law. Sole practitioners and small firms lead. Other New Zealand practice areas come later. Australia comes after New Zealand gates are met.

Fia sits beside the practice-management, accounting and email systems a firm already uses. Document import and export is the interoperability boundary.

## Authoritative sources

Read these before implementing or changing product behaviour.

| Document | Path | Status |
| --- | --- | --- |
| Business Plan Revision 2, 13 December 2026 | `docs/product/Project_Fia_Business_Plan_Rev2.pdf` | Concept and commercial strategy. Supersedes the working draft of 1 November 2026. Assumptions require validation. |
| Technical Architecture Specification v0.3, 17 December 2026 | `docs/architecture/Project_Fia_Technical_Architecture_Specification_v0.3.pdf` | Proposed architecture, subject to technical validation. Supersedes v0.2 (9 November 2026). v0.1 was 8 November 2026. |
| Business-plan summary | `docs/product/business-plan.md` | Summary only. The PDF is authoritative. |
| Technical summary | `docs/architecture/technical-specification.md` | Summary only. The PDF is authoritative. |
| Phase 0 plan | `docs/development/phase-0.md` | Current engineering plan. |
| Decision register | `docs/development/decisions.md` | Empty until a decision is recorded here. |

Business Plan Revision 2 section 16.4 cites specification v0.1. v0.3 says the baseline for reconciliation is v0.2, and that Revision 2 should be corrected to cite v0.2. Preserve that note. Do not silently treat v0.1 as the current specification.

Both PDFs are marked confidential working drafts.

## How to treat decisions

Use these labels and do not collapse them.

- **Settled in v0.3.** Decisions D1–D10 and the architecture principles in specification section 3.1. The specification still marks the whole design as proposed and subject to technical validation. Phase 0 exists to test the riskiest assumptions before an application is built.
- **Proposed.** Working design in v0.3 that is not a numbered settled decision, including stack choices, quality-gate starting numbers, and demonstration acceptance criteria.
- **Deferred or removed.** Items listed as deferred, shelved, or out of scope in Revision 2 or v0.3.
- **Unresolved.** Open questions in Revision 2 section 16.3 and v0.3 section 22.3, and any threshold the source says must be agreed before a run.
- **Recorded in this repository.** An entry in `docs/development/decisions.md` with status `accepted`. There are none yet.

Do not invent architectural decisions. Do not promote a proposed approach, a Phase 0 convenience, or an agent preference into a settled decision. When a decision is actually made, record it in `docs/development/decisions.md` using the template there. v0.3 section 22.2 lists ADR-001 through ADR-017 as future records. Those records do not exist in this repository yet.

Do not encode a legal convention until a practising lawyer has confirmed it. The New Zealand submissions example in Business Plan Revision 2 section 2.2 is the founder’s current understanding. It is unverified. Conventions can vary by forum and document type. The rule-set skeleton in specification section 9.2 deliberately contains no legal content.

## Current phase

Engineering work is **Phase 0** as defined in specification v0.3 section 21 and Appendix C: four local experiments on a synthetic New Zealand employment matter.

1. Chronology extraction.
2. Incremental updates.
3. Legal rule sets.
4. State invariants.

Business Plan Revision 2 also uses the name “Phase 0” for a commercial discovery stage (interviews, design partners, pricing, a workflow prototype). That is a different workstream. It is summarised in `docs/product/business-plan.md`. It is not permission to build the prototype, the desktop app, or the cloud backend.

Follow `docs/development/phase-0.md`.

## Phase 0 constraints

Phase 0 is TypeScript on Node.js. Scripts, local libraries, files, and JSON or CSV manifests are the implementation. Specification section 17 places the scripts at `scripts/phase0/`.

Phase 0 does not include:

- Electron, React, or a desktop shell
- Supabase, Postgres hosting, Auth, Storage, or Row Level Security
- authentication or accounts
- cloud infrastructure, deployment, or a hosted API
- production sandboxing, including E2B or any remote code-execution environment
- a user interface, a job queue, or the product monorepo

Spike D may use an in-memory store or a local SQLite file, as Appendix C.5 states. That local store is not the product database.

Model-provider HTTP calls from a local script are part of experiments A, B and C. Pin model identifiers and record usage. Fia’s own cloud is out of scope.

Use synthetic or sanitised matter data only. Do not process confidential client material.

## Eventual product, for context only

v0.3 describes the later product as a cloud-backed Electron desktop client, a NestJS API, a worker, Supabase Postgres, and a session-scoped sandbox. Agents change matter state only through `propose_changes`. That architecture is not Phase 0. Do not scaffold it while Phase 0 is the active plan.

The specification’s stack discipline still applies when later phases start: add Redis, Kubernetes, microservices, a vector database, a broad agent framework, or extra infrastructure vendors only when a measured requirement exists, and record that requirement in the decision register.

## Product boundaries agents must keep

- Matter state is typed and versioned. History is append-only. Undo writes a new version.
- Agent edits are pending until a person keeps them. Pending work stays visible.
- A verified quote is a verbatim match against stored text. Fuzzy matching does not turn a failed quote into a pass.
- A cited authority that is not in the matter library is flagged. Quote verification is not a claim that an authority is good law or current.
- Deadlines in a brief are prompts to check, linked to their sources. They are not a deadline register.
- The matter brief is generated when a matter is opened. Nothing runs between sessions.
- Original documents stay authoritative in the firm’s own systems. Fia’s copies are for the workflow.

## Evaluation

Phase 0 scoring follows specification Appendix C and section 19.3. Freeze labels before comparing models. Freeze numeric gates before the scored run. Several gates in section 19.3 are starting proposals and are not yet agreed. `docs/development/phase-0.md` lists which criteria are stated and which still need agreement.

Do not tune prompts on held-out labels and then report that same set as an unbiased result.

## When editing this repository

- Documentation preparation and Phase 0 experiments are the current scope. Do not add application frameworks or dependencies unless a task in `docs/development/phase-0.md` requires them and the user has asked for implementation.
- Keep summaries consistent with the PDFs. When you learn that a summary has drifted, correct the summary.
- Leave the decision register empty until a real decision is made. A working note, a hypothesis, or a Phase 0 observation is not a decision.
- Prefer small, reversible steps. Phase 0 is a proof. A failed gate means pause and revise, as specification section 21.1 states.
