# Business plan summary

Summary of **Project Fia Business Plan Revision 2**, prepared 13 December 2026.

This file is a working summary for the repository. The authoritative text is `Project_Fia_Business_Plan_Rev2.pdf` in this directory. If they differ, the PDF wins.

Revision 2 supersedes the working draft of 1 November 2026. Status of the plan: concept and commercial strategy. Assumptions require validation. The plan is not a fundraising memorandum, a legal compliance opinion, or a technical specification. Pricing, adoption targets, financial scenarios and roadmap dates are planning assumptions. They are not forecasts or customer commitments.

## What Revision 2 changed

| Area | 1 November 2026 draft | Revision 2 |
| --- | --- | --- |
| Product core | AI-native operating environment combining matter workspace, agents and practice operations | Workflow layer only: the working model of an AI code editor applied to legal work, on an agent runtime with sandboxed VM access. Practice-management features are out of the product. |
| Value propositions | Matter context, agent orchestration, governance, integrations, practice layer | Two: a persistent working window plus a separate agent window that edits it and shows diffs; legal frameworks and conventions built into the agent. |
| Core thesis | Differentiate through the matter model, orchestration, integrations and user experience | General-purpose desktop assistants already provide models that are good enough for legal work. Fia keeps the models and supplies a platform designed for legal work. |
| Target user | New Zealand private practices of roughly 3–50 lawyers | Lawyers using Claude Desktop, ChatGPT Desktop, or no AI. Sole practitioners and small firms lead. The ideal customer profile widens over time to sole practitioners and small-to-mid firms across most areas of law. |
| Wedge | Commercial litigation, then commercial advisory; Australia after New Zealand gates | New Zealand employment law only in the earliest releases; further practice areas next; Australia afterwards. |
| Practice operations | Time capture, task board and practice-system integrations in the MVP; billing, intake and client portal later | Out of scope. Interoperability is document import and export. |
| Matter continuity | Not covered | A matter-owning “project manager” agent produces a brief when a matter is opened, from persisted state and the previous session’s drop-off point. It is not persistent. |
| Always-on automation | Not covered | Email triage, background tasks and long-running task check-ins are shelved. |
| Competition | Clio, Smokeball, Harvey and Legora as the main categories | General-purpose AI desktop assistants are the primary alternative. Legal AI platforms are secondary. Practice-management systems are adjacent systems Fia coexists with. |

Unchanged from the November draft, and still subject to validation: the pricing hypothesis, market data, security and governance principles, and the Project Auspex relationship.

## Vision and thesis

**Vision.** The working environment in which lawyers direct AI agents to do legal work: a persistent workspace for each client matter, where documents, facts, arguments and drafts live as structured work, and agents that understand the jurisdiction and practice area make reviewable edits.

**Mission.** Make legal work more coherent and efficient so practitioners stop re-explaining the case and the conventions to a chatbot on every prompt.

**Thesis.** Fia is to legal work what an AI code editor is to software. The models are already good enough. The missing pieces are the interface and the domain knowledge around them. Access to good models is not a differentiator, because customers already have it.

| Today, in a general-purpose desktop assistant | Fia target experience |
| --- | --- |
| Facts, chronology and arguments sit as loose data in a thread and are reprocessed as tokens on later prompts | Persistent named sections in a working window. Agents read and edit the relevant section. |
| Outputs are copied elsewhere by hand. Changes are hard to see. | Agents edit persistent work products. Each change appears as a diff the lawyer can accept or reject. |
| Jurisdiction conventions apply only if the user states them or maintains a configuration file | Legal frameworks load for the jurisdiction, practice area and document type. |
| Returning to a matter means re-reading the thread | A matter brief summarises the facts, the last point of work, deadlines and to-dos when the matter is opened. |
| The user is tied to one assistant’s interface | Fia keeps the model behind the product and owns the workflow, state and conventions. |

### Product principles

- Persistent working data, in a governed matter record.
- Human direction and accountability. Agents execute delegated work. Practitioners retain legal judgment, approvals and external actions. Every agent edit is a reviewable diff.
- Workflow layer. Billing, time recording, trust accounting, calendars, CRM and client portals are outside the product.
- Legal conventions are part of the product and are verified, not only suggested in a prompt.
- Same models, with a platform designed for legal work.
- Interoperability through documents: DOCX and PDF in and out.
- Legal-grade governance: permissioning, provenance, auditability, confidentiality and output verification.

## Product shape

### Interface

The layout follows a code-editor pattern. Three regions:

| Region | Function | Representative contents |
| --- | --- | --- |
| Left: navigation | Matters and files | Matter list, folders, uploaded documents, search |
| Centre: working window | Persistent matter data and work products | Matter brief, chronology, established facts, legal issues, developing arguments, research notes, drafts, document tabs, version history, diffs |
| Right: agent window | Prompt, direct and review | Chat, file upload, agent and task tabs, execution status, sources, per-prompt diffs with accept and reject, approvals |

