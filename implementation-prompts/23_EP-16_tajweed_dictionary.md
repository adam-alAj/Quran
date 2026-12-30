# 23 — EP-16: Tajweed Dictionary

**Stories:** US-048, US-049  
**Depends on prompts:** 12, 14  
**Decisions required:** D-16. D-30 is approved; see file 02.

## A. Agent Role
You are the senior full-stack engineer who owns EP-16 end to end: data, server, clients, integration and tests, as far as each applies.

## B. Objective
Learners browse and search approved terms and open configured definitions from lesson text without losing their place.

Success means every criterion in section D is met and verified, and section I passes.

## C. Context
Dictionary entries use the item/version workflow (prompt 09, D-30). The preliminary D-16 direction is an internal approved dictionary with diacritics ignored for matching only and displayed text preserved; D-16 still requires final approval. Traces FR-048, FR-049, BR-003.

Before starting, read files 00, 01, 02, `IMPLEMENTATION_STATUS.md` and the handoff sections of prompts 12, 14.

## D. Scope

### US-048 — Browse and Search Tajweed Terms

- **Role:** Registered Learner
- **Priority:** Should Have
- **Backlog dependencies:** US-002

> As a registered learner, I want to browse or search approved Tajweed terms and definitions, so that I can quickly clarify a rule or concept.

**Functional requirements**

- **FR-048** (Should Have): The system shall provide a searchable or browsable Tajweed dictionary containing approved terms and definitions. *Verification:* Dictionary entries are available in a dedicated area.

**Acceptance criteria**

- [ ] `US-048-AC1` Given that approved dictionary entries exist, when I open the dictionary, then I can browse the available terms.
- [ ] `US-048-AC2` Given that I enter a search term, when I submit it, then the system returns matching approved entries or a clear no-results state.
- [ ] `US-048-AC3` Given that an entry has not been approved, when I browse or search, then it is not displayed.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Dictionary source and search behavior are TBD (OQ-019).

### US-049 — Open a Term Definition from a Lesson

- **Role:** Registered Learner
- **Priority:** Could Have
- **Backlog dependencies:** US-048, US-011

> As a registered learner, I want to open a Tajweed term definition from relevant lesson content when linking is configured, so that I can understand the term without leaving my study context.

**Functional requirements**

- **FR-049** (Could Have): The system shall allow a learner to access a term definition from relevant lesson content when term linking is configured. *Verification:* Inline term behavior requires UX confirmation.

**Acceptance criteria**

- [ ] `US-049-AC1` Given that a lesson term is linked to an approved dictionary entry, when I select the term, then its definition is displayed.
- [ ] `US-049-AC2` Given that the term is not linked, when I select it, then the system does not fabricate a definition or broken link.
- [ ] `US-049-AC3` Given that I close the definition, when I return, then I am restored to the same lesson context.

**Business rules and quality constraints**

- **BR-003**: Qur’anic text and Tajweed educational content require qualified verification/review before publication.

**Backlog notes:** Inline term UX requires confirmation (OQ-019).

## E. Implementation Tasks

In this order:

1. **Backend:** published-only list and search with pagination; derived search key without diacritics, stored separately from display text.
2. **Admin:** term linking in the lesson editor.
3. **Android:** dictionary screen, search, entry view, inline link opening a bottom sheet.
4. Publish check: linked entries must be published.

## F. Technical Requirements

- Search folding applies only to the derived key, never to stored display text.
- A missing or retired entry renders as plain text, not a broken link.
- Term link ranges use the same code point contract.

Use the data model, API paths, permission names and error format of file 01. Locate actual files by inspecting the repository; the module names in file 01 §4 are the expected homes. Record any contract change in OpenAPI.

## G. Execution Strategy

1. Inspect the repository and run the existing tests to record a baseline.
2. Understand what earlier prompts built; check their interfaces.
3. Check the decisions listed above. If one is PENDING, report it and stop before dependent work.
4. Write a short plan listing files to create or change.
5. Implement the tasks in order, integrating with existing modules without duplicating them.
6. Run tests after each layer and the full suite at the end; fix regressions.
7. Update documentation.

**Rules**

1. You are the primary implementation owner; work directly in the repository.
2. Inspect before changing. Never assume it is empty. Do not rewrite working code without written justification.
3. Implement only approved scope. No mock data in production paths. No TODO placeholders for required behaviour.
4. Never claim a test passed without running it; unrun checks are NOT RUN. Never suppress errors to get a pass.
5. Follow the architecture and conventions of `00_PROJECT_MASTER_GUIDE.md`. Keep secrets out of source control.
6. Never type, alter or generate Qur’anic text; TTS never receives it.
7. Update documentation, `.env.example` and `IMPLEMENTATION_STATUS.md`.
8. Do not start another Epic until this gate passes.

## H. Testing Requirements

- Unapproved entry invisible; search with and without diacritics; no results; link open and close restores scroll position.

Also required: at least one test tagged with each criterion ID (or recorded manual evidence where automation is not possible), negative and authorization cases for every new endpoint, and validation of every new input.

## I. Acceptance Gate

- [ ] Every story’s criteria pass, except listed deferrals.
- [ ] Inherited criteria are closed.
- [ ] Full build, lint, type check and tests pass.
- [ ] Required decisions are recorded as APPROVED.
- [ ] Traceability table below is complete and copied into `docs/traceability/EVIDENCE.md`.

| Criterion | Implementation (files or symbols) | Verification (test or manual evidence) | Result |
|---|---|---|---|
| US-048-AC1 | | | |
| US-048-AC2 | | | |
| US-048-AC3 | | | |
| US-049-AC1 | | | |
| US-049-AC2 | | | |
| US-049-AC3 | | | |

## J. Completion Report

Report: implemented functionality; created and modified files; commands run with actual results; known limitations; unresolved issues; architectural decisions; every deviation from requirements; content or decisions still awaited.

## K. Handoff to the Next Epic

Dictionary API and term-link rendering.

Keep these interfaces stable. A breaking change needs a migration, updated tests and a note in the status file.
