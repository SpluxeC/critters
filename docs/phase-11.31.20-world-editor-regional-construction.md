# Phase 11.31.20 — Regional modular construction and water

2026-12-14. Scoped implementation: regional brown/white fences and gates, blocking cliffs, raised ground and stairs, native low-drop ledges (level 1 label, same coarse elevation), and blocked decorative ponds. Sparse regional surface overrides preserve coarse route metadata, authored gates and connector lanes. The original terrain elevationStep and ledgeHop rules remain authoritative. Explicit upper/lower approaches and return stairways required; adjacent incompatible joins fail closed. Conservatively prove a dry pedestrian detour even if every changed cell were blocked, at three sampled capabilities; actual directional movement checked after installation. Ponds use native water surface/shore rendering and animation but are not swimming or fishing habitats. Original water routes, bridges, arbitrary water removal, high-drop regional ledges and existing structure deletion remain protected. No live game or save changes. CI/browser/physical acceptance pending.

Four proposed closeout phases remain: 11.31.21–24. Current implementation scope is not production approval.

Prior CI 49419646397 passed 108/108 Node tests; browser startup failed at fingerprinting untracked dependency paths. Separate Git path hashing from HTTP path authorization, exclude untracked node_modules, and retain checkout containment checks. Added six focused regional tests and actual pond Chromium fixture. New CI pending.

Synthetic native movement passed for fence/gate, cliff/pond, stairs/ledge and route closure; corrected asynchronous rejection fixture for invalid operations. Full CI remains the release gate.
