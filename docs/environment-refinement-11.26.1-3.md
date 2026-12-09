# Phases 11.26.1–11.26.3 — environmental art refinement

Baseline: Kyle/SabraX18 merged original Hoshino themed artwork (PR #37, commit 50e2d5fa), 14 settlement kits. Reuse its tree PNGs and facade/door pipeline; no new franchise assets. Production art reference, not blanket owner approval. Keep logical 32-unit tiles, native nearest-neighbor, existing camera and HD human sprites, muted material palettes, selective upper-left highlights and anchored depth sorting. Do not change authored geometry, encounters, collision, progression or saves.

## 11.26.2
Cached 240px seamless texture remains world-aligned. Refine grass/forest/dirt palettes and clustered marks; replace per-cell random dirt shoulders with interpolated world-space two-pixel profiles, diagonal corner wedges, and shallow stone/plaza shoulders only against land. No water/bridge changes. Preserve authored garden markings and reactive grass.

## 11.26.3
Use Kyle's theme-specific tree sprites, with woodland evergreen as main wild forest art, occasional willow/garden silhouettes, snow pine and wetland trees by biome. Draw low understory only in blocked forest cells; deterministic staggered scale/offset, dense exposed edges and sparse internal gaps. Sort each tree at original tile foot, draw extra rows for tall canopies at viewport edges. Existing procedural trees are fallback on missing/loading art. Existing protected actors, entrances, lots and explicit props remain unchanged. No new obstacles.

Validation: pure helper bounds and deterministic plans checked in the authoring environment; repository unit tests cover 256 neighbor combinations, profile continuity, asset paths, depth anchors and integration. Browser visual and mobile performance confirmation remain pending. Existing approved settlement layouts are untouched.
