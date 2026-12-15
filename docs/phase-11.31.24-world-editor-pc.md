# Phase 11.31.24 — PC launcher and acceptance

2026-12-14. Implementation, not owner-approved or release-certified. Windows 10/11 local Git checkout with Node.js 22+ and Git. The double-click launcher is not a standalone installer: it uses the actual repository, native artwork and loopback server, with no dependency downloads or production edits. Fixed address keeps browser draft origin stable. Startup fails closed on missing Git/source, instrumentation drift, or occupied port.

## Start the editor

1. Install Node.js 22+ and Git for Windows if needed. Obtain the repository as a Git checkout, not a ZIP: for a fresh copy use `git -c core.autocrlf=false clone https://github.com/SpluxeC/critters.git`. In an existing checkout preserve local edits and original LF bytes; do not forcibly reset it.
2. Update to the intended revision, then double-click `Start-World-Editor.cmd` in the repository root. The launcher opens the default browser on Windows; use Edge or Chrome at http://127.0.0.1:4179/ if it does not open automatically. Keep the terminal open; Ctrl+C stops the server.
3. For a diagnostic without starting a server, run `node tools/world-editor/launch.cjs --check`. For manual browser opening use `--no-open`. A second instance refuses to take the fixed port; do not change the origin to recover a browser draft.
4. Export a draft file before changing checkout revisions. Revisions are source-fingerprinted; stale drafts are not silently migrated. Use reviewed export and the explicit local application/backup/rollback workflow in [11.31.22](phase-11.31.22-world-editor-local-application.md). Playwright installation is only needed for staging/apply or automation: `npm install --no-save --package-lock=false playwright@1.56.1` then `npx playwright install chromium`.

## Desktop acceptance

The Windows CI job exercises the actual CMD preflight and launches a real Chromium session through the same Node launcher. It checks read-only HTTP behavior, native/overview transitions at 1920×1080, 1440×900 and 1280×720, canvas visibility, middle-button pan, wheel zoom, no draft edits or adventure saves, and no page exceptions. It records cold browser startup and render waits with screenshots. The per-transition 60-second timeout is a hang guard, not an acceptable interactive latency or FPS target. No measured PC performance is claimed before actual results. Existing 11.31.23 audit and browser suites remain separate and mandatory.

Owner checklist (not yet performed): double-click launch on the intended PC; check startup and responsiveness at actual display scaling; pan from one region edge to another and use chart jump; inspect animated assets; test empty-only brush, bulk selection/move/delete and undo; draw connected fence/cliff/ledge and mixed forest strokes; export and recover a draft; stage and apply a disposable reviewed candidate with external backup, then rollback. Verify preserved doors, links, collision and saves; review screenshot artifacts. Report any slow frame, incorrect preview, inaccessible control or failed edit with location and tool. Do not use production saves for acceptance.

## Release gate

No remaining numbered 11.31 phases are planned. Editor suite and Windows CI passed on the respective tested revisions; broader game checks, latest exact-checkout editor rerun, physical-PC usability and owner signoff remain open. Existing scoped compiler limitations (not every asset, warp, elevation or water operation is supported) remain in force. No installer bundling or public editor deployment was authorized. No game/map data or player save changes.

## Windows CI results — 2026-12-14 (Eastern time)

[Run 49425331666](https://github.com/SpluxeC/critters/actions/runs/49425331666) at 865344edf5af190a3d747c07f04cc6b578131195: all steps passed, including actual CMD preflight, real Windows Chromium launcher smoke and artifact upload. Native preflight: 5,000 × 5,000 tiles, 34 authored detail maps. Browser startup 3,360 ms. Measurements are one hosted Windows run, not physical-PC FPS or guarantees.

| Viewport | Overview wait | Native view wait | Map canvas |
| --- | ---: | ---: | --- |
| 1920×1080 | 75 ms | 307 ms | 1390×976 |
| 1440×900 | 64 ms | 134 ms | 910×796 |
| 1280×720 | 70 ms | 47 ms | 750×616 |

[Windows screenshots and metrics](https://github.com/SpluxeC/critters/actions/runs/49425331666/artifacts/16826313351). Captures generated, not visually reviewed here. Pan/zoom, viewport bounds, read-only HTTP, zero draft changes, no adventure save and no page exceptions passed. Automatic default-browser opening and real monitor/display scaling still need manual confirmation; CI used --no-open. Use the owner checklist above on a disposable checkout. The broader regression run 49425331591, mobile 49425331548, Hoshino 11.18 49425331644 and latest editor 49425331705 were queued at the time of this report. Do not infer release approval.