Where structure helps, sections are typed. A chronology entry carries a date, an event description, a source document, a pinpoint reference and a status, so an edit and a diff can target one entry and the entry can be traced to its source.

Worked example from the plan: the lawyer uploads files in the agent window and asks for a chronology update. The agent reads the chronology, adds or amends entries, the working window shows the result, and the agent window shows a diff for that prompt. The lawyer accepts or rejects each change. Agent edits do not silently overwrite lawyer-authored material. Nothing becomes accepted matter data until the lawyer has seen the change.

### Documents

Recommended strategy in the plan: a structured internal representation for matter sections; Markdown for suitable analytical work products; DOCX as a first-class format for formal legal documents. Preserve tracked changes, comments, footnotes, tables, styles, templates, version history and reliable PDF export. Avoid round-tripping complex legal documents through lossy Markdown conversion.

The technical specification later refines drafts, export and tracked-change revision. Those refinements live in `docs/architecture/technical-specification.md`. This plan does not fix the editor implementation.

### Legal frameworks

Rule sets are modular, organised by jurisdiction, practice area, forum and document type, and loaded from matter metadata and the task. A rule set states the structure a document should follow, what it must and must not contain, citation and terminology conventions, procedural frameworks and known pitfalls.

Rules are given to the agent as context and applied again as checks on the finished draft, because a prompt alone can be ignored. Each rule set is written and reviewed with practising lawyers, versioned, and evaluated against test drafts. The user can see which rules were applied. Australian rule sets are written for Australia, not adapted from New Zealand. A firm’s own instructions layer on top in higher tiers.

The illustrative New Zealand employment convention — submissions should set out the proposed legal issues and should not contain argument — is the founder’s current understanding. It is unverified. It may vary by forum and document type. It must be confirmed with practising lawyers before it is encoded. A convention encoded incorrectly is worse than none, because lawyers will trust it. Validation is a product requirement.

### Matter brief

Each matter has an agent that owns it. When the lawyer opens the matter, the agent produces a brief from persisted working data and a record of where the previous session ended. Nothing runs between sessions.

| Brief element | Requirement |
| --- | --- |
| Facts of the case | Concise statement from structured working data, linked to sources |
| Where work stopped | Last matter discussed and any open edits or tasks, from the session record |
| Deadlines | Identified in matter documents or entered by the lawyer, each linked to its source. They prompt the lawyer to check. They are not an authoritative deadline register. |
| To-dos | Outstanding tasks identified during work on the matter |
| Freshness | States when it was generated and reflects the matter as of the last session plus any later edits |

The brief supports the lawyer’s judgment. It is not a substitute for the firm’s diary or deadline systems.

### Agent execution

The primary unit of execution is a task inside a matter: an objective, scope, permitted sources, tools, expected output, review requirements and a recorded outcome. Agents may work across multiple documents. They do not receive unrestricted matter access by default.

| Stage | Expected behaviour |
| --- | --- |
| 1. Define | The lawyer prompts the agent or creates a task with an objective, scope and output type. |
| 2. Authorise | Resolve user and agent permissions, matter boundaries, permitted documents and tools. |
| 3. Plan | Decompose the work, identify missing information, and load applicable legal frameworks. |
| 4. Execute | Retrieve authorised context, use tools and the sandbox, and edit the relevant working-window sections. |
| 5. Verify | Automated checks for citations, source support, completeness, formatting and convention rules. |
| 6. Review | The lawyer inspects the diff and sources and accepts, edits or rejects each change. |
| 7. Record | Record task status, provenance, model and tool use, approvals and resulting versions. |

### Runtime and sandbox

The plan’s core build is an agent runtime with access to a sandboxed VM, so agents can work on real documents: DOCX with tracked changes, OCR, and bulk ingestion. Lawyers see the capability, not the machine.

- A sandbox is created for a working session or task, isolated to one matter, and reset or destroyed under a defined retention policy.
- Canonical state stays in Fia’s data layer. The sandbox receives a scoped, temporary view. Edits return as patches applied through Fia’s own tools, so diffs, versioning and provenance are preserved.
- The sandbox has no ability to send communications or file anything.
- Runtime and hosting choices are specified in Technical Architecture Specification v0.3, not in this plan.

### Model strategy

Frontier models that lawyers already know stay behind the product. A provider abstraction is an architectural objective so models can be selected or routed by task type, cost, latency, quality and contractual constraints. Model independence is an objective, not a claim that models are interchangeable. Bring-your-own-model deployments are deferred and are not part of the launch tiers.

### MVP and later releases

