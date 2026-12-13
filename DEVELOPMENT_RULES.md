# Development and continuity rules

## Start every significant task
1. Read PROJECT_MEMORY.md, CURRENT_PROGRESS.md, DEVELOPMENT_ROADMAP.md, DESIGN_DECISIONS.md, ART_STANDARDS.md, EMERALD_COMPARISON.md and this file. Follow AGENTS.md and any specific repository instructions.
2. Reconcile current main, recent commits, relevant source and tests; do not rely on stale conversations, old README notes or counts.
3. Respect requested scope and collaborator changes. Do not implement speculative proposals without authorization.

## Implement and verify
- Work from fresh source; make narrow coherent edits. Preserve stable IDs, saves, progression, mobile controls and approved assets. No unrelated rollback.
- Audit and reuse approved art; record provenance and preserve exact approved bytes.
- Run focused tests and relevant regression checks when possible. Report actual results, pre-existing failures, blockers and deployment limitations.
- Distinguish source implementation, syntax/static checks, runtime tests, visual review, physical devices and owner approval. Never claim tests/commits/approval not performed.
- Public repository: no secrets, account details, personal memories or private conversation transcripts.

## End every meaningful development task
Update the affected documents in the same change set whenever feasible:
- CURRENT_PROGRESS.md: latest facts, milestone, verification, pending tasks and blockers.
- DEVELOPMENT_ROADMAP.md: phase/status, changed priorities, approved/deferred scope.
- DESIGN_DECISIONS.md: new explicit owner decisions or superseding requirements.
- ART_STANDARDS.md: approved style, asset workflow or placement changes.
- EMERALD_COMPARISON.md: new findings or completed gaps.
- PROJECT_MEMORY.md: durable project-wide context or navigation changes.
- DEVELOPMENT_RULES.md / AGENTS.md: workflow changes only.

Do not rewrite unchanged files. Use Git history as the log. If a task is not committed, state that clearly. Update documentation for important planning decisions even if no code changes are needed.

Statuses: Proposed, Active, Implemented, Verified, Owner-approved, Deferred. Record what actually passed or was approved and when. If uncertain, Pending verification or Unknown.

Refresh roster counts on any species/art mapping change: compare both data/critters.json and data/critters-rebalanced.json and verify registered front/rear files exist. Awaiting upload does not mean uncreated.

This continuity protocol is maintained during active development by contributors with repository access. It is not automatic ChatGPT personal memory and does not monitor chats in the background.
