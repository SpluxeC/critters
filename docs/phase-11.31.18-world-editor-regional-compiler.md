# Phase 11.31.18 — Staged regional dry ground and decorations

2026-12-14. Scoped implementation: regional dry grass cells certified by native benchmark, route or biome scenery passes support material-only ground painting and supported nonblocking decoration placement, deletion and regional moves. Original regional route/zone/encounter/elevation/connector metadata and movement methods remain unchanged. Sparse sample render overrides change ground appearance; explicit decoration records use the native motion-aware atlas renderer. Same-cell grass/yard plus new decoration supported; existing decoration cannot be painted over. Regional edits compose with other compiler categories. Protected markers, chart seams, connector/ledge/boundary buffers, existing habitats and restricted terrain fail closed. Candidate browser recaptures rendered identity/material and collision. No live changes.

New regional solid boundaries, elevations, water, habitat changes, arbitrary warps, regional NPCs and uninspected terrain remain unsupported. Material painting does not create an authored route or alter travel rules. Prior CI queued; full browser/global acceptance pending.

Six focused tests cover regional identity, unchanged movement methods, protected buffers, mixed source composition and collision metadata. Full CI pending.

All six regional, seven unified and seven layered focused checks passed in an isolated JavaScript harness. Added real regional Chromium fixture; full CI execution pending. The fixture may reject unsuitable candidates rather than relaxing connector buffers.