The plan’s MVP is the proof of the core thesis:

- Matter workspaces, permissions and a document repository.
- Working window with structured sections (chronology, facts, issues, arguments, drafts) and version history.
- Agent window with file upload, tasks, and per-prompt diffs with accept and reject.
- Built-in legal frameworks and convention checks for New Zealand employment law.
- Matter brief (non-persistent).
- Agent runtime with sandboxed VM; DOCX and PDF import and export.
- Core audit, security and governance controls.

Later releases, after that MVP: further practice-area frameworks and section types; multi-agent workflows and a configurable workflow builder; firm-specific instruction layers and precedent management; long-running task status via a persistent agent (shelved for now); advanced collaborative DOCX editing and document automation; enterprise identity, data residency options and private deployments.

### Explicitly out of scope

Practice management: billing, time recording, trust accounting, accounting integrations, client intake, CRM, client portals, calendars and diaries. Where matter data overlaps those areas — a deadline mentioned in a document, a to-do arising from a task — it is workflow context, not an authoritative record.

### Shelved capabilities

None of these is part of the MVP or the launch roadmap.

| Capability | What it would do | Prerequisites before reconsidering |
| --- | --- | --- |
| Email triage | Read inbound email, file replies and attachments to the right matter, escalate urgent items | Persistent runtime; mailbox access with prompt-injection controls; per-matter isolation; no send authority; provider security assessments; proposed filing rather than automatic filing at first |
| Proactive drafting | Triage an email, file its data, draft a reply, wait for confirmation | An explicit autonomy ladder (observe, suggest, act with approval) and demonstrated accuracy in supervised use |
| Background and long-running tasks | Run tasks while the lawyer works elsewhere; report status across matters | Persistent runtime and a settled hosting model |

**Open in this plan: runtime hosting.** Agents that work while the lawyer is away need a cloud runtime, with a heavier confidentiality and data-residency burden. A local-first product is simpler to trust and pauses when the machine sleeps. Revision 2 leaves this choice unresolved and says it should be made before any always-on work is scoped. Specification v0.3 later records cloud-canonical state and no offline mode as decision D2 for the product, and still leaves always-on work shelved. That reconciliation is recorded in the technical summary. It is not a new decision made in this file.

## Target market

**Long-term ideal customer.** Sole practitioners and small-to-mid-sized firms across most areas of law, whether they currently use Claude Desktop, ChatGPT Desktop, or no AI.

**Initial customer.** Lawyers practising New Zealand employment law. Sole practitioners and small firms lead, because switching between matters is most acute for them. The precise profile is to be tested through interviews and paid pilots.

Likely early adopters are sole practitioners and small employment-law practices already using a general-purpose assistant and frustrated by its limits. Buyer and user are often the same person. Larger firms add a managing partner or operations lead. Firms that require a practice-management replacement before they will trial the product are not a fit initially. Sole practitioners have no IT department to vet a vendor, so the trust story must be easy to understand.

### Practice-area sequence

| Stage | Workflow candidates | Release priority |
| --- | --- | --- |
| New Zealand employment law | Chronologies of events; issue identification; drafting support for submissions and other documents under built-in conventions; research notes; document bundle review. Illustrative, to be validated with practitioners. | Initial wedge |
| Other New Zealand practice areas | Sequenced by discovery demand and the ease of encoding conventions. Candidates from earlier planning include commercial litigation, commercial advisory, property and conveyancing, and corporate work. | After employment law |
| Australia | Jurisdiction-specific rule sets, privacy analysis and local discovery | After New Zealand practice-area expansion and stage gates |

### Initial workflow

An employment lawyer opens a matter. The brief shows the facts, where they stopped, deadlines found in the documents, and outstanding to-dos. They upload new correspondence and ask the agent to update the chronology. The diff appears against the prompt. They accept most changes and reject one. They ask for draft legal submissions. The agent loads the relevant conventions. The draft sets out the legal issues in the required way and the convention check passes. The lawyer edits and approves. They switch to another matter and receive its brief.

The plan’s product proof point for the MVP: a complete, auditable matter workflow from document ingestion to a reviewed work product. The system surfaces supporting sources and uncertainty. Draft output is not represented as ready to file, send, or rely on without lawyer review.

### Customer value and how it should be proved

| Value area | Potential benefit | How Fia should prove it |
| --- | --- | --- |
| Time and capacity | Less time re-establishing context, re-prompting, and producing first drafts and chronologies | Measured task times against a thread-based baseline; lawyer-validated time-saved studies |
| Efficient context | Agents read targeted sections instead of reprocessing an entire thread | Tokens and cost per accepted work product compared with the baseline. Whether structured reads reduce token use and cost materially is a hypothesis to be measured in pilots. |
| Legal accuracy and conventions | First drafts that follow jurisdiction and document-type conventions without user setup | Convention-check pass rate; side-by-side drafting tests with and without the frameworks; review findings and rework rates |
| Matter continuity | Faster pick-up when moving between matters | Time to resume a matter; brief usage; practitioner feedback |
| Governance | Control over access and which actions need approval | Permission tests, audit completeness, customer security reviews |

