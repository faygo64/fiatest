# Technical specification summary

Summary of **Project Fia: Technical Architecture Specification, Version 0.3**, 17 December 2026.

This file is a working summary for the repository. The authoritative text is `Project_Fia_Technical_Architecture_Specification_v0.3.pdf` in this directory. If they differ, the PDF wins.

v0.3 supersedes v0.2 (9 November 2026). v0.1 was the initial specification of 8 November 2026. Status: **proposed architecture, subject to technical validation.** It is a revised implementation blueprint for a desktop design-partner demonstration MVP, reconciled to Business Plan Revision 2 (13 December 2026).

It is not a legal compliance opinion, a vendor contract review, a penetration-test report, detailed UX design, or a fixed delivery commitment. The intended audience is the founder, engineering contributors, design partners, and technical and security advisers.

Lineage note from v0.3: Business Plan Revision 2 section 16.4 cites specification v0.1. The baseline for v0.3 is v0.2. Revision 2 should be corrected to cite v0.2.

## How to read this summary

| Label | Meaning in this file |
| --- | --- |
| Settled in v0.3 | Listed under specification section 1.1 (D1–D10) or stated as an architecture principle. The document status is still “proposed, subject to technical validation.” Phase 0 tests the riskiest assumptions before an application is built. |
| Proposed | Working design in v0.3: stack, schemas, APIs, demonstration behaviour, and quality gates marked as starting values. |
| Deferred or removed | Explicitly deferred, shelved, or removed in section 1.2 or elsewhere. |
| Unresolved | Open in section 22.3, or a threshold the specification says must be agreed before use. |
| Phase 0 only | What the four scripted experiments cover. The rest of this summary is the eventual product architecture. |

Nothing in this summary is an accepted decision of this repository. The decision register at `docs/development/decisions.md` is empty. Do not add entries there unless a decision is actually made.

## What changed from v0.2

| Area | v0.2 | v0.3 |
| --- | --- | --- |
| First workflow | Evidential chronology on a commercial litigation matter | New Zealand employment matter. The chronology is one typed section among several. |
| Client | Web-first, Electron later | Electron desktop client from the start. Cloud-canonical. No offline mode. |
| Product core | Chronology pipeline producing a work product | Typed matter state with per-prompt change sets and keep or undo. |
| Agent runtime | Deterministic orchestrator. No shell or file tools. | Two lanes: a deterministic extraction pipeline and an agent loop. State is written only through `propose_changes`. A sandboxed VM handles document work. |
| Legal frameworks | Absent | Rule-set layer with enforced checks (section 9). |
| Authorities | Absent | Per-matter authority library and citation verification (section 10). |
| Drafts and DOCX | Tiptap work products, export only | Native block-structured drafts versioned like entries. Template export. Tracked-change revision as a separate output. |
| Matter brief | Absent | Session record, brief, and cross-matter home view (section 14). |
| Workspace | Fixed panels | Fixed page template over typed sections (section 13). |
| DMS connector | SharePoint and OneDrive prioritised | Deferred. Import is by explicit file or folder selection. |
| Bundle mapping | Full locator and mapping design | Locator model kept. Mapping UI deferred. |
| Release engineering | Electron signing and auto-update deferred | In scope. Client and API version negotiation added. |
| Effort estimate | 14 to 22 FTE weeks | Withdrawn. Re-estimate after Phase 0. |

## Purpose and release boundary

Fia, in this specification, is a cloud-backed legal work environment delivered as an Electron desktop application. Matter data is typed, versioned entries in Supabase Postgres. Agents read that state through narrow tools and change it only by proposing change sets. Each prompt produces one change set. The agent window shows per-entry diffs that the lawyer keeps or undoes.

The product owns matter state, tasks, drafts and review history. Existing document and practice-management systems remain authoritative for originals and for firm administration.

v0.3 targets a **private demonstration with synthetic or sanitised material**. Business Plan Revision 2 describes a later MVP and pilot with design partners. A pilot is a separate release gate, not a configuration toggle. Deferring production controls is not permission to process confidential client material without them.

### Demonstration scope and what is deferred past it

| Area | In the demonstration | Deferred |
| --- | --- | --- |
| Client | Electron for macOS and Windows; sign-in; matter navigation; working window; agent window | Linux, mobile, offline mode, collaboration |
| Matter state | Six entry types, versions, change sets, keep and undo, staleness | Custom entry types, firm-defined schemas, free-form block pages |
| Documents | PDF and DOCX import by file or folder selection; originals preserved; extraction; chunks | Background sync, DMS connectors, universal formats |
| Chronology | Exhaustive extraction; incremental update; classification and conflicts; citations | Matter Q&A, general legal research |
| Agents | Agent loop with typed tools; sandbox for document work | Multi-agent workflows, always-on agents |
| Rules | File-based rule sets for a few New Zealand employment document types; convention checks | Firm instruction layers, user-editable rules, Australian rule sets |
| Authorities | Per-matter library; citation resolution; quote verification | External legal-database and Auspex integration |
| Drafts | Native drafts, rule checks, template DOCX export, tracked-change revision output | Lossless Word round-tripping, Word add-in |
| Brief | Session record, brief, home view | Persistent project-manager agent, deadline register |
| Security | Synthetic data, central `authorise()`, RLS deny-all, private storage, sandbox isolation | Production audit subsystem, SSO, customer-managed keys |

### Working assumptions

- The first demonstration matter is a synthetic employment dismissal matter with roughly 15 documents, including edge cases.
- Fia is cloud-delivered. Original documents remain in the firm’s own systems.
- AI output is a draft for lawyer review. Fia files nothing, sends nothing, and gives no advice autonomously.
- A practising New Zealand employment lawyer is available to confirm conventions, document types and rule sets. This is a dependency, not an engineering task.
- At least two model candidates are evaluated. Model independence is an objective, not a claim of equivalence.

## Riskiest assumptions, in the specification’s order

Phase 0 tests all four as local scripts before any application is built (section 21 and Appendix C).

1. An agent can update an existing, lawyer-edited chronology from new documents without duplicating, overwriting or losing entries.
2. Built-in rule sets measurably improve first drafts, as graded by a practising lawyer.
3. The change-set model stays coherent under stacked prompts, concurrent lawyer edits and undo.
4. Chronology extraction is complete, correctly cited and well supported (the v0.2 spike).

## Settled decisions in v0.3

These are the specification’s own settled list. They remain subject to the document’s validation status and to Phase 0 results. They are not copied into `docs/development/decisions.md`.

| ID | Decision | Sections |
| --- | --- | --- |
| D1 | Typed objects are event, issue, authority, deadline and note. Drafts are documents. The client’s overarching objective lives in the matter description, not a separate type. | 6 |
| D2 | Cloud-canonical state in Supabase Postgres. Electron is a client. No offline mode for now. | 4, 5 |
| D3 | State is versioned entries with immutable versions. Nothing is hard-deleted. | 6 |
| D4 | Each prompt produces a change set applied as pending, with per-entry keep or undo. | 7 |
| D5 | Agents write matter state only through `propose_changes`. The sandbox handles documents. Two execution lanes. | 8 |
| D6 | Rule sets are versioned files with enforced checks, selected by jurisdiction, forum, document type and date. | 9 |
| D7 | Per-matter authority library. Every cited authority must resolve or be flagged. | 10 |
| D8 | Native drafts with template-based DOCX export. Tracked-change revision is a separate output. | 12 |
| D9 | Fixed page template, a brief rendered from data, and a cross-matter home view. | 13, 14 |
| D10 | Phase 0 is four scripted spikes on a synthetic employment matter. v0.3 remains a synthetic-data demo. | 19, 21 |

D2 is the specification’s resolution of the local-first versus cloud question left open in Business Plan Revision 2 sections 4.5 and 16.3, for the product architecture. Always-on work stays shelved in both documents. Data-residency and subprocessor terms remain a pilot gate (section 15), not something D2 closes.

## Deferred or removed

- SharePoint and OneDrive connector. Synced folders are reachable as local folders.
- Bundle-page mapping UI. The locator model keeps its fields.
- Hybrid retrieval, embeddings and reranking.
- Offline mode.
- Always-on agents, email triage and background tasks (shelved in Revision 2).
- Free-form Notion-style block pages.
- Practice-management features of any kind.
- Currency checking of authorities.
- Rule-driven deadline computation.
- Importing a DOCX as a native draft.
- A Word add-in. The task, change-set and draft APIs are designed so a later add-in could reuse them. It is not a v0.3 dependency.
- Supabase Edge Functions for long-running work.
- The v0.2 effort estimate of 14 to 22 FTE weeks.

