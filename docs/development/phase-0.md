# Phase 0 development plan

Engineering Phase 0 for Fia, taken from **Technical Architecture Specification v0.3** (17 December 2026), sections 19, 21 and Appendix C, and adapted to **TypeScript and Node.js**.

The authoritative method is Appendix C of the PDF. This plan turns that method into work. If this file and the PDF disagree about an evaluation rule, the PDF wins. This file is the authority for the TypeScript and Node.js adaptation and for the Phase 0 exclusions stated below.

## What Phase 0 is

Phase 0 is a proof, not an application warm-up. Specification section 21: no UI, queue or database is built until the scripted pipelines and the state engine have been scored. Later phases productise capabilities that have already passed a quality gate.

Four experiments, on one synthetic New Zealand employment matter:

| ID | Name | Assumption under test |
| --- | --- | --- |
| A | Chronology extraction | Chronology extraction is complete, correctly cited and well supported. |
| B | Incremental updates | An agent can update an existing, lawyer-edited chronology from new documents without duplicating, overwriting or losing entries. |
| C | Legal rule sets | Built-in rule sets measurably improve first drafts, as graded by a practising lawyer. |
| D | State invariants | The change-set model stays coherent under stacked prompts, concurrent lawyer edits and undo. |

The specification lists those assumptions with incremental update first and extraction fourth. The experiment letters follow section 21.1: A extraction, B incremental update, C rule sets, D invariants. This plan uses the letters.

### Two different “Phase 0” names

Business Plan Revision 2 (13 December 2026) uses “Phase 0. Discovery” for a 0–3 month commercial stage: practitioner interviews, a workflow prototype, a security threat model, design-partner agreements and pricing research. Its gate is a clear workflow wedge, five or more credible design partners, evidence that frameworks improve first drafts, and an understood build scope.

That commercial stage is real work. It is not this plan. This plan is specification Phase 0. It does not include interviews, a user interface, design-partner onboarding, pricing, or a threat-model implementation. Specification Phase 1 is where an employment lawyer confirms conventions and document types, design-partner interviews cover import, and sandbox diligence happens. Those Phase 1 gates are recorded at the end of this file so they are not mistaken for Phase 0 exit criteria.

## Implementation constraints for this repository

- Language and runtime: **TypeScript on Node.js.** Scripts and a small local library. v0.3 already specifies TypeScript for the eventual product. Phase 0 uses that language for the spikes themselves.
- Inputs and outputs: files and manifests. Local JSON and CSV are the observability format named in specification section 19.4.
- Spike D store: an in-memory structure or a local SQLite file, as Appendix C.5 allows. That store is not Supabase and is not a hosted database.
- Model calls: local scripts may call model-provider HTTP APIs for experiments A, B and C. Pin the model identifiers. Record tokens, cost and latency. Do not deploy Fia infrastructure to make those calls.

Phase 0 does not introduce:

- Electron, React, Vite, Tailwind, or any desktop shell
- Supabase (Postgres, Auth, Storage, Realtime, RLS)
- authentication, accounts, or `authorise()` as a networked service
- cloud infrastructure, a hosted API, a worker service, or a job queue
- production sandboxing, including E2B or any remote execution environment
- the product monorepo (`apps/desktop`, `apps/api`, `apps/worker`, and the package split in specification section 17)

Specification section 11.1 says product extraction runs inside a sandbox by default, and that Phase 0 confirms the cost and latency of that choice. Production sandboxing is excluded here. Phase 0 parses documents locally and records parser, cost and latency for that local path. Whether extraction should run entirely in a sandbox stays unresolved (v0.3 section 22.3) until a later measurement exists. Do not treat the local parser as that decision.

Do not process confidential client material. The corpus is synthetic.

## Relationship to the eventual architecture

The eventual product in v0.3 is a cloud-backed Electron client, a NestJS API, Supabase Postgres, two execution lanes, `propose_changes` as the only write path, a session-scoped sandbox, rule sets, an authority library, native drafts, and a matter brief. Phase 0 tests four behaviours that product depends on. It does not build the product.

