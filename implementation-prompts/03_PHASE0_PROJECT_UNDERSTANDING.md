# 03 — Phase 0: Project Understanding

## Agent role
Lead engineer onboarding to the project. **Write no application code in this phase.**

## Objective
Confirm you understand the requirements, inspect what exists, and surface every blocker before work starts.

## Context
Read `README.md`, files 00, 01, 02 and 33, then both source documents completely. If the `.docx` files are not in the repository, ask for them; do not work from the summaries alone.

## Tasks
- [ ] Inspect the repository: files, history, languages, build tools, existing tests. State whether it is empty.
- [ ] Re-extract FR, NFR, BR, stories and acceptance criteria counts and compare with file 01 §1 (62, 24, 10, 65, 205). Report any difference.
- [ ] Check file 01 §2 against the sources. Add anything missed to `docs/decisions/UNRESOLVED.md`.
- [ ] Check the proposed architecture against any existing code. Prefer compatible existing decisions and record why.
- [ ] Copy the source documents to `docs/source/` and these prompts to `docs/implementation-prompts/`.
- [ ] Present the decision register to the owner, listing first the items that block prompts 04 to 06: D-23, D-10, D-27, D-17, D-01, D-02. Ask them also to request content inputs early (D-05, D-09, D-11): these have the longest lead time.
- [ ] Note the source schedule (SRS §13, 30 days) is a proposal that OI-20 flags as unvalidated. Give no commitment to it.

## Acceptance gate
- [ ] Understanding report: scope, architecture, risks, conflicts, blockers.
- [ ] `IMPLEMENTATION_STATUS.md` created from the template in file 00 §14.
- [ ] No requirement invented; no decision marked approved by you.

## Completion report and handoff
List what you inspected, differences found and pending decisions. Prompt 04 may assume the documents are in `docs/` and the repository state is known.
