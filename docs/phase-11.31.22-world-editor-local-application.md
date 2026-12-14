# Phase 11.31.22 — Guarded local map application and recovery

2026-12-14. A PC-only command applies a reviewed draft into the local checkout only after fresh native browser staging. It creates a new external backup directory with original and candidate bytes, immutable source-revision/hash journal, review report, and optional exported save copies. Source revision and file digests are checked again under an exclusive local lock. Only game.js and, when necessary, hoshino-navigation.js may be replaced, using per-file temporary writes and rename. Any ordinary application failure triggers rollback; an interrupted process can be recovered from the external journal. Rollback refuses unrelated changes or modified backup bytes. There is no Git commit, push or deployment and the editor HTTP server remains read-only.

Close game/editor and any other checkout writers first. From the checkout with Node 22 and Playwright installed:

    node tools/world-editor/apply-candidate.cjs --apply-local reviewed.json /absolute/new/backup-folder

Optional exported current Hoshino save (outside checkout, never browser storage):

    node tools/world-editor/apply-candidate.cjs --apply-local reviewed.json /absolute/new/backup-folder --save /absolute/save.json

Rollback:

    node tools/world-editor/apply-candidate.cjs --rollback-local /absolute/backup-folder

A recovery copy changes only hoshinoPosition when needed. The native baseline must admit the saved tile at initial capabilities; candidate must admit an old-world same-map reachable tile within four cardinal steps, with no warp or hop. Unsupported late-game/capability-dependent or legacy positions reject rather than guessing. The original save is never overwritten, and the copy is not automatically imported. Keep browser save backups before using an applied map. Without an exported save, no existing player save is verified. A power loss between individual file replacements can leave partial application; use the retained journal to roll back. A stale empty .critters-editor-apply.lock directory may be removed manually only after confirming no transaction process is running. Applied candidates are not production-approved; further compilation on an already compiled source remains gated. Two proposed closeout phases remain (11.31.23–24). Full browser/regression and physical PC acceptance pending.

Seven focused tests added: real temporary-directory file transaction/rollback, stale source, interrupted application, tamper and path guards, concurrency lock, and offline save preservation. CI execution pending. No actual game checkout or player save used in these tests.

All seven cases passed in an isolated JS harness with a simulated filesystem and hash adapter; real Node filesystem, Chromium, Windows and full regression results remain pending. This does not establish successful live map application.