## Market context

Profession counts are an outer boundary, not a count of paid seats.

- New Zealand Law Society: 18,018 lawyers as at 30 June 2026, provisional figures. Source [1] in the plan. This includes practice settings, roles and adoption profiles that are outside Fia’s serviceable market.
- The initial serviceable segment is New Zealand employment lawyers, concentrated among sole practitioners and small firms. **The plan does not yet contain a count for that segment.** A named-account market map by practice area, firm size, location and technology readiness is still required. The employment-law segment should be sized before any TAM, SAM or SOM claim.
- Australia: Legal Services Council 2024–25 Annual Report, 110,597 practitioners holding practising certificates as at 30 June 2025 (103,854 solicitors and 6,743 barristers). Source [2]. The addressable software market is narrower and fragmented by jurisdiction, firm size, practice area and technology stack.
- Australia is not a currency conversion. It needs Australian rule sets for each practice area, jurisdiction-specific privacy analysis, local support, and an Australian reference-customer base.

References [1] to [16] are unchanged from the 1 November 2026 draft. They were reviewed as at 1 November 2026 and have not been re-verified for Revision 2. Competitor descriptions rely mainly on vendor materials and may describe announced rather than generally available functionality. General-purpose assistant capabilities were not re-surveyed for this revision.

### Sizing approach

| Measure | Planning approach |
| --- | --- |
| TAM | Do not equate practising-lawyer counts with paid-seat opportunity. |
| SAM | Estimate seats among New Zealand employment lawyers in sole practice and small firms, then widen by practice area, filtered by readiness to adopt. |
| SOM | Bottom-up target from named practitioners, expected seat count, conversion rates and onboarding capacity. |
| Expansion | Treat each new practice area, and Australia, as a separately validated market with its own rule-set costs. |

## Commercial objectives

A credible first target in the plan is **$1 million ARR in New Zealand before substantial Australian scale-up**. The plan says this is to be re-baselined for the narrower employment-law wedge.

Illustrative revenue arithmetic, not a forecast. Blended realised revenue of NZD $150 per paid user per month. All figures NZD, exclude GST, and exclude implementation revenue, discounts beyond the blend, taxes, churn, foreign exchange and costs.

| Paid users | Illustrative MRR | Illustrative ARR |
| --- | --- | --- |
| 100 | $15,000 | $180,000 |
| 500 | $75,000 | $900,000 |
| 1,000 | $150,000 | $1,800,000 |
| 2,500 | $375,000 | $4,500,000 |
| 5,000 | $750,000 | $9,000,000 |

Directional three-year scenario, using the same $150 blend. It describes the scale of milestones, not forecast performance, and must be re-based once the employment-law segment is sized. It excludes operating expenses, commissions, taxes, implementation, financing, cash collection and currency translation.

| Phase | Illustrative paid seats | Exit ARR run-rate | Primary proof point |
| --- | --- | --- | --- |
| Year 1: New Zealand validation (employment law) | 100–200 | $180k–$360k | Initial paid adoption, product reliability, recurring usage |
| Year 2: New Zealand expansion | 500–1,000 | $900k–$1.8m | Repeatable sales, renewals and adoption; first additional practice areas |
| Year 3: New Zealand multi-area, Australia conditional | 2,000–3,000 | $3.6m–$5.4m | Practice-area expansion economics; Australian entry only if gates are met |

### Pricing hypothesis

Per paid user per month, NZD, excluding GST, plus pooled AI credits. Enterprise is custom. To be re-tested against the cost of the general-purpose subscriptions customers already pay, and against Fia’s cost to supply the models.

| Plan | Indicative price | Target customer | Core inclusions |
| --- | --- | --- | --- |
| Workspace | $99 | Sole practitioners and smaller firms | Matter workspaces; working window; agent window with diffs; matter brief; built-in legal frameworks for launched practice areas; standard agents; base AI credit allocation |
| Professional | $169 | Established small and mid-sized firms; intended main tier | Workspace plus concurrent agents; multi-agent workflows; firm custom instructions over the built-in frameworks; advanced document review; DOCX collaboration; matter permissions; expanded AI allowance |
| Firm | $249 | Larger or more operationally sophisticated firms | Professional plus firm-wide agent deployment; shared firm instructions and precedents; enhanced governance; advanced audit and analytics; higher pooled allowance |
| Enterprise | Custom | Large firms and institutional customers | Custom deployment and data arrangements; identity integrations; dedicated support; tailored governance and usage commitments |