| Eventual component | What Phase 0 actually does |
| --- | --- |
| Lane A chronology pipeline | Experiment A, then experiment B, as local TypeScript. Writes proposed operations to files. Does not apply them through a server. |
| Change-set engine and invariants | Experiment D, as a local TypeScript library over memory or SQLite. |
| Rule-set files, checks, and a with/without drafting comparison | Experiment C. No compilation into a `rule_sets` table. No UI list of rules applied. |
| Quote verification and support assessment | Part of A and B. Deterministic quote match is code. Support assessment is a separate model pass. |
| Sandbox, DOCX export, tracked changes, Electron, auth, brief, home view, authority library product | Not in Phase 0. |

## Shared preparation

Do this before any scored run. Experiment D can start before the corpus exists. Experiments A, B and C cannot be scored before the items that apply to them are frozen.

### 1. Synthetic corpus

Build a version-controlled synthetic employment dismissal matter of roughly 15 documents, as specification section 19.2:

- an employment agreement
- correspondence
- meeting notes
- letters, including one raising a grievance
- payslips
- witness accounts

Include inconsistent dates, repeated names, conflicting accounts, tables, footnotes, scanned pages, irrelevant material and DOCX edge cases.

Split the corpus into:

- **Batch 1**, used to build the initial chronology.
- **Held-back batch**, new correspondence used only in experiment B.

Suggested locations, matching v0.3 section 17, created when implementation starts:

- `tests/fixtures/` — corpus binaries and the corpus manifest
- `evaluations/` — labels and scoring
- `scripts/phase0/` — TypeScript runners
- `rule-sets/` and `goldens/` — experiment C, and only with the content rules below

### 2. Corpus manifest

One row per document: document id, filename, type, checksum, expected page count, extraction status. Extraction status is filled by the extractor, not invented in advance. The expected page count is part of the frozen fixture.

### 3. Labels

A legally competent reviewer prepares or checks:

- **Gold labels** for experiment A: expected events, dates and precision, actors, classification, source and locations, known conflicts, relevant quotations.
- **Incremental-update labels** for experiment B: for each candidate in the held-back batch, the expected class (`new`, `duplicate`, `refines`, or `conflict`).

Freeze labels before running any model comparison. Do not tune prompts on held-out labels and then report that same set as unbiased.

### 4. Gate record before scoring

Specification section 19.3: the quality gates are starting values, to be frozen before the run. ADR-006 in v0.3 is the planned place to record Phase 0 model candidates, prompt and schema versions, and gates. That ADR does not exist yet. Before the first scored run, record the frozen choices in `docs/development/decisions.md` using the template. Until that record exists, a numeric result cannot be described as meeting “the” gate.

The items that record must pin:

- two model identifiers and versions
- prompt version and schema version
- the event-matching rule used to score precision, recall and F1 (the specification requires F1 and does not define how a predicted event matches a gold event)
- which of the section 19.3 numbers are adopted, replaced, or left as review-only
- the incremental-update numeric thresholds
- the rule-set margin
- the time and budget for operational viability
- any held-out split

Choosing those values is a human decision. This plan does not set them.

### 5. Shared runner behaviour

The TypeScript runners share these rules, taken from Appendix C and sections 8 and 11:

- Identical instructions and schemas for both models.
- Validate model output against the payload shapes. Reject unknown fields that the schema does not allow, and reject unknown chunk ids.
- Enumerate every eligible chunk. Each chunk is `processed`, `failed`, or `excluded`. A missing status is a failed run, not a silent skip.
- Quote verification normalises only Unicode, whitespace, and optionally typographic quotes. A verified quote is an exact match against the stored chunk. Zero matches fail. Multiple matches are ambiguous and go to review. Fuzzy matching never promotes a failed quote to a pass.
- Keep the raw quote, normalised quote, match status, offsets, chunk id and verifier result.
- Stage 2 support assessment is a separate pass on matched passages only. Outcomes: directly supports, partially supports, contradicts, does not support, plus a short explanation.
- Record a model-run manifest: model id and version, prompt and schema versions, settings, timestamps, cost and tokens.
- A candidate event is never silently dropped. It appears in the proposed change set or in a no-change list with a reason.
- Failures of a chunk or document are disclosed. The summary must not imply that a failed chunk was covered.