## Architecture principles

| Principle | Consequence stated in v0.3 |
| --- | --- |
| Prove the riskiest assumptions first | Phase 0 runs as scripts before UI, queue or database work. |
| Cloud is canonical | The desktop client holds no authoritative state, no secrets and no offline queue. |
| Matter state is typed and versioned | Every fact, issue, authority, deadline, note and draft is an entry with immutable versions. |
| Agents propose, lawyers dispose | Agents change state only by proposing change sets. Nothing counts as reviewed until kept. |
| Nothing is deleted | Undo creates a new version. Archiving replaces deletion. History is append-only. |
| One authorisation seam | Every API route, tool call and worker step calls `authorise()`. |
| Rules are enforced, not only suggested | Rule sets are given to the agent and also applied as checks on the finished draft. |
| Authorities must resolve | A cited authority that is not in the matter library is flagged, and is never presented as verified. |
| Provenance is first-class | Original versions, stable chunk IDs, verbatim quotes and legal locators are retained. |
| Exhaustive extraction before retrieval | Small selected bundles are processed in full, not via top-k retrieval. |
| Portable renderer | The React renderer uses Electron only through a thin preload bridge. |
| Minimum infrastructure | Add services only when a measured requirement exists. |

## Eventual system context

This is the product architecture. It is not what Phase 0 builds.

```
Lawyer / firm admin
        |
        v
Fia desktop client (Electron; React renderer)
        |  HTTPS: REST + SSE (Fia API only)
        |  Realtime: notification IDs only
        v
Fia API (NestJS modular monolith)
        |-- identity, firm/matter context, authorise()
        |-- entries, change sets, review
        |-- documents, rule sets, brief, export
        |
        +-- Supabase: Postgres (app data + pg-boss), Auth, private Storage
        +-- Worker process(es)
              |-- extraction pipeline (deterministic lane)
              |-- agent runs (agent lane)
              |-- brief generation
              +-- Model gateway -> model provider(s)
              +-- Sandbox adapter -> E2B sandboxes
                    (session-scoped, matter-isolated)
```

### Trust boundaries

| Boundary | Data crossing | Control |
| --- | --- | --- |
| Desktop client to API | Session, commands, file uploads via signed URLs | HTTPS; server-side `authorise()`; no model, sandbox or service keys in the client; version header |
| Client to Supabase | Auth flow and notification channel only | RLS deny-all on all tables; content is fetched through the API |
| API to object storage | Originals, derivatives, exports | Private bucket; opaque keys; short-lived signed URLs |
| Worker to model provider | Prompts, selected chunks and entries, structured output | Synthetic data only until a pilot gate; model allowlist; bounded context; record model and version |
| Worker to sandbox | Scoped, temporary copy of selected source versions | No database credentials; no outbound network; limits; destroyed after use |
| Sandbox to worker | Output files | Treated as untrusted; validated and registered by the worker |
| Tenant and matter boundary | None intended across firms or matters | Central `authorise()`; negative tests; isolation testing before any pilot |

## Proposed technology stack

Stack discipline in section 4: do not introduce Redis, Kubernetes, microservices, a separate vector database, a broad agent framework, or multiple infrastructure vendors before a measured requirement exists. The agent loop is a thin in-house loop over the model gateway. Whether to adopt an agent SDK is **unresolved** and assigned to ADR-012.

| Layer | Choice in v0.3 | Notes in the specification |
| --- | --- | --- |
| Desktop shell | Electron | Minimal main process. macOS and Windows. Signing, notarisation and auto-update are in scope for the product. |
| Renderer | React, TypeScript, Vite, Tailwind, TanStack Query, Zustand | Server cache in TanStack Query. Transient layout in Zustand. |
| Editors and viewers | Tiptap and ProseMirror for notes and drafts; typed table and card views for other entries; PDF.js for sources | Tiptap is not a Word-equivalent editor. |
| API | NestJS on Node.js, REST with OpenAPI, SSE for run events | Modular monolith in a long-lived container, not short-lived functions. |
| Worker | Same codebase, separate entry point | Extraction, agent runs, brief generation. |
| Database | Supabase Postgres | RLS enabled and deny-all for client roles. API uses a server connection. |
| Auth | Supabase Auth | PKCE through the system browser. |
| Object storage | Supabase Storage (private) | Originals, derivatives and exports remain separate from rows. |
| Queue | pg-boss on Supabase Postgres | Use a direct or session-mode connection. Confirm retries, concurrency and restarts in an integration test. |
| Sandbox | E2B behind a `SandboxProvider` interface | Session-scoped, matter-isolated. Provider diligence is a pilot gate. |
| Models | Provider-neutral gateway | Compare two candidates in Phase 0. Pin identifiers. |
| Validation | Zod at API, tool and model-output boundaries | Shared schemas in the contracts package. |
| Search | Postgres full-text search over entries, matter-scoped | No vector stack. |
| Tracing | Structured run and step logs; usage records | Keep document content out of general telemetry. |
| Development | pnpm workspaces | Small footprint. |

Phase 0 does not adopt this stack. See the last section of this file and `docs/development/phase-0.md`.

## Desktop client

Electron is proposed because it gives the multi-panel layout an application feel, local file and folder import, and OS integration (credential storage, deep links). OneDrive and SharePoint folders a firm already syncs appear as ordinary local folders, so import needs no Microsoft Graph connector. Electron does not change where state lives.

Proposed hardening: minimal main process; context isolation and sandboxing; Node integration disabled in the renderer; strict content security policy; no remote content in privileged windows. Narrow typed preload bridge: `pickFilesOrFolder` (user-initiated), `readPickedFiles`, `secureStore` (OS-backed encryption), `openExternal` (allowlisted), `onAuthCallback`, `appVersion`. Validate every IPC payload. No general-purpose file, shell or network access for the renderer. All model, sandbox and Supabase service credentials stay on the server.

Sign-in: system browser, Supabase Auth, PKCE, custom-protocol redirect. Refresh token in OS-backed encryption.

Layout: left navigation (matter list and page tree); centre working window (typed sections and drafts, pending changes highlighted in place); right agent window (prompt, file upload, run status, sources, rules applied, change set with keep and undo).

Connectivity: online-only. On connection loss, a blocking banner, unsaved lawyer edits kept in memory, retry when the connection returns, no offline queue. The server sends lightweight notifications (IDs only) over Supabase Realtime Broadcast. The client refetches content through the API. Polling is the fallback. Postgres state is authoritative.

Import: the lawyer selects files or a folder. The client checks type and size, requests signed upload URLs, and uploads. No background sync. A file re-selected with a different checksum is a candidate new version. The lawyer confirms whether it replaces an existing document or is a new one.

Release engineering, in scope for the product: signed builds, macOS notarisation, Windows signing, signed update channel (stable and demo). Every request carries a client version header. The API publishes a minimum supported version. A client below it shows a required-update screen. Migrations and API changes stay backward-compatible with the previous client version. The renderer stays portable so a web build remains possible. This supersedes ADR-001 (web-first). ADR-016 is the planned record for the Electron-first client. It is not yet written in this repository.

## Matter state model

### Rules

- An entry is the unit of state: a stable identity, a type, and an ordered history of immutable versions.
- A version’s payload is validated against its type’s schema. A payload schema version supports migration.
- Source documents are not entries. They are immutable and live in the document tables. Entries reference them through source references.
- Lawyer edits and agent edits both create versions. Each version records author kind, review state and, for agent edits, its change set.
- Nothing is hard-deleted. Archiving sets `archived_at` on the entry and writes a final version.
- The client’s overarching objective is the matter description. It is not a typed object.

### Entry types

| Type | Purpose | Key payload fields | Evidence and links |
| --- | --- | --- | --- |
| event | A chronology entry | date, date precision, event, attribution, classification, qualification | At least one source reference |
| issue | A legal or factual issue to be determined | title, statement, status, parent issue | Links to events and authorities |
| authority | A case, statute or other authority in the matter library | kind, citation, title, jurisdiction, library document, notes | Library document |
| deadline | A date that may matter | due date, description, kind, status | At least one source reference |
| note | Free prose, optionally a to-do | title, body, optional to-do status and due date | Optional links |
| draft | A document under preparation | document type, title, blocks | Block citations to entries, sources and authorities |