A 10–15% annual prepayment discount is a reasonable starting test, not a settled price. Professional is $2,028 per user per year before discounts. At an assumed $250 charge-out rate that is roughly 8.1 hours of theoretical time value annually. The commercial case must rest on measured released capacity. The plan says not to assume that all time saved becomes additional revenue.

### AI credits

- Pooled monthly firm credits, so usage can shift between lawyers and matters.
- A planning model may test 500 / 1,200 / 2,500 credits per user-equivalent per month. These amounts must be calibrated against measured inference, orchestration and sandbox costs before publication.
- Sandbox compute is inside the credit metric. Additional usage is priced through top-up bundles or agreed overage. Raw provider token counts are not the primary user-facing metric.
- Premium models, long-running tasks and multi-agent runs are higher-consumption work. Economical models are for classification and routine extraction where quality testing supports that split.

Full-price seats cover lawyers. Support staff who need limited functionality may receive discounted seats. Because the lead segment is sole practitioners and small firms, the plan prefers simple pricing, with no minimum seat count. That minimum is still to be tested.

Before public pricing: willingness-to-pay interviews and paid pilots across several firm profiles. Test tiers against existing AI subscriptions, measure actual AI and sandbox cost per firm, observe usage dispersion, and test whether pooled credits reduce perceived risk. The objective is value, contribution margin and expansion potential.

### Unit-economics questions the plan says to manage

Subscription gross margin; AI gross margin (revenue related to AI, less model, agent runtime, sandbox and related execution cost); contribution per seat; CAC and CAC payback; LTV:CAC only once retention data is mature; onboarding burden.

Guardrails stated as management intent: tier-level limits on AI and sandbox consumption; model routing based on measured quality; watch the heavy-user tail; pooled credits and clear top-ups; keep Fia’s gross margin separate from the customer’s ROI. Customer ROI is baseline task time against post-adoption time for defined workflows, hours released multiplied by a customer-approved value-per-hour. The dashboard must distinguish time released from billable revenue actually realised.

## Competitive position

Proposed positioning statement from the plan:

> Fia is an AI-native workflow layer for legal work. It gives lawyers a persistent working window for everything a matter involves, an agent window that edits that work and shows every change as a reviewable diff, and legal frameworks built in so that agents understand the conventions of the jurisdiction and practice area from the first draft.

The Cursor-like layout and access to strong models are relatively reproducible. The plan says differentiation has to be earned through the structured matter model, the legal frameworks, document handling, execution reliability and day-to-day experience.

| Category | Implication recorded in the plan |
| --- | --- |
| Claude Desktop, ChatGPT Desktop | Primary alternative and a key dependency. Also the likely model suppliers. Features change quickly, including memory, projects and background agents. Fia has to win on legal-specific structured state, enforced conventions and trust. |
| Harvey | Enterprise legal AI. Competes strongly for larger organisations. Fia targets sole practitioners and small firms with a workflow-layer product. |
| Legora | AI-native legal platform with research, editor, Word and Outlook add-ins, document review, workflows, and an October 2026 integration announcement describing 30+ integrations. Shows agent orchestration and stack integration are already competitive. Fia is narrower by design. |
| Clio | Practice management expanding into an AI legal-work platform; announcements of 26 October 2026, with rollout scheduled from November 2026. Adjacent. A source of possible future convergence. Fia coexists and does not compete on practice management. |
| Smokeball, Actionstep, LEAP, OneLaw | Adjacent practice-management and document platforms. Interoperability is document import and export initially. |

Defensibility is stated as a hypothesis, not a moat:

- Structured matter state and workflow history become more useful as they accumulate, and stay portable.
- Curated, practitioner-validated rule sets with evaluation suites. A prompt can be copied. The plan locates durable value in curation quality, testing, enforcement and speed of extension.
- Execution reliability: task state, source grounding, document fidelity, review and audit.
- Firm trust and governance.

Data portability and customer control remain design principles. The plan says Fia should not rely on trapping client data to create switching costs.

### Project Auspex

Auspex and Fia are conceived as independently useful products on different layers. Auspex is legal research and information retrieval. Fia is the matter workflow environment. A future integration could let a Fia research agent delegate research to Auspex and bring cited research into a work product. Fia should remain able to integrate other research providers and should not be architecturally dependent on Auspex.

## Go to market

Founder-led, focused on a small number of employment lawyers with document-intensive matters. Sell a specific, measurable workflow improvement.