Parser choice is tested in Phase 0 against this corpus. Compare candidate parsers on the edge cases in section 11.2 (columns, headers, footers, footnotes, tables, scanned inserts, numbered paragraphs, text boxes, encrypted or unsupported files). Record the comparison in the evaluation report. Do not record a parser as an architecture decision unless it is formally accepted in the decision register. Unsupported or encrypted files are rejected with an actionable message. Partial or corrupted content is not processed silently.

## Experiment A — chronology extraction

### Question

On the synthetic employment corpus, can a model produce chronology events that are complete against the gold labels, cited with verbatim quotes, and supported by the cited passage?

### What this experiment produces

A local Lane A-style pipeline for a **first run on an empty chronology**:

1. Freeze the corpus and gold labels before running any model.
2. Run the same extractor over the whole of batch 1 and inspect extraction failures before looking at model scores.
3. Enumerate all chunks and assert that each is processed or marked failed or excluded.
4. Run model A and model B with identical instructions and schemas.
5. Validate schemas and reject unknown chunk ids.
6. Run exact quote matching. Only matched quotes progress as verified.
7. Run the support assessment on matched passages.
8. Compare with the labels. A legally competent reviewer inspects high-impact errors and a sample of apparently correct citations.
9. Choose a model only after balancing quality, completeness, cost and latency. If neither passes the pre-agreed gates, pause and revise. Do not start the product.

Event classifications follow v0.3: `documented_event`, `allegation`, `party_assertion`, `inference`, `conflict`. When sources disagree, preserve both accounts. Flag missing or ambiguous dates and uncertain identities. Allegations and disputed assertions are not presented as established facts.

Each candidate carries a chunk id from the supplied input and a verbatim quote. The runner resolves the chunk id against the manifest.

### Deliverables

| Deliverable | Contents |
| --- | --- |
| Extraction manifest | Every document and chunk id, parser version, locator and processing status |
| Model run manifest | Model id and version, prompt and schema versions, settings, timestamps, cost and tokens, for each model |
| Candidate file | Schema-valid candidates, or a recorded rejection, including quote-match and support fields |
| No-change or rejection list | Candidates or chunks that did not become events, with reasons |
| Label comparison | Precision, recall and F1 under the pre-agreed matching rule; list of misses, inventions, duplicates, misdates and misattributions |
| Review notes | High-impact errors and the sampled citations, from the legally competent reviewer |
| Model recommendation | Which model, if either, meets the frozen gates, with quality, completeness, cost and latency side by side. A recommendation is an input to the gate record. It is not by itself an accepted architecture decision. |

### Dependencies

- Frozen corpus, corpus manifest and gold labels.
- Frozen gates and the event-matching rule (shared preparation step 4).
- A legally competent reviewer for labels and for the error and citation sample.
- Two pinned model candidates.
- No dependency on experiments B, C or D.

Experiment B reuses this pipeline. Keep the extractor, prompt version and schema version identical across A and B unless the evaluation report records a deliberate revision and a new run.

### Exit criteria

| Criterion | Source | Status |
| --- | --- | --- |
| Corpus and gold labels frozen before any model run | Appendix C.2 step 1 | Stated |
| Every eligible document and chunk is processed or has an explicit failure or exclusion status | Section 19.3 coverage | Stated |
| Every citation shown as verified passes deterministic matching | Section 19.3 quote authenticity | Stated |
| At least 90% of propositions confirmed as directly supported by a legally competent reviewer, with unsupported cases flagged | Section 19.3 support quality | **Proposed number. Freeze or replace before the run.** |
| F1 at or above 0.85, plus review of high-impact omissions | Section 19.3 event quality | **Suggested starting target. Freeze or replace before the run. Matching rule also needs agreement.** |
| Complete bundle finishes within a pre-agreed time and budget | Section 19.3 operational viability | **Time and budget not agreed.** |
| If neither model passes, pause and revise | Appendix C.2 step 9 and section 21.1 | Stated |

## Experiment B — incremental updates

### Question

Given a chronology built from batch 1, then edited by a lawyer, can the same pipeline apply the held-back documents without duplicating entries, overwriting lawyer-authored fields, or losing entries?

### Steps

Appendix C.3:

1. Build a chronology from batch 1 using the experiment A pipeline.
2. Apply lawyer edits: change an event’s text, add an event, and archive one. Record these edits as `lawyer_authored` versions in the local chronology state used for the test.
3. Run the pipeline over the held-back batch only.
4. Match candidates to existing events. The classifier labels each candidate `new`, `duplicate_of(entry)`, `refines(entry)`, or `conflicts_with(entry)`, with a short reason. Retrieve existing events near the candidate’s date and with text overlap, as section 8.6 describes.
5. Build operations, do not apply them silently:
   - `new` becomes a create
   - `duplicate` becomes an update that adds the source reference, visible as an added citation
   - `refines` becomes an update of the changed fields
   - `conflict` becomes a new event classified `conflict`, linked to the existing event, preserving both accounts
6. Score the classes against the incremental-update labels.
7. Verify that no lawyer-authored field changed without a visible pending diff.
8. Count duplicates created and citations orphaned.

A candidate is never silently dropped.

### Deliverables

| Deliverable | Contents |
| --- | --- |
| Batch-1 chronology snapshot | The chronology the update runs against, including version ids for lawyer-edited entries |
| Lawyer-edit script | The text change, the added event, and the archive, reproducible from a seed or a checked-in script |
| Incremental-update labels | Expected class for each held-back candidate, frozen before the scored run |
| Proposed operations | Creates, updates and conflict events, each with base version where required, plus the no-change list |
| Pending-diff check | A machine-readable assertion that every change to a lawyer-authored field is a pending diff, and a list of any violation |
| Score sheet | Classification accuracy for `new`, `duplicate`, `refines` and `conflict`; duplicate count; orphaned-citation count |
| Run manifest | Same fields as experiment A, for the update run |

### Dependencies

- Experiment A’s pipeline, parser, prompt version and schema version.
- Batch-1 chronology. B can be scripted before A’s quality gate passes, but a scored B run uses a stated batch-1 snapshot and says whether that snapshot came from a passing A model or from gold labels. If A has not passed, do not describe B as evidence that the product pipeline updates a real extraction. Gold-label input is allowed as a diagnostic so update errors are not mixed with extraction errors. Record which input was used.
- Frozen incremental-update labels.
- The same two models, unless the gate record says otherwise. Section 21.1’s model gate is evaluated after balancing A and B. Do not introduce a third model silently.
- No dependency on experiment C.
- No dependency on experiment D. B checks the pending-diff rule in its own assertions. D proves the invariant engine under randomised sequences.

### Exit criteria

| Criterion | Source | Status |
| --- | --- | --- |
| No lawyer-authored field lost, and none changed without a visible pending diff | Section 19.3 and Appendix C.3 | Stated |
| Duplicate rate meets a threshold set before the run | Section 19.3 | **Threshold not set.** |
| Accuracy of `new`, `duplicate`, `refines` and `conflict` meets thresholds set before the run | Section 19.3 | **Thresholds not set.** |
| Every held-back candidate is in the change set or the no-change list with a reason | Section 8.6 | Stated |
| Citations orphaned are counted and reported | Appendix C.3 | Stated. **No numeric ceiling is set.** |
| Coverage, quote authenticity, and the frozen support and budget gates from A also apply to chunks in the held-back batch | Section 19.3 | Same agreement status as in A |

## Experiment C — legal rule sets

### Question

For one or two New Zealand employment document types, does a lawyer-confirmed rule set improve convention conformance of a first draft, compared with the same model and the same matter data without that rule set?

### Content rule

The rule-set skeleton in specification section 9.2 contains no legal content on purpose. The submissions convention in Business Plan Revision 2 section 2.2 is unverified founder understanding and may vary by forum and document type. **Do not encode it, or any other legal convention, until a practising New Zealand employment lawyer has confirmed it.**

A check runner may be exercised with clearly labelled non-legal fixture rules that exist only to prove the runner. Those fixtures are not product rule sets, are not shown to the lawyer as Fia conventions, and do not count toward the exit criteria below.

### Steps

Appendix C.4 and section 9:

1. With the lawyer, pick one or two document types, centred on Employment Relations Authority work, as section 9.6 describes. If the lawyer has not done this, experiment C is blocked. Record the blocker. Do not guess the document types.
2. Write `rule-set.md` and `checks.yaml` for each chosen type, with the front matter in section 9.2. Status stays `draft` until the lawyer’s review is recorded, and reaches `lawyer_reviewed` or `approved` only with that sign-off.
3. Add at least one conforming and one non-conforming golden draft per rule set, approved by the lawyer.
4. Draft each document type twice from the same matter data and the same model: once with the rule set loaded, once without it.
5. The lawyer grades the drafts blind for convention conformance and estimates rework time.
6. Run the checks. Deterministic checks are code. Model-judged checks use a pinned judge prompt and model, and their outputs are recorded.
7. Compare automated check results with the lawyer’s grades and record agreement.
8. Record tokens, cost and time for each draft.

The matter data is held fixed across the pair. Record exactly which snapshot was used (gold-labelled sections, a stated extract of the corpus, or an experiment A chronology). Prefer a snapshot that does not depend on a failing extractor, so extraction error is not graded as convention error. The specification’s phrase is “the same matter data and the same model.” The isolation note is how this plan applies that phrase. It is not an extra product requirement.

When no lawyer-reviewed rule set matches, the product would tell the user that no validated rule set applies. In this experiment the “without” arm is that condition, deliberately.

Checks never rewrite lawyer-authored text. The agent may revise once and re-check in the product design (section 9.4). For the comparison, record whether the graded draft is the first generation or the single allowed revision, and grade both arms the same way.

### Deliverables

| Deliverable | Contents |
| --- | --- |
| Rule-set files | `rule-sets/nz-employment/<document-type>/rule-set.md` and `checks.yaml`, with reviewer and reviewed-on filled only when true |
| Goldens | Conforming and non-conforming drafts the lawyer has approved |
| Paired drafts | With-rule and without-rule drafts, same model, same matter snapshot, prompt and schema versions |
| Grading sheets | The lawyer’s blind grades and rework-time estimates |
| Check report | Deterministic pass or fail per check id; model-judged outputs; agreement with the lawyer |
| Cost record | Tokens, cost and time per draft |

### Dependencies

- A practising New Zealand employment lawyer. This is a dependency, not an engineering task. Labels for A also need a legally competent reviewer; C needs the conventions confirmed, not only the chronology labelled.
- Frozen matter-data snapshot and a pinned model. C does not require A or B to pass.
- The check runner. It does not require the lawyer and can be built against non-legal fixtures in parallel with A.
- No dependency on D. D’s seeded-error case uses drafts as state objects. It does not use these rule sets.

### Exit criteria

| Criterion | Source | Status |
| --- | --- | --- |
| Lawyer-graded conformance with the rule set exceeds the baseline without it | Section 19.3 | Direction stated |
| The margin of that improvement | Section 19.3 | **Not set. Agree before the run.** |
| At least one conforming and one non-conforming golden per rule set, lawyer-approved | Section 9.5 | Stated. Blocked until the lawyer approves them. |
| Deterministic checks pass and fail as the goldens are labelled | Section 9.5 | Stated |
| Agreement between model-judged checks and the lawyer’s grades is recorded | Section 9.5 and Appendix C.4 | Stated. **No minimum agreement rate is set.** |
| Tokens, cost and time recorded | Appendix C.4 | Stated |
| Blind grading | Appendix C.4 | Stated |

If the lawyer is unavailable, A, B and D can still finish. C stays blocked. The Phase 0 report says so. Do not fill C with unverified conventions in order to produce a number.

## Experiment D — state invariants

### Question

Does a change-set engine keep the section 6.7 invariants true under scripted and randomised sequences of proposals, keeps, undos, lawyer edits, restores and concurrent conflicts? When a wrong entry is cited by later drafts, do dependents become stale, and does undoing the entry clear those flags?

### Implementation

Appendix C.5: implement the change-set engine as a TypeScript library over an in-memory store or a local SQLite file. This is the pure behaviour described in specification sections 6 and 7. It is not the NestJS API, not Supabase, and not the domain package of the future monorepo. A later phase may move the library. That move is not a Phase 0 task.

The library applies the review rules needed to test the invariants:

- Operations are `create`, `update` (with base version) and `archive` (with base version).
- A proposal applies all operations in one transaction or applies none.
- Agent versions start as `pending` and belong to one change set and one operation.
- Keep moves `review_state` from `pending` to `kept`.
- Undo writes a new `lawyer_authored` version that restores the base payload. If the operation created the entry, undo archives it. If the operation archived the entry, undo restores it.
- If the entry’s current version is no longer the operation’s new version, undo is refused and history is unchanged.
- Restore, where the test calls it, writes a new version and drops nothing.
- Lawyer edits are `lawyer_authored` versions and win a concurrent stale base version: the agent transaction fails and nothing from that call applies.
- Staleness is derived from recorded dependencies and payload hashes. Dependents are flagged, not rewritten. Restoring the original payload clears the flag.
- A change set is not reviewed while any operation is pending.
- Nothing is hard-deleted. Archiving sets `archived_at` and writes a version.

### Sequences

Generate randomised sequences of agent proposals, keeps, undos, lawyer edits, restores and concurrent conflicts. Assert the invariants after every step. Include a seeded wrong entry that two drafts cite. Measure how many downstream items are flagged stale and whether undoing the entry clears the flags.

Also include short scripted sequences that lock the interesting cases, so a failure is readable without re-rolling a seed:

- propose, then keep
- propose, then undo, on a create and on an update
- lawyer edit concurrent with a stale `propose_changes`
- stacked change sets, then undo of the earlier operation (refused), then an explicit restore
- archive and undo of that archive
- seeded wrong event, two drafts citing it, event corrected, both drafts stale, undo or restore of the original payload, flags clear

Record the random seeds.

### Invariants asserted after every step

1. History is append-only. No version is changed or deleted after creation, except `review_state` moving from `pending` to `kept`.
2. Undo never loses a lawyer-authored version. It stays in history and can be restored.
3. Every pending version belongs to exactly one change set and one operation.
4. `current_version_id` always points to the most recent version.
5. Staleness is derived deterministically from recorded dependencies.
6. A change set cannot be marked reviewed while any operation is pending.

### Deliverables

| Deliverable | Contents |
| --- | --- |
| Engine library | TypeScript module implementing the operations and invariants above |
| Scripted sequences | The cases listed in this section, as checked-in tests or scripts |
| Random sequences | Generator, seeds, step count |
| Invariant report | Zero or more violations, each with seed, step index and which invariant failed |
| Seeded-error report | How many downstream items were flagged stale, and whether undoing or restoring the entry cleared the flags |

### Dependencies

None on A, B or C. D can start immediately. The seeded drafts are synthetic state inside D. They are not the drafts from experiment C.

D does not need a model, a corpus, or a lawyer.

### Exit criteria

| Criterion | Source | Status |
| --- | --- | --- |
| Zero invariant violations across the randomised sequences | Section 19.3 | Stated |
| Invariants hold after every step, not only at the end | Appendix C.5 | Stated |
| Seeded wrong entry: downstream drafts are flagged, and clearing the entry clears the flags | Appendix C.5 and section 7.3 | Stated. **The specification does not set a minimum number of drafts beyond the two it names, or a minimum sequence length. Agree the sequence length and seed count before treating the run as complete, and record that agreement.** |

The sequence-length gap is real: “zero violations” is only meaningful for the sequences that were run. Record what was run.

## Dependencies between experiments

```
Shared preparation
  corpus + batch split --------------+
  gold labels (reviewer)             |
  incremental labels (reviewer)      |
  frozen gates and model ids         |
                                     v
                              Experiment A  ---- pipeline, parser, schema ----+
                                     |                                         |
                                     |  batch-1 snapshot                        |
                                     v                                         |
                              Experiment B  <----------------------------------+

Experiment C
  needs lawyer-confirmed rules and goldens
  needs a fixed matter snapshot and one pinned model
  does not need A or B to pass
  check runner may be built earlier on non-legal fixtures

Experiment D
  no dependency on A, B or C
  can finish first

Evaluation report
  written when each experiment has a result or a recorded blocker
  Phase 0 is not complete while a required experiment is silently missing
```

Practical order:

1. Start D immediately.
2. Build the corpus, the non-legal check-runner fixtures, and the extraction pipeline.
3. Freeze labels and gates. This step waits on the reviewer and on an explicit decision.
4. Score A.
5. Score B on a declared batch-1 snapshot.
6. Score C when, and only when, the lawyer has confirmed the rules and goldens.
7. Write the report. A partial report is valid if it lists blockers. It is not a Phase 0 pass.

## Evaluation report

Appendix C.1 artefacts, all of them, either produced or explicitly blocked:

| Artefact | Experiment |
| --- | --- |
| Corpus manifest | Shared |
| Gold labels | A |
| Extraction manifest | A and B |
| Model run manifest | A, B and C |
| Incremental update labels | B |
| Rule-set goldens and grading sheets | C |
| State sequences | D |
| Evaluation report | All |

### Questions the report must answer

Appendix C.6. Each answer cites the artefact it comes from. “Not run” is an acceptable answer only with the blocker.

- Which events were missed, and which chunks held them?
- Which events were invented, duplicated, misdated or misattributed?
- Were allegations or disputed assertions presented as established facts?
- Did each displayed quote occur verbatim in its chunk, and did the passage support the proposition?
- In the update run, what was duplicated, overwritten or lost?
- Did rule-set drafts conform better than drafts without, according to the lawyer, and did the automated checks agree?
- Were any state invariants violated?
- What did each run cost, how long did it take, and what proportion of output needed substantive lawyer correction?

The last question needs the lawyer’s correction judgement for the chronology sample and for the rule-set drafts. If that proportion was not collected, the report says it was not collected. It does not invent a percentage.

## Phase 0 exit

Specification section 21.1:

> A reproducible report. At least one model meets the pre-agreed gates, or the project pauses. Invariants hold.

Mapped onto this plan:

| Exit condition | How it is met | Agreement status |
| --- | --- | --- |
| Reproducible report | The artefacts and C.6 answers above, with versions, seeds and commands sufficient to rerun | Stated |
| At least one model meets the pre-agreed gates | The gates frozen in the decision register, applied to A and B, and to C where C is in the frozen gate set | **Blocked until the gates are recorded.** Suggested numbers in section 19.3 are not yet the pre-agreed gates. |
| Otherwise the project pauses | No application work starts on the strength of a missed gate | Stated |
| Invariants hold | Experiment D reports zero violations on the recorded sequences | Stated, once the sequence length and seeds are recorded |

Experiment C can fail its margin, or be blocked on the lawyer, without by itself being the “model gate,” unless the frozen gate record includes it. The specification’s Phase 0 exit sentence is about pre-agreed gates and invariants. Section 19.3 includes the rule-set measure in the proposed gate list. When the gates are frozen, say explicitly whether C is inside that pass/pause decision. Do not assume it either way before then.

A pass of Phase 0 is not permission to process confidential client data, and not permission to start Electron, Supabase, authentication, cloud hosting, or production sandboxing. Those belong to later specification phases, each with its own exit gate.

## What this phase deliberately leaves unbuilt

- Desktop client, sign-in, page tree, diff cards, brief, home view
- API, worker, queue, migrations, RLS
- Remote sandbox, OCR appliance, DOCX template export, tracked-change revision output
- Authority library as a product feature, external research sources, Auspex
- Firm instruction layers, Australian rule sets, user-editable rules
- Practice management of any kind
- Always-on agents, email triage, background tasks

## After Phase 0, not started here

Specification Phase 1 exit, for orientation only: ADRs recorded; rule-set scope agreed; sandbox viable. Phase 1 work includes lawyer confirmation of conventions and document types, design-partner interviews on import, sandbox provider diligence, model terms for synthetic data, and the harness decision (own loop or SDK, ADR-012).

The v0.2 effort estimate of 14 to 22 FTE weeks is withdrawn. v0.3 says not to commit to a schedule before Phase 0, and to re-estimate after Phase 0 and the first parser and sandbox runs. Sandbox runs are outside this phase. The re-estimate should say which measurements it still lacks.

Business Plan Revision 2’s discovery gate (workflow wedge, five or more design partners, framework evidence, understood build scope) remains a commercial gate. It is not closed by this engineering plan.