Drafts are documents rather than typed records. They share the entry versioning mechanism so change sets, pending state and undo behave the same way. Their payload is a block-structured document and their diffs are computed per block.

Classifications for events: `documented_event`, `allegation`, `party_assertion`, `inference`, `conflict`.

Date precision: `exact`, `approximate`, `date_range`, `unknown`.

Issue status: `open`, `agreed`, `disputed`, `resolved`.

Authority kind: `case`, `legislation`, `other`.

Deadline kind: `limitation`, `filing`, `direction`, `hearing`, `other`. Deadline status: `open`, `met`, `dismissed`.

The specification gives payload shapes in section 6.3. Citations for events live in `entry_source_refs`, not inside `EventPayload`. Draft citations are `entry`, `source` (chunk id and quote), or `authority` (entry id, optional pinpoint, optional quote). Draft block kinds: `heading`, `paragraph`, `numbered_paragraph`, `table`. Block ids are stable across versions. `documentType` matches a rule set’s `document_type`.

### Proposed tables

v0.2 tables for firms, users, memberships and source documents are retained. Additions and changes:

| Table | Role |
| --- | --- |
| matters | `firm_id`, `client_ref`, `matter_ref`, name, description, `practice_area`, jurisdiction, forum, `relevant_date`, status. Description holds the client’s objective. Metadata selects rule sets. |
| entries | Stable identity. `current_version_id`, `archived_at`. |
| entry_versions | Immutable versions: payload, schema version, `author_kind`, `author_id`, `change_set_id`, `review_state`, `supersedes_version_id`. |
| entry_source_refs | Evidence. Generalises v0.2 source references. Chunk, locator JSON, quote text, quote match status, support status. |
| entry_dependencies | Dependency edges used to derive staleness. Includes payload hash. |
| change_sets | One per prompt. Prompt text, rules applied, status, link to the task run. |
| change_operations | One per entry change. Drafts keep block hunks in `detail`. |
| tasks, task_runs, task_steps | As v0.2, with a run-to-change-set link. |
| run_events | Ordered events for streaming and replay. |
| matter_sessions | Session record. See section 14. |
| rule_sets | Compiled rule sets. |
| sandbox_sessions | Sandbox lifecycle. |

Relationship sketch from the specification:

```
Matter 1---* Entry 1---* EntryVersion *---0..1 ChangeSet
EntryVersion 1---* SourceRef *---1 Chunk
EntryVersion 1---* Dependency *---1 Entry
ChangeSet 1---* ChangeOperation *---1 Entry
Task 1---* TaskRun 1---0..1 ChangeSet
```

### Review states

- `pending`: an agent-authored version the lawyer has not yet kept.
- `kept`: an agent-authored version the lawyer has kept.
- `lawyer_authored`: a version written by the lawyer, including an undo restore.

The current version is always the latest. Review state records how much human attention it has had.

Diffs are computed, not stored. Typed entries are compared field by field. Drafts are compared block by block with an inline word diff.

### State invariants

Tested in CI once the product exists, and in Phase 0 spike D.

1. History is append-only. No version is changed or deleted after creation, except `review_state` moving from `pending` to `kept`.
2. Undo never loses a lawyer-authored version. It stays in history and can be restored.
3. Every pending version belongs to exactly one change set and one operation.
4. `entries.current_version_id` always points to the most recent version.
5. Staleness is derived deterministically from recorded dependencies.
6. A change set cannot be marked reviewed while any operation is pending.

## Change sets and review semantics

### Lifecycle

1. The lawyer submits a prompt. The API creates a task, a run and an open change set.
2. Each `propose_changes` call applies its operations immediately as pending versions in that change set.
3. When the run ends through `request_review`, the change set becomes proposed and appears in the agent window as per-entry diffs.
4. The lawyer keeps or undoes each operation. When none is pending, the change set is reviewed.

Changes are applied as pending rather than held in a staging area, so the lawyer sees results in context, later steps in the same run can build on earlier ones, and undo is a restore.

### Rules

| Topic | Rule |
| --- | --- |
| Granularity | Keep and undo apply per operation (one entry). The agent window also offers keep all and undo all. For drafts, the UI presents block-level hunks and keep or undo applies per hunk. A hunk undo reverses only that block, and only if the block is unchanged since. |
| Reads | Later prompts and agents see pending versions, each flagged with its review state. Drafting agents are instructed to treat pending and unverified entries as provisional. |
| Surfacing | Pending entries are highlighted in the working window. The brief counts pending operations. Export lists pending, stale or unverified entries that the draft relies on and requires explicit confirmation. |
| Keep | Sets the version’s review state to `kept` and the operation to `kept`. |
| Undo | Writes a new version that restores the base payload (author lawyer, state `lawyer_authored`). If the operation created the entry, the entry is archived. If it archived the entry, the entry is restored. |
| Later changes | If the entry’s current version is no longer the operation’s new version, undo is refused silently. The UI offers a restore to the base of this change set, with confirmation, listing the later changes it would revert. A restore writes a new version. |
| Lawyer edits | Written as `lawyer_authored` versions. They win over concurrent agent operations through the version check. |
| Concurrency | Every agent operation carries a base version. A `propose_changes` call applies in one transaction. If any base is stale, or any payload fails validation, nothing applies and the tool returns the conflicts or errors. The agent re-reads and re-proposes. |
| Edits to lawyer-authored entries | Allowed, but applied as visible pending diffs. Undo restores the lawyer’s version. Agents do not overwrite silently. |
| Stacking | Later change sets can build on pending versions. Undoing an earlier operation on an entry with later versions follows the later-changes rule. |
| Staleness | A draft block, issue or deadline records the version and payload hash of each entry it depends on. If the entry’s current payload hash differs, the dependent is stale. Stale items are flagged and never rewritten automatically. Restoring the original payload clears the flag. |

### Error compounding

A wrong entry that the lawyer keeps becomes trusted input to later drafts. Mitigations in the specification: expose review state and verification status (quote match and support); drafts record which entry versions they rely on, so upstream edits mark drafts stale; export warns on cited entries that are pending, stale or unverified; Phase 0 measures how far a seeded wrong entry propagates through later drafts.

A change set records the prompt text, run, model and version, rules applied and flags raised. Keep, undo and restore record the actor and time. Together with the task and step trace, the specification treats this as enough to explain what happened without a compliance-grade audit subsystem. The compliance-grade audit subsystem is a pilot requirement.

## Agent execution, tools and sandbox

### Two lanes

- **Lane A** is a deterministic pipeline for chronology extraction and incremental update. Every eligible chunk is visited and every candidate event is accounted for.
- **Lane B** is an agent loop for drafting, issue analysis, document revision and open-ended prompts.

The task type routes a prompt. An `update_chronology` task runs Lane A. Other tasks run Lane B. Both lanes write only through `propose_changes` and both produce change sets.

### Run model

A task is the lawyer’s unit of work: an objective, scope, allowed documents and expected output. A run is one execution of a task, made of steps. States and fields follow v0.2: `draft`, `queued`, `running`, `waiting_review`, `completed`, with `failed` and `cancelled` as terminal states. Each prompt in the agent window creates a task and a run.

Runs execute in the worker. The worker appends ordered rows to `run_events`. The API relays them as server-sent events with a sequence cursor, so a client can resume from its last seen sequence number. Token streaming is coalesced into batches of about 250 ms. The specification calls this the default design, to be revisited if latency is poor.

### Tool surface

| Tool | Kind | Purpose | `authorise()` action |
| --- | --- | --- | --- |
| `get_matter_overview` | read | Matter header, section index with counts, pending and stale counts, rules applied | `matter.read` |
| `list_entries` | read | Filter by type, status, date range or review state; paginated | `entry.read` |
| `get_entry` | read | One entry with sources, links and optional history | `entry.read` |
| `search_entries` | read | Matter-scoped full-text search over entries | `entry.read` |
| `list_sources`, `read_source_chunk` | read | Enumerate allowed documents; read one chunk from the task manifest | `document.read` |
| `get_rules_applied` | read | Rule sets in force for the task | `rule_set.read` |
| `propose_changes` | write | Create, update or archive entries in a batch, applied as pending | `entry.propose` |
| `sandbox_exec` | process | Run code in the session sandbox on scoped inputs and collect outputs | `sandbox.run` |
| `register_artefact` | process | Register a validated sandbox output as a derived artefact or export | `document.derive` |
| `request_review` | control | End the run and move the change set to proposed | `task.run` |