| Stage | Activity | Evidence required to advance |
| --- | --- | --- |
| Discovery | Interview 25–40 New Zealand employment practitioners, weighted to sole practitioners and small firms. Observe how they use Claude, ChatGPT, or no AI. | Repeated pain points; clear buyer and user; quantified workflow baseline; willingness to pilot |
| Design partners | Recruit 5–10 practitioners or firms for structured pilots with a defined use case | Security review passed; recurring usage; workflow completion; credible user feedback; evidence that built-in frameworks improve first drafts |
| Paid pilot | Time-boxed paid pilots with success measures and onboarding support | Time and cost benefit; accepted work products; retention intent; manageable service load |
| Commercial launch | Publish pricing and standard onboarding; references and case studies | Repeatable conversion; gross margin path; predictable deployment and support |
| Scale in New Zealand | Add practice areas; expand within firms and referral channels | Renewal, net revenue retention, adoption, predictable acquisition |

The demonstration should show one complete matter: upload a document set; update the chronology and show the diff; draft under the built-in conventions; reject or correct an error; switch matters and show the brief. Include an uncertainty or error and show the correction.

Acquisition channels in the plan: founder-led outreach; referrals; practical content on AI use, governance and productivity measurement, without overstating legal automation; customer-led expansion into further practice areas.

Australia entry conditions: repeatable New Zealand adoption across employment law and at least some further practice areas; jurisdiction-by-jurisdiction legal and privacy review; Australian rule sets; local support and sales; reference customers.

## Roadmap in the business plan

Indicative sequence, not a fixed delivery commitment. Horizons were set for the earlier, broader scope and must be re-baselined for the narrower wedge. Each phase is gated by product quality, customer evidence, security maturity and unit economics.

This roadmap is commercial and product sequencing. It is not the engineering Phase 0 in specification v0.3. The engineering plan is `docs/development/phase-0.md`.

| Phase | Indicative horizon | Outcomes | Gate to proceed |
| --- | --- | --- | --- |
| 0. Discovery | 0–3 months | Workflow research with New Zealand employment lawyers; drafting tests with and without built-in conventions; prototype of the structured matter model and diffs; security threat model including the sandbox; design-partner agreements; pricing research | Clear workflow wedge; 5+ credible design partners; evidence that frameworks improve first drafts; build scope understood |
| 1. MVP / pilot | 3–9 months | Working window and agent window with diffs; document ingestion and retrieval; agent runtime with sandboxed VM; New Zealand employment rule set; matter brief; DOCX and PDF; audit and permission foundations | End-to-end tasks completed reliably in supervised pilots; users return weekly; data governance approved |
| 2. New Zealand launch (employment law) | 9–18 months | Hardened platform; billing and subscription controls; standard onboarding; analytics; first paid cohort and reference accounts | Repeatable conversion, retention and deployment; acceptable gross margin trajectory |
| 3. New Zealand practice-area expansion | 18–24 months | Additional rule sets; deeper workflows; advanced agent orchestration; improved document collaboration | $1m ARR target path; strong net revenue retention and adoption; support model scales |
| 4. Australia | 24–36 months | Australian rule sets, privacy and compliance work, local go-to-market and support | Jurisdiction-specific controls and local reference customers; positive cohort economics |
| Future options | Not scheduled | Always-on runtime, email triage, background tasks and long-running task status | Evidence of demand; settled hosting model; security assessment |

### MVP acceptance criteria in the plan

These are criteria for the plan’s MVP / pilot, not for engineering Phase 0.

- A lawyer can create a matter, upload a representative document set without bespoke implementation, and invite authorised colleagues where applicable.
- Matter data lives in the working window as versioned, named sections. Agents edit them through Fia’s tools. Every agent edit appears as a diff the lawyer can accept or reject.
- A prompt-window file upload followed by an instruction to update the chronology completes end to end, with changes traceable to source documents.
- Fia retrieves matter materials in a permission-aware way and identifies the sources supporting an output.
- For the supported New Zealand employment document types, the relevant legal frameworks apply automatically, and drafts pass the convention checks without the user supplying instructions.
- Opening a matter produces a brief (facts, last point of work, deadlines with sources, to-dos) that reflects persisted state and the previous session’s drop-off point.
- Agents never silently overwrite lawyer-authored material. DOCX and PDF import and export are reliable for the target workflows. Complex documents are not silently degraded.
- Every material agent action is logged with identity, model and provider, tools, time, source references and approval state.
- The sandbox is session-scoped and matter-isolated, with defined retention and deletion. Fia can send no external communication, filing or financial action.

## Operating measures

Targets are to be calibrated after pilots. They are not universal benchmarks. Items marked below as unset have no number in the plan.