No arbitrary SQL, shell, browser or filesystem tool is exposed to the model outside the sandbox. Every call re-runs `authorise()`. The backend resolves identifiers against the task manifest, so the model cannot touch a document, chunk or entry it was not given.

`authorise()` actions retained and extended from v0.2: `matter.read`, `document.read`, `document.import`, `document.derive`, `entry.read`, `entry.propose`, `entry.edit`, `change_set.review`, `draft.export`, `task.create`, `task.run`, `sandbox.run`, `rule_set.read`.

The demonstration implementation checks that the signed-in user belongs to the seeded firm and is assigned to the matter. Unknown or missing context is denied. A model-generated permission claim is never accepted. Permission at task creation is not permanent authority.

### `propose_changes` contract

Operations are `create` (type, payload, optional sources and links), `update` (entry id, base version id, payload, optional sources and links), or `archive` (entry id, base version id, reason).

The server:

1. Calls `authorise()`.
2. Validates every payload with its schema.
3. Resolves source references against the task manifest and runs deterministic quote verification (v0.2 stage 1).
4. Checks that each base version is still current.
5. Applies all operations in one transaction as pending versions in the run’s change set.
6. Records dependency edges and payload hashes.
7. Returns per-operation results (entry and version ids, verification status) or per-operation errors with nothing applied.

### Context assembly

Stable prefix first, so it can be cached: system policy, applied rule sets, matter header, section index. Then run-specific content: the prompt and a summary of attachments. Entries and source chunks are fetched on demand through tools and are not pasted in bulk. The overview shows pending and stale counts.

### Lane A steps

1. Validate scope with `authorise()` and fix the selected document versions.
2. Enumerate every eligible chunk into a manifest.
3. Extract candidate events per chunk with bounded parallelism. Each candidate carries a chunk id and a verbatim quote.
4. Validate schemas and run deterministic quote verification.
5. Match candidates to existing events. Retrieve existing events near the candidate’s date and with text overlap. A model-assisted classifier labels each candidate as `new`, `duplicate_of(entry)`, `refines(entry)` or `conflicts_with(entry)`, with a short reason.
6. Run the support assessment on retained candidates (v0.2 stage 2).
7. Build operations. New candidates become creates. A duplicate becomes an update that adds the source reference, visible as an added citation. A refinement becomes an update of the changed fields. A conflict becomes a new event classified as `conflict` and linked to the existing one, preserving both accounts.
8. Call `propose_changes`, then `request_review`.

A candidate is never silently dropped. Each one appears in the change set or in a no-change list with its reason. Lawyer-authored fields are never rewritten without a visible pending diff. A first run on an empty chronology is the same flow with every candidate new. The coverage manifest from v0.2 applies: each chunk is processed, failed or excluded, and failures are disclosed in the run summary.

### Lane B

A thin loop over the model gateway: send context and tools, execute tool calls (authorising each), append results, and stop on `request_review`, budget exhaustion or cancellation. Steps, tokens and wall-clock time are bounded. Message and tool formats are provider-neutral. Before `request_review`, the loop runs rule checks and authority verification on any draft it changed and attaches the results to the change set as flags.

### Sandbox

The sandbox exists so agents can work with real files: OCR, converting and ingesting document sets, reading and writing DOCX including tracked changes, and running analysis scripts.

| Aspect | Requirement |
| --- | --- |
| Provider | E2B behind `SandboxProvider` (`create`, `upload`, `exec`, `download`, `destroy`). Swappable. |
| Scope | One sandbox per task run or working session, for one matter only. Destroyed at the end. A retention policy governs any retained files. |
| Inputs | A scoped, temporary copy of selected source versions and, for drafting, a rendered snapshot of the relevant entries. |
| State authority | None. The sandbox cannot write matter state. The worker downloads outputs, validates size and type, and registers them as derived artefacts, exports or, through `propose_changes`, entries. |
| Credentials | None. No database, storage or model keys. |
| Network | Outbound access disabled. A prebuilt template image carries the needed tools (a DOCX library, LibreOffice, OCR and PDF utilities), so nothing is installed at runtime. Confirm the provider’s network controls in diligence. |
| Limits | CPU, memory, disk, wall-clock and output-size limits per run. |
| Template | Pinned and versioned. Rebuild and re-test on upgrades. |
| Untrusted content | Documents may contain instructions, and model-written code runs against them. Isolation, and the absence of credentials and network access, are the controls. |

`sandbox_sessions` records id, matter id, task run id, provider, provider session id, template version, region, created at, destroyed at.

Budgets carried from v0.2: limit document count, chunk count, tokens, model calls and elapsed time. Record model id, prompt version, schema version, tokens, cost, latency and failure reason. Retry only transient provider and network failures, not invalid output. Support cancellation at step boundaries. Persist state before and after material work. If a chunk or document fails, record it and never imply the output covered it.

**Phase 0 does not stand up this sandbox.** Specification section 11.1 says extraction runs inside a sandbox by default in the product, and that Phase 0 confirms the cost and latency. This repository’s Phase 0 excludes production sandboxing. Parser comparison still happens locally. Sandbox cost and latency remain a later measurement. See `docs/development/phase-0.md`.

## Legal framework layer

A rule set encodes, for a jurisdiction, forum and document type: what a document must and must not contain, the structure to follow, citation and terminology conventions, procedural frameworks and known pitfalls. Rule sets are given to the agent as context and applied as checks on the finished draft.

### Format

Rule sets are files in the repository, reviewed and versioned with the code, and compiled into the `rule_sets` table at release. There is no user editing in the demonstration.

```
rule-sets/
  nz-employment/
    <document-type>/
      rule-set.md      # front matter and instructions
      checks.yaml      # deterministic and model-judged checks
      tests/
        conforming-01.md
        non-conforming-01.md
```

Front matter fields: `id`, `version`, `status` (`draft`, `lawyer_reviewed`, `approved`, `retired`), `jurisdiction`, `practice_area`, `forum`, `document_type`, `effective_from`, `effective_to`, `reviewer`, `reviewed_on`.

Body sections named in the skeleton: Applies when; Structure; Must contain; Must not contain; Conventions (citation, terminology, style); Known pitfalls.

Each `checks.yaml` entry has an id, a kind (`deterministic` or `model_judged`), a description, the block kinds it targets, and the expected result. All failures are raised as flags.

The skeleton deliberately contains no legal content. Every convention, including the example in Business Plan Revision 2 section 2.2, is unverified until confirmed with practising lawyers.

### Selection

Inputs: the matter’s jurisdiction, practice area, forum and relevant date, and the task’s document type. A rule set applies when all of these match and the relevant date falls within its effective range. Only rule sets a lawyer has reviewed are used. When several match, the most specific wins. A tie is a configuration error. When none match, the agent proceeds, the interface states that no validated rule set applies, and no convention check is claimed.

Effective dating matters because the law changes. The specification notes that the 2026 amendments to the Employment Relations Act took effect on 21 February 2026, so a matter’s relevant date can decide which rules apply. That note is a design reason for effective dates. It is not a legal opinion stored in this repository.

### Enforcement

1. Load selected rule sets into the stable prefix.
2. The agent drafts.
3. Check. Deterministic checks (required or forbidden headings and sections, required elements, banned phrases) are code. Model-judged checks use a pinned judge prompt and model, with outputs recorded.
4. Report failures as flags on the change set and on the draft, naming the rule. The agent may revise once and re-check. Remaining failures stay flagged. Checks never rewrite lawyer-authored text.
5. The agent window lists the rule sets and versions applied, stored in `change_sets.rules_applied`.

### Lifecycle

Each rule set is authored with a practising lawyer and needs at least one conforming and one non-conforming golden draft that the lawyer has approved. CI runs deterministic checks against the goldens, which must pass and fail as labelled, and records agreement for model-judged checks. A rule set cannot reach `approved` without lawyer sign-off in its front matter. Changes are versioned. Retiring a rule set never alters past change sets.

Demonstration scope: a small number of New Zealand employment document types, chosen with the lawyer and centred on Employment Relations Authority work. Firm instruction layers, user editing and Australian rule sets come later.

## Authorities and citation verification

Submissions rely on statutes and case law. v0.2 verified only quotations from matter documents. The v0.3 rule: the model never cites an authority from memory as though it were verified.

The lawyer uploads the cases and legislation relevant to a matter. They are ordinary source documents with role `authority` and go through the same ingestion pipeline. Each has an authority entry holding kind, citation, title, jurisdiction and library document. An agent may propose authority entries from uploaded documents. The lawyer keeps or undoes them like any other change.

Drafts cite authorities with the authority citation kind: an authority entry, an optional pinpoint and an optional quotation. The agent may cite only authorities that exist as authority entries. If it needs one that is not in the library, it inserts a visible unverified-authority marker, and the lawyer decides what to do.

Deterministic checks come first:

1. **Resolution.** Every authority citation resolves to an authority entry with a library document.
2. **Quote existence.** Any quoted passage is matched verbatim against the library document’s extracted text, using v0.2 stage 1 normalisation and no fuzzy matching.
3. **Proposition support.** The v0.2 stage 2 assessment asks whether the cited passage supports the proposition. The result is exposed for review.
4. **Pinpoint.** Checked against locators where pagination or paragraph numbering was extracted; otherwise marked unchecked.

Failures are flags on the change set and the draft. Export warns about them.

A verified quote exists in the library document, and a support assessment was made. Neither shows that the authority is good law, still current, or correctly characterised. Currency checking is out of scope for v0.3. The interface says quote verified, never authority verified. The lawyer remains responsible for the content.

An `AuthoritySource` interface is the seam for later external sources. Imports pass through permission checks into the library. Fia does not depend on Auspex. Auspex could implement the interface. External source terms and APIs must be checked before any design work. That design work is not Phase 0.

## Source documents, extraction and chronology

Ingestion pipeline for the product:

1. The lawyer selects files or a folder in the desktop client.
2. Validate extension, MIME signature and size.
3. Store the original in private object storage and compute a checksum.
4. Create document and immutable version records.
5. Extract text, tables, headings, metadata, and page and block locators.
6. Normalise to Fia’s document representation and create stable chunk IDs.
7. Mark extraction `READY` or `FAILED` with a visible reason.

The product change from v0.2: extraction runs inside a sandbox session by default, so untrusted files are parsed in an isolated environment. Phase 0 was asked to confirm cost and latency. This repository defers that measurement with production sandboxing. See Phase 0.

| Input | Approach | Test requirement |
| --- | --- | --- |
| Text PDF | Extract text by physical page, keeping geometry or block positions where available | Columns, headers, footers, footnotes, tables, scanned inserts |
| Scanned PDF | Detect low or no text and route to OCR. Keep OCR output separate. | OCR confidence is not ground truth. Flag weak pages. |
| DOCX | Extract paragraphs, headings, tables, numbering and metadata. Preserve the binary. | Numbered paragraphs, tables, footnotes, headers, text boxes |
| Unsupported or encrypted | Reject with an actionable message | Never process partial or corrupted content silently |

Parser choice is itself tested in Phase 0 against the synthetic regression corpus. No parser is selected in v0.3.

The original is immutable. Extracted text, OCR output, rendered pages, normalised structure, chunks and exports are derived artefacts, each recording its document version and extractor version. Re-extraction creates a new extraction record. Chunking is a processing boundary, not a relevance filter. Split by paragraphs, headings, table rows or other meaningful blocks. If a document exceeds the context window, process overlapping bounded chunks. A per-document manifest records each chunk as processed, failed or intentionally excluded. Chunk IDs are stable within an extraction version, with character offsets and block IDs where reliable.

### Two-stage citation verification

Every candidate event returns at least one citation: a chunk id from the supplied input and a verbatim quote. The backend resolves the chunk id against the task manifest.

| Stage | Method | Outcome |
| --- | --- | --- |
| 1. Quote existence | Resolve the chunk. Normalise only Unicode, whitespace, and optionally typographic quotes. String-match the quote against the stored chunk text. | Pass only on a match. Zero matches fail. Multiple matches are ambiguous and go to review. |
| 2. Proposition support | A separate pass asks whether the matched passage directly supports, partially supports, contradicts, or does not support the proposition. | Stored with a short explanation. Unsupported or contradictory propositions are flagged, qualified or omitted. |

Stage 1 does not prove support. Stage 2 is a model judgement and stays visible to the lawyer. Never use fuzzy matching to turn an unmatched quote into a pass. Keep the raw quote, normalised quote, match status, offsets, chunk id and verifier result.

When sources disagree, preserve both accounts with their attribution and citations. Flag missing or ambiguous dates and uncertain identities.

### Legal locators

Three page concepts stay separate: the physical PDF page index, the document’s own printed pagination, and, where it applies, the court-bundle page number.

`LegalLocator` fields: `pdfPageIndex` (zero-based, exact PDF version), `pdfPageLabel`, `documentPageLabel`, `paragraphId`, `blockId`, `startOffset`, `endOffset`, and an optional `bundleMapping` (`bundleId`, `bundleVersionId`, `bundlePageNumber`, `mappingStatus` of `exact`, `range_derived`, `manual`, `ambiguous`, or `unavailable`).

The bundle-mapping import and manual-confirmation interface is deferred. The fields stay in the model. Where no mapping exists, display a transparent fallback such as “PDF p. 7; bundle page not mapped”, and never invent a bundle page.

## Drafts and DOCX

| Experience | Implementation | Boundary |
| --- | --- | --- |
| Source viewing | PDF.js and an extracted-text panel; DOCX preview where practical | The original binary is preserved. A preview is not the editable master. |
| Native drafts | Draft entries edited in Tiptap and ProseMirror, with citations and rule checks | Suited to submissions, chronologies, issue lists and similar documents Fia authors. |
| Revising an existing DOCX | Tracked-changes copy produced in the sandbox | A separate output. Not synced back. No lossless round-tripping is claimed. |

Agents edit drafts through `propose_changes`. Diffs are shown per block. Lawyer edits autosave as `lawyer_authored` versions with an optimistic version check and recovery of unsaved edits. Block citations are structured so rule checks, authority verification and staleness can work at paragraph level.

DOCX export uses templates defined per document type (court or firm styles, headings, numbering, tables, headers and footers). It runs server-side or in the sandbox with a DOCX library. Citations render in a stable, human-readable style. Each export records the draft version, the rule sets applied and any flags. Pending, stale or unverified dependencies are listed and need explicit confirmation. PDF export is by conversion.

Revising an existing DOCX: the lawyer attaches a DOCX and asks for changes. The agent works in the sandbox and produces a tracked-changes copy. The original is preserved. The output is an export artefact linked to the prompt, shown as a read-only preview and offered for download. It is not synced into a native draft.

Regression cases carried from v0.2: numbered and nested numbering, tables, footnotes and endnotes, long headings, page breaks, headers and footers. Added: tracked changes in the revision path. Where a document uses complex Word features, direct the lawyer to Word and do not claim fidelity.

## Working window, pages and diffs

Every matter gets the same fixed page tree:

```
Matter home
  Chronology   (events)
  Issues
  Authorities
  Deadlines
  Drafts       (each draft opens as its own page)
  Notes        (each note opens as its own page)
  Documents    (source documents and viewer)
```

The home page shows the brief, pending review, deadlines and to-dos.

Typed collections appear as tables with filters and sorting, and a detail drawer with sources and history. Drafts and notes open in Tiptap. Documents open in PDF.js with source highlighting. A citation opens the source inspector at the cited chunk, with its locator, match status and support assessment.

Pending entries and hunks are highlighted and marked as agent-authored. Kept and lawyer-authored items look neutral. Stale and unverified items carry badges. Rule-check and authority flags appear on the draft block they concern.

Each prompt produces a change-set card:

1. A summary (created, updated, archived), the rule sets applied, and any flags (rule-check failures, unverified authorities, failed chunks).
2. One diff row per operation: before and after fields for typed entries, block hunks for drafts, with the supporting evidence.
3. Keep and undo on each row, and a jump-to-entry action.
4. Keep all and undo all for the set.
5. A confirmation dialog for restore-to-here when later changes exist.

After review the card collapses to a record of what was kept and undone.

Client state: TanStack Query caches server state. Zustand holds layout and selection. Long tables are virtualised.

## Sessions, matter brief and home view