| Metric | Indicative target in the plan | Status |
| --- | --- | --- |
| ARR | First milestone $1m+ | Planning assumption; to be re-baselined for the narrower wedge |
| ARPU | $150 NZD/month blended | Planning assumption |
| Weekly active paid seats | 70%+ of paid seats | Indicative |
| Active matter penetration | 50%+ in early target cohorts | Indicative |
| Agent task completion | 80%+ initially, with task-specific evaluation | Indicative |
| Accepted-output rate | 70%+ | Initial hypothesis |
| Convention-check pass rate | Share of supported drafts that pass legal-framework checks without user-supplied instructions | **Needs to be set after drafting tests** |
| Brief usage | Share of matter re-opens in which the brief is viewed, and time to resume work | **Needs to be set after pilots** |
| 90-day user retention | 80%+ | Indicative |
| Gross revenue retention | 90%+ annually | Indicative |
| Net revenue retention | 105–115% as an ambition; may be lower in a sole-practitioner mix | Ambition |
| CAC payback | Under 12 months | Indicative |
| AI and sandbox cost per paid seat | Set by tier-level margin guardrails | **Needs to be set** |
| Gross margin | 75–80%+ at scale | Target |
| Time to first value | Under 30 minutes for self-serve activation | Indicative |

North-star concept: weekly active matters with meaningful working-window or task activity. Supporting measures: active matters and agent tasks per active matter; share of diffs accepted, edited or rejected, by section type; human correction and rework, not only task completion.

AI quality and cost: track cost per completed task and cost per accepted work product, including model, tool and sandbox costs, execution time, documents processed, source-grounding quality, lawyer correction time and acceptance. A cheap task that generates unusable output is not efficient.

## Trust, security and regulatory design requirements

The plan identifies design requirements and areas for specialist review. It does not establish that a future product will be compliant.

New Zealand considerations recorded in the plan:

- New Zealand Law Society generative AI guidance: client information, confidentiality, privilege, privacy, cybersecurity, accuracy, professional competence, supervision, and disclosure to clients. Privacy-by-design and a Privacy Impact Assessment. Lawyers remain responsible for checking AI outputs and source references. [11]
- Rule 8 of the Lawyers and Conveyancers Act (Lawyers: Conduct and Client Care) Rules 2008: duty to protect and hold in strict confidence information concerning a client, the retainer, and the client’s business and affairs. [12]
- Information Privacy Principle 12 and cross-border disclosure. Cloud providers acting as agent may be treated differently from an overseas recipient using information for its own purposes. This must be assessed against actual data flows, contracts and provider behaviour. Sandbox and model providers are part of those flows. [13]
- Trust-account rules are out of scope because Fia holds no trust-account records. If that position ever changed, specialist legal-accounting and regulatory input would be required. [14]

Australia, before any launch there: Australian Privacy Principle 8 for certain cross-border disclosures. [15] Legal profession regimes vary. The Uniform Law framework applies in New South Wales, Victoria and Western Australia; other jurisdictions have their own arrangements. [2][16]

Minimum capability domains the plan requires of the product: tenant and matter isolation; encryption and identity (encryption in transit and at rest, secure key management, MFA, SSO for enterprise, role-based access); agent and sandbox controls (scoped permissions, session-scoped matter-isolated sandboxes, no default unrestricted access, no external send); documented provider terms (retention, training use, subprocessors including the sandbox provider, regions, deletion; no provider training on customer content unless expressly authorised); audit and provenance; human oversight (diff review, verification, visible uncertainty and sources); resilience; customer governance (admin policy, approved-model lists, retention, export, incident notification, security documentation).

Any future email-reading feature would expose an agent to attacker-controlled text. Prompt-injection controls, per-matter isolation and the absence of send authority would be preconditions. A private model endpoint would not by itself make the platform secure.

## Risks recorded in the plan

| Risk | Response recorded in the plan |
| --- | --- |
| General-purpose assistants add project, memory, connector and background-agent features | Track vendor capabilities. Compete on structured legal state, enforced conventions and trust. |
| A rule set written as a prompt can be copied | Practitioner curation, evaluation suites, convention checks, speed of extension. |
| A wrong or forum-specific convention is trusted | Practitioner authoring and sign-off per rule; versioning; visible rules applied; drafting tests; feedback loop. |
| New Zealand employment law is a small initial pool; sole practitioners have low expansion potential | Size the segment first. Treat New Zealand as validation. Build the rule-set method so it can extend. |
| A lawyer trusts the brief over their own diary and misses a deadline | Source-link every deadline. Label the brief as a prompt to check, not a register. State generation time. |
| Unsupported authorities, inaccurate facts or defective drafts | Source-grounded retrieval; task-specific evaluations; visible limitations; diff review; audit trail; no autonomous filing or advice. |
| Client information passing through models and sandboxes | Security by design; least privilege; tenant isolation; session-scoped sandboxes; vendor diligence; encryption; red-team tests. |
| Requests for billing, calendars or time capture | Hold the scope line. Interoperate through documents. Revisit only with strong evidence. |
| Lawyers trial Fia and keep doing the work in their existing assistant and in Word | Measure active matters and accepted diffs. Co-design workflows. Invest in DOCX. Sell measurable outcomes. |
| Premium models, long-running agents and sandbox time | Pooled credits, usage controls, routing, per-task budgets, cost per accepted output. |
| Dependence on model providers who are also competitors | Provider abstraction, capability testing, fallback behaviour. |
| Local-first versus cloud hosting is unresolved in this plan | Decide before any always-on scoping. Reflect the choice in the security plan. v0.3 later proposes a cloud-canonical product. See the technical summary. |