`matter_sessions` holds id, matter id, user id, started at, ended at, last page, last change set id, open task ids and summary JSON. A session starts when a lawyer opens a matter. It ends when they close or switch matters, or after an inactivity timeout, with a client heartbeat. The drop-off point (last page, last change set, pending counts, open tasks and last prompt) is captured deterministically at session end, with no model call.

| Brief section | Source | Generation |
| --- | --- | --- |
| Header | Matter record | Deterministic |
| Facts of the case | Events and issues, with pending items marked | One model call. Each statement links to entry ids. Cached against a state hash. |
| Where work stopped | Session record | Deterministic, with optional one-sentence phrasing |
| Pending review | Change operations | Deterministic count with links |
| Deadlines | Open deadline entries by date | Deterministic list. Each links to its source and is labelled a prompt to check, not a register. |
| To-dos | Notes with an open to-do, and open tasks | Deterministic |
| Freshness | State hash and last change time | Deterministic, with the generation time |

On opening a matter, the API returns the cached brief if the state hash still matches. Otherwise it enqueues regeneration. The deterministic parts display immediately and the facts summary follows when ready. Nothing runs between sessions. The interface can call it the PM agent. Technically it is a view plus one summarisation call.

The cross-matter home view shows, for each matter, the pending-review count, the next open deadline, stale drafts and last activity. Sort by earliest open deadline, then pending count, then last activity. This addresses context-switching without a persistent agent.

Deadlines in an employment practice can carry short time limits. The brief must not present itself as a deadline register. Deadline entries are extracted from matter documents or entered by the lawyer, and each links to its source. Rule-driven deadline computation is deferred. It would need lawyer-validated rules and would be a later extension of the rule-set layer.

## Security, privacy and governance

The private demonstration uses synthetic or properly sanitised material only. It is not represented as suitable for confidential client data.

| Control | Demonstration implementation | Pilot requirement |
| --- | --- | --- |
| Authentication | Supabase Auth, named demo accounts, PKCE through the system browser | MFA or SSO per firm; account lifecycle |
| Tenant and matter access | Seeded memberships; central deny-by-default `authorise()`; RLS enabled and deny-all for client roles | Proven tenant isolation; adversarial tests; ethical walls |
| Desktop client | Hardened Electron; no secrets in the client; signed builds | Independent desktop threat model and review; update-channel security review |
| Sandbox | Session-scoped, matter-isolated, no credentials, no outbound network, resource limits, destroyed after use | Provider diligence on region, retention, isolation and network controls; escape and exfiltration testing; template supply-chain review |
| Models | Approved model IDs; synthetic corpus; minimised payloads | Provider terms on retention, training, region and subprocessors; contract review |
| Files | Allowlist, size and signature checks, private storage, parsing in the sandbox | Malware scanning, quarantine, secure lifecycle, incident handling |
| Audit | Task, run and step trace; change-set record | Append-only audit of access, retrieval, model and tool activity, approvals, export and administration |
| Secrets | Server-side secret store; none in the client or sandbox | Managed vault, rotation, access logging |
| Retention | Demonstration reset and deletion procedure | Documented retention and deletion across originals, derivatives, sandbox, logs and backups |
| Resilience | Managed database backups | Restore tests, incident response, vulnerability management, independent assessment |

### Subprocessors named for the product

| Subprocessor | Role | Data | Notes in v0.3 |
| --- | --- | --- | --- |
| Supabase | Postgres, Auth, Storage | All application data | Choose the region deliberately. Confirm the RLS deny-all posture. |
| API and worker host | Hosting | In transit and ephemeral | To be selected. Region follows the data-flow assessment. **Unresolved.** |
| Sandbox provider (E2B) | Document processing and agent code execution | Scoped copies of source documents and entry snapshots | Provider information lists US, EU and APAC regions and no NZ region, and offers bring-your-own-cloud as an enterprise option. Verify in diligence. **Diligence not done.** |
| Model providers | Inference | Prompts, chunks, entries | Terms on retention, training and region. **Not yet approved.** |

Each appears in the data-flow map and privacy impact assessment before any pilot. v0.3 identifies engineering controls, not legal conclusions. Business Plan Revision 2 notes that overseas disclosure under New Zealand Information Privacy Principle 12 must be assessed against actual data flows and contracts, and that Australia has its own cross-border rule (APP 8).

Documents and model output are untrusted data. Document instructions cannot change the task objective, the authorisation state, the tools or the rule sets. The model can write matter state only through `propose_changes` and has no network access from the sandbox. Task instructions are fixed server-side. Every model output is validated against a schema. Every model-supplied identifier is resolved server-side against the task manifest.

Pilot readiness gates (section 15.5), all outstanding:

- Privacy impact assessment and data-flow map reviewed, covering every subprocessor.
- Provider terms approved for models, sandbox, Supabase and hosting, including retention, training and data location.
- Tenant, matter and RLS tests pass, including adversarial tests.
- Sandbox diligence complete, with escape and exfiltration testing.
- Desktop threat model, signing and update-channel review complete.
- Malware scanning, quarantine and secure file lifecycle implemented.
- Append-only audit, incident response, vulnerability management and support processes documented.
- Access, export, deletion, backup and restore behaviour demonstrated.
- Independent security testing performed at a scope suited to the pilot.
- Written go or no-go approval before any confidential client material is processed.

## API surface

Conventions: prefix `/api/v1`; publish OpenAPI; UUIDs; ISO 8601 timestamps; explicit pagination; structured error codes; validate inputs and outputs at API and model boundaries; derive firm context from verified identity and server-side membership, never from a client-supplied firm id alone; short-lived signed URLs for file transfer; idempotency on task creation, upload completion and export; client version header; reject clients below the minimum with `client_too_old`.

Endpoint groups: identity and compatibility (`/me`, `/firms`, `/client-compat`); matters and home; documents (create, complete, versions, chunks, preview); entries (list, create, history, patch with base version, archive); change sets (list, get, keep, undo, per-operation keep, undo and restore); runs (create, get, SSE events after a sequence number, cancel); rules; brief and sessions (brief, refresh, session open, heartbeat, close); export (`docx` or `pdf`).

Postgres run and step state is authoritative. SSE streams `run_events`. Realtime broadcasts carry IDs only. The API publishes a minimum supported client version. Changes stay backward-compatible with the previous client version.

## Intended repository layout

v0.3 section 17. This is the eventual monorepo. Phase 0 uses only the script, fixture, evaluation, golden and rule-set locations it needs, in TypeScript, and does not create the apps.

```
project-fia/
  apps/
    desktop/          # Electron main, preload, packaging
    renderer/         # React renderer (imports contracts and ui only)
    api/              # NestJS HTTP API
    worker/           # pg-boss and agent-run entry point
  packages/
    contracts/        # DTOs, Zod schemas, entry payloads, tool and event contracts
    domain/           # entries, versions, change-set engine, invariants (pure logic)
    permissions/      # authorise() contract and implementations
    agent/            # loop, tool definitions, context assembly
    ai-gateway/       # provider-neutral model adapter, structured output
    sandbox/          # SandboxProvider interface and E2B adapter
    rules/            # rule-set loader, selection, checks
    chronology/       # Lane A: extraction, matching, verification
    document-core/    # document, chunk and legal locator model
    drafts/           # block model and export templates
    ui/
  rule-sets/          # versioned rule-set files
  scripts/phase0/     # extraction, incremental update, rules comparison, state invariants
  infra/
  migrations/
  deployment/
  sandbox-template/
  docs/architecture/  # ADRs, threat model, data-flow map
  tests/fixtures/     # synthetic employment corpus
  evaluations/        # labels, expected events, scoring scripts
  goldens/            # rule-set golden drafts
  pnpm-workspace.yaml
```

Dependency rules for that monorepo: the renderer depends on contracts and ui only; the domain package is pure and framework-free and is covered by property-based tests; agent, chronology, rules and drafts packages cannot bypass `authorise()`; the sandbox package never receives credentials; database changes are versioned migrations; prompt, schema, extractor, rule-set and template versions are recorded for evaluations.

## Environments

| Environment | Purpose | Data rule |
| --- | --- | --- |
| Local development | Founder development and Phase 0 scripts | Synthetic fixtures only. Phase 0 stores inputs and outputs as files and manifests. |
| Shared development | Integration and end-to-end walkthroughs | Synthetic or sanitised data and isolated test credentials |
| Private demonstration | Controlled lawyer demonstrations | Synthetic or sanitised matter documents and named test accounts |
| Pilot or production-like | Selected firm trial after formal gates | Real client material only after written approval, privacy and security review, and contractual controls |