## First 90 days recommended by the plan

| Workstream | Deliverable |
| --- | --- |
| Customer discovery: 25–40 New Zealand employment practitioners, weighted to sole practitioners and small firms | ICP and ranked workflow problem list |
| Legal framework validation: draft the New Zealand employment rule set with practising lawyers; side-by-side drafting tests with and without it | Rule set v0 and drafting-test results |
| Workflow prototype: working window with a chronology, agent window with diffs, matter brief | Testable end-to-end prototype |
| Technical feasibility: structured sections and diffs, ingestion, permission-aware retrieval, sandbox document processing, DOCX fidelity, session drop-off capture | Architecture spike and risk register |
| Security and legal review: threat model including the sandbox provider and data flows; privacy impact assessment framework; provider terms | Security baseline and pilot controls |
| Commercial validation: pricing against existing subscriptions; design partners; pilot success and conversion criteria | 5–10 design-partner candidates and a paid-pilot plan |

Specification v0.3 resequences the engineering part of this window. Its Phase 0 is four scripted experiments before any application, user interface, queue or database. Lawyer confirmation, design-partner interviews and sandbox diligence sit in the specification’s Phase 1. This repository follows that engineering sequence. See `docs/development/phase-0.md`.

## Questions the plan leaves open

Revision 2 section 16.3, before a full build:

- Will the runtime be local-first or cloud-hosted, and what does that imply for data residency and any future always-on features?
- Which section types and schemas does the first release need, and what is the minimum reliable DOCX editing scope?
- Who authors and reviews the New Zealand employment rule sets, how are they evaluated, and how are conventions confirmed per forum and document type?
- How should the matter brief capture the drop-off point and handle deadlines without becoming a deadline register?
- What can an agent access by default, and which actions require explicit approval?
- How will pricing relate to customers’ existing AI subscriptions, and how will model and sandbox costs be met?

v0.3 answers some of these as proposed or settled-in-spec design (cloud-canonical state, typed entry schemas, brief composition, `authorise()` and `propose_changes`). It does not close pricing, the named lawyer, or the commercial hosting and residency assessment required before a pilot. Those remain open. See the technical summary for the specification’s treatment, including items v0.3 itself still marks unresolved.

## Reconciliation note

Revision 2 section 16.4 says Technical Architecture Specification v0.1 (8 November 2026) predates these product decisions and should be reconciled. The current specification is **v0.3 (17 December 2026)**, which states that it supersedes v0.2 (9 November 2026) and that Revision 2 should be corrected to cite v0.2 rather than v0.1. v0.3 also says Revision 2 has not been checked line by line against the specification, and lists corrections still to make in a future revision of the plan: cite v0.2, record the Electron client and page tree in the product description, and align the MVP table in plan section 4.3 with typed entries and change sets.

Points the plan itself says to check against the specification: the first workflow is now an employment-law matter; the agent runtime and sandboxed VM are the core; the legal framework layer; the matter brief and session drop-off; removal of practice-system integrations and time capture from the MVP; shelving of email and background tasks.

## Strategic choices the plan recommends

1. Position Fia as a workflow layer for legal work, the equivalent of a code editor for legal matters.
2. Build around the two value propositions: persistent working window with agent diffs, and built-in legal frameworks.
3. Keep the models behind the product. Make the agent runtime with a sandboxed VM the core of the build.
4. Launch with New Zealand employment law only, then other New Zealand practice areas, then Australia.
5. Ship the matter brief as a non-persistent feature. Shelve always-on infrastructure, email triage and background tasks.
6. Make DOCX and PDF first-class formats from the beginning.
7. Build the permission-aware context layer, runtime isolation and audit system before expanding scope.
8. Adopt per-user subscription pricing with pooled AI credits, and validate the tiers against customers’ existing AI spend.
9. Make Australian expansion conditional on New Zealand retention, repeatable onboarding, agent quality and gross-margin evidence.

The plan’s investment thesis, in its own sentence: Fia has an opportunity to become the persistent, governed workspace where lawyers and AI agents execute legal work, with the conventions of each jurisdiction built in, but the opportunity depends on delivering superior workflow execution and trust, not on combining familiar features in one interface.