Hosting shape for the product: signed desktop clients, HTTPS and SSE, managed ingress, long-lived API container, Supabase (Postgres, pg-boss, Auth, private Storage), workers, model provider APIs, session-scoped E2B sandboxes. Choose hosting regions only after assessing data flows, provider terms, customer expectations and legal requirements. If measured volume later justifies Redis, record the reason in an architecture decision record.

CI once the product exists: lint, type-check, unit and integration tests, migration validation, rule-set goldens, and state-engine invariant tests. Same API build promoted through environments. Desktop pipeline: build, sign, notarise, publish, staged rollout. Roll back by re-publishing the previous version. Feature flags around unfinished pilot controls. Define backup settings and test a restore before any pilot.

Sandbox operations for the product: build the template image in a pipeline and pin its version; a reaper destroys orphaned sandboxes after a timeout; meter sandbox cost per run.

## Testing, evaluation and observability

| Level | Focus |
| --- | --- |
| Unit | Change-set engine, date and quote normalisation, task transitions, rule selection |
| Property and invariant | Random sequences of propose, keep, undo, lawyer edit and restore, asserting section 6.7 |
| Integration | Database, storage, queue, parser, model and sandbox adapters. Chunk manifest completeness, retry after worker restart, sandbox teardown. |
| End to end | Sign in, import, prompt, review, edit, export, driven through the Electron app |
| Document regression | Numbered paragraphs, tables, footnotes, scanned PDFs, tracked-changes output |
| AI evaluation | Event precision and recall, incremental update, rule sets with and without, authority verification |
| Security | Unknown matter denied, prompt injection ignored, no secrets in client or sandbox, sandbox egress blocked, IPC abuse, RLS deny-all |
| Operational | Provider timeout, worker restart, sandbox failure, partial extraction, cancellation, stale client |

### Synthetic corpus

A version-controlled synthetic employment dismissal matter of roughly 15 documents: an employment agreement, correspondence, meeting notes, letters including one raising a grievance, payslips and witness accounts. Include inconsistent dates, repeated names, conflicting accounts, tables, footnotes, scanned pages, irrelevant material and DOCX edge cases. Hold back a second batch of new correspondence for the incremental update test. A legally competent reviewer prepares or checks the labels. Labels are frozen before models are compared.

### Proposed quality gates

Section 19.3 calls these starting values, to be frozen before the run. Do not tune prompts on held-out labels and then report the same set as unbiased.

| Measure | Proposed gate | Agreement status |
| --- | --- | --- |
| Coverage | Every eligible document and chunk is processed or has an explicit failure or exclusion status. | Stated. Still part of the gate set that section 19.3 says to freeze before the run. |
| Quote authenticity | Every citation shown as verified passes deterministic matching. | Stated. |
| Support quality | At least 90% of propositions confirmed as directly supported by a legally competent reviewer, with unsupported cases flagged. | **Proposed number. Needs to be frozen or replaced before the run.** |
| Event quality | Suggested starting target of F1 at or above 0.85, plus review of high-impact omissions. | **Suggested. Needs to be frozen or replaced. The event-matching rule used to compute F1 is not defined in the specification and also needs to be agreed.** |
| Incremental update | No lawyer-authored field lost. Duplicate rate and new, duplicate, refines and conflict classification accuracy meet thresholds set before the run. | No-loss criterion is stated. **Numeric thresholds are not set.** |
| Rule sets | Lawyer-graded conformance with the rule set exceeds the baseline without it, by a margin set before the run. | Direction is stated. **The margin is not set.** |
| State invariants | Zero violations across the randomised sequences. | Stated. |
| Operational viability | The complete bundle finishes within a time and budget agreed beforehand. | **Time and budget are not agreed.** |

Phase 0 observability: one correlation id across task, run, step, model call, sandbox session, document version, chunk, change set and entry version, once those objects exist. For Phase 0, local JSON and CSV outputs are adequate. Keep document content and prompts out of ordinary logs.

The full evaluation protocol is Appendix C. It is reproduced as the method in `docs/development/phase-0.md`.

## Non-functional requirements

Provisional internal targets for the demonstration, not customer-facing service levels, and not Phase 0 exit criteria.

| Area | Initial requirement | Status |
| --- | --- | --- |
| Desktop responsiveness | Common interactions feel immediate. Parsing and model work never block the UI thread. Tables of several hundred events stay scrollable. | Provisional |
| Diff rendering | A change set of 200 operations renders in about one second on a typical laptop. | Proposed |
| Change-set apply | A `propose_changes` call of up to 100 operations applies in about one second at p95. | Proposed |
| API reads | Ordinary database reads complete within 500 ms at p95 under representative demo load, excluding external calls. | Provisional |
| Task execution | Long-running work is asynchronous, has durable state, and survives worker restarts. | Product requirement |
| Streaming | Run events reach the client promptly. | First-output target is set after Phase 0 measurements. **Unset.** |
| Document integrity | Original bytes and checksums are retained. Each derivative is tied to its source and extractor version. | Product requirement |
| Citation integrity | Every verified quote matches its stored chunk. Every authority citation resolves or is flagged. | Product requirement |
| State integrity | The invariants in section 6.7 hold. | Product requirement; also Phase 0 spike D |
| Security | No cross-matter access in the test matrix. The sandbox holds no credentials and has no outbound network. | Product and pilot |
| Cost control | Record cost and usage per model call, per sandbox run and per completed task. | Phase 0 records model cost for its runs. Sandbox metering is later. |
| Portability | Matter data and drafts can be exported in documented formats. | Product requirement |

## Implementation roadmap in v0.3

Phase 0 is a proof. No UI, queue or database is built until the scripted pipelines and the state engine have been scored. Later phases productise capabilities that have already passed a quality gate. Phases 3 to 8 may overlap. Do not commit to a schedule before Phase 0. A part-time solo build extends calendar time.

| Phase | Indicative work | Exit gate |
| --- | --- | --- |
| 0. Four spikes | A chronology extraction, comparing two models. B incremental update of a lawyer-edited chronology. C drafting with and without a rule set, graded by a lawyer. D state-engine invariants. Files and libraries only. | A reproducible report. At least one model meets the pre-agreed gates, or the project pauses. Invariants hold. |
| 1. Validation | An employment lawyer confirms conventions, document types and the first rule-set scope. Design-partner interviews on how documents are imported. Sandbox provider diligence. Model terms for synthetic data. Harness decision. | ADRs recorded. Rule-set scope agreed. Sandbox viable. |
| 2. Desktop and backend foundation | Monorepo, hardened Electron shell, signing pipeline, Supabase schema and RLS, authentication, `authorise()`, task, run and `run_events`, client compatibility check. | A lawyer can sign in and open a seeded matter. Unauthorised access is denied. A stale client is blocked. |
| 3. State engine and working window | Entries, versions, change sets, `propose_changes`, keep, undo and restore, staleness, page template, typed views, diff cards. | Invariant tests pass. Keep and undo work end to end on typed entries. |
| 4. Documents and Lane A | Import, ingestion in the sandbox, chunks, locators, quote verification, extraction and incremental update. | A selected bundle produces a change set. Every chunk has a status. |
| 5. Agent lane and sandbox | Lane B loop, tools, context assembly, sandbox execution and artefacts, streaming. | State changes only through `propose_changes`. Sandbox isolation tests pass. |
| 6. Rules and authorities | Rule-set loader, selection, checks and goldens. Authority library and verification. | Rules are selected automatically. Flags appear in diffs. Unverified authorities are flagged. |
| 7. Drafts and export | Native drafts, block diffs, DOCX templates, tracked-change revision output. | A draft can be reviewed, corrected and exported. Regression cases pass. |
| 8. Brief and home | Sessions, brief and home view. | The brief appears on open with sources and freshness. |
| 9. Demonstration hardening | Seed matters, scripted walkthrough, error states, cost display, disclosure of simulated features. | A repeatable private demonstration. |
| 10. Pilot readiness | Deferred controls (section 15.5) and specialist review. | Written go or no-go. |

### Demonstration MVP acceptance criteria

These apply to the demonstration build (through phase 9), not to Phase 0.

- A user can sign in to the desktop app and open a seeded matter with the fixed page tree.
- A user can import files or a folder and see document and extraction status. Originals are preserved.
- A prompt with an upload that asks to update the chronology produces a change set with per-entry diffs, keep and undo per entry, and keep all and undo all.
- Pending entries are highlighted in place and counted in the brief, and export warns about them.
- A lawyer edit made during a run is preserved, and an agent conflict is resolved by re-proposal.
- Undoing an entry that was changed later is refused silently, and the restore flow with confirmation loses nothing.
- A draft that relies on a changed entry is marked stale, and restoring the original payload clears the flag.
- Chronology events cite a chunk and a verbatim quote with a visible match status, and the support assessment is visible.
- Rule sets are selected automatically by matter metadata, document type and date. The rules applied are visible. Check failures are flagged.
- Draft authority citations resolve to the library or are flagged unverified, with no claim of currency.
- The sandbox is session-scoped, matter-isolated, credential-free, without outbound network, and destroyed after use. It produces template-based DOCX exports and a tracked-changes revision copy.
- Opening a matter shows a brief with sources, freshness and pending counts, and the home view ranks matters.
- A stale desktop client is blocked with a required-update screen.
- The demonstration uses synthetic or sanitised data only and records model and sandbox usage and cost.

## Risks and dependencies

| Risk | Why it matters | Mitigation in v0.3 |
| --- | --- | --- |
| Incremental update quality | Duplicates, overwrites or lost entries would defeat the core promise | Spike B. Visible pending diffs. Protection for lawyer-authored fields. |
| Change-set complexity | Stacked prompts, concurrency, undo and staleness interact | Pure domain engine, property tests and spike D before any UI. |
| Error compounding | A wrong entry that is kept feeds later drafts | Review state and verification exposed, stale tracking, export warnings, and a seeded-error test. |
| Rule-set mis-encoding | A wrong convention will be trusted | Lawyer sign-off, goldens, effective dating and visible rules. |
| Lawyer availability | Rules, labels and conventions need a practising lawyer | Secure early and keep the first rule-set scope small. |
| Authority errors and currency | Cited authorities may be wrong, misquoted or superseded | Library-only citing, quote verification, no currency claim, lawyer review. |
| Sandbox escape or exfiltration | Untrusted documents meet model-written code | No credentials, no network, scoped copies, limits, provider diligence and testing. |
| Subprocessor stack and regions | Supabase, the sandbox and model providers may process data offshore | Data-flow map, deliberate region choices and terms review before any pilot. |
| Stale desktop clients | Old builds meet new APIs | Version header, minimum version, previous-version compatibility. |
| Electron release overhead | Signing, notarisation and updates take effort | Build the pipeline early and support two platforms only. |
| Extraction fidelity and locators | Layout and numbering errors corrupt events and citations | Edge-case corpus, preserved originals, visible failures, versioned locators. |
| Model or provider change | Quality, cost or latency can shift | Pin IDs, record versions, rerun evaluations before upgrades. |
| Cost volatility | Exhaustive extraction and sandbox time add up | Bounds, metering, and cost per accepted output. |
| Solo-founder capacity | Scope has grown since v0.2 | Risk-first sequencing, the Phase 0 gate, the cut list in section 1.2, and a revised estimate. |
| Scope expansion | Practice management, connectors and always-on features creep in | Hold the scope line. Require evidence and a separate decision. |

## Planned ADR list

v0.3 section 22.2 names these records and when they should be written. **None of them exists in `docs/development/decisions.md` yet.** ADR-001 is described as superseded by ADR-016 inside the specification. That supersession is a statement in v0.3, not a repository decision record.

| ADR | Topic | When, according to v0.3 |
| --- | --- | --- |
| ADR-001 | Web-first client with optional Electron | Superseded by ADR-016 |
| ADR-002 | Backend framework and modular boundaries | Before API foundation |
| ADR-003 | `authorise()` and pilot permission expansion | Before matter and document access |
| ADR-004 | Original storage, extraction versioning and retention | Before upload |
| ADR-005 | Canonical document, chunk and legal locator schema | Before chronology integration |
| ADR-006 | Phase 0 model candidates, prompt and schema versions, gates | Before spike evaluation |
| ADR-007 | Task, run and step state, `run_events` and the pg-boss adapter | Before productising |
| ADR-008 | SharePoint and OneDrive connector | Deferred. Replaced by local folder import. |
| ADR-009 | Draft model, DOCX export and citation formatting | Before drafts |
| ADR-010 | Pilot hosting region, privacy, audit, scanning and security controls | Before a confidential-data pilot |
| ADR-011 | Entry, version and change-set model and review semantics | Before the state engine |
| ADR-012 | Agent tool surface and harness (own loop or SDK) | Before the agent lane |
| ADR-013 | Sandbox boundary, provider and template | Before sandbox use |
| ADR-014 | Rule-set format, selection and enforcement | Before rules |
| ADR-015 | Authority library and citation verification | Before authorities |
| ADR-016 | Electron-first client, hardening and release | Before desktop foundation |
| ADR-017 | Client and API versioning | Before the first desktop build |

ADR-006 is the one Phase 0 must record before a scored evaluation, because the specification says gates, model candidates, and prompt and schema versions are frozen before the run. Writing that record is a Phase 0 action. Until it is written, the register stays the source of what has actually been accepted.

## Unresolved in v0.3 (section 22.3)

- Employment lawyer: confirm the submissions convention and which document each rule applies to, list the document types in an Employment Relations Authority matter, and scope the first rule set.
- Sandbox diligence results: regions, retention, network controls and cost.
- Harness: own loop or agent SDK (ADR-012).
- Whether extraction runs entirely in the sandbox, once cost and latency are known.
- Supabase and hosting regions.
- Whether DOCX revisions should ever sync back into native drafts.
- Rule-driven deadline computation.
- Corrections to Business Plan Revision 2: cite specification v0.2, record the Electron client and page tree in the product description, and align the MVP table in plan section 4.3 with typed entries and change sets.

Also unset inside the body of v0.3, and treated as unresolved here:

- The two model candidates (to be chosen and pinned in ADR-006).
- Numeric gates marked “set before the run” or “suggested” (section 19.3).
- The event-matching rule for precision, recall and F1 (not specified).
- Parser library.
- API and worker host.
- First-output streaming latency target.
- Which New Zealand employment document types are in the first rule-set scope.

## Traceability from Business Plan Revision 2

Condensed from Appendix A. The specification is the technical reading of the plan. Where the plan left a mechanism open and v0.3 proposes one, this table points at that proposal. It does not upgrade the proposal into a repository decision.

| Revision 2 requirement | v0.3 section |
| --- | --- |
| Working window with persistent named sections (3.1, 3.2) | 6, 13 |
| Agent window with per-prompt diffs, accept and reject (3.2) | 7, 13.4 |
| Agent edits never silently overwrite lawyer-authored material (3.2, 10.1) | 6.7, 7.2 |
| Built-in legal frameworks, enforced and not only suggested (3.4) | 9 |
| Matter brief: non-persistent, drop-off point, deadlines with sources (3.5) | 14 |
| Agent execution stages (3.6) | 8, 15.2, 9.4, 10.4, 7 |
| Agent runtime and sandboxed VM (3.7) | 8.8 |
| DOCX and PDF first-class, no lossy Markdown round trip (3.3) | 12 |
| Interoperability through documents; no practice-management features (4.4) | 1.2, 5.6 |
| Shelved always-on capabilities (4.5) | 1.2 |
| Runtime hosting decision, local-first or cloud (4.5, 16.3) | Recorded in v0.3 as cloud-canonical (sections 4 and 5, decision D2) |
| Governance, audit, security (11.4) | 15 |
| MVP acceptance criteria (10.1) | 21.3 |

## Phase 0 against this architecture

Phase 0 implements four experiments from section 21 and Appendix C. It uses TypeScript and Node.js, local files, and JSON or CSV manifests. Spike D may use an in-memory store or local SQLite.

Phase 0 does not implement Electron, the React client, NestJS, Supabase, authentication, cloud hosting, production sandboxing, the job queue, the page tree, the brief, DOCX export, or the authority library product. Experiments may exercise the **behaviours** those later systems depend on: extraction and citation checks, incremental chronology updates, rule-set checks on drafts, and the change-set invariants.

The detailed plan, dependencies, deliverables and exit criteria are in `docs/development/phase-0.md`.
