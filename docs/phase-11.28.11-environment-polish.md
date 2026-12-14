# Phase 11.28.11 — Final environmental polish and corrections

Status: active. Base 1cdf300808fece0b051cddf2dc13b8935bd79e81. Owner authorized final environmental polish. Source corrections and acceptance coverage in this change; new CI results and visual approval pending.

## Reviewed evidence
- [Dedicated 11.28.10 acceptance run](https://github.com/SpluxeC/critters/actions/runs/49197435508): source and mobile jobs passed. 38 captures (14 settlements, four routes and reduced-motion revisit per device). Approx. 60 draws/s; reduced-motion revisits zero animated draws. These are emulated stationary fixtures, not physical-device or sustained touch traversal results.
- [Screenshot and report archive](https://github.com/SpluxeC/critters/actions/runs/49197435508/artifacts/16711267035) generated; reviewed logged measurements, not individual screenshots.
- Route 13 and Route 43 recorded zero actual decoration draws on both devices. The previous acceptance script asserted draw counts for settlements only.
- [Broader mobile QA](https://github.com/SpluxeC/critters/actions/runs/49197435517) advanced past the narrator but failed on Route 47 basin fixture: save recovery reported (2867,2987) instead of (2873,2987). [Full regression](https://github.com/SpluxeC/critters/actions/runs/49197435456) 579 pass, 47 fail; no claim that all legacy failures are harmless.

## Corrections
- Both settlement fence render paths share the same live guard for the center and neighbors (same map, forest, obstructed, no endpoint/lot/prop/actor/encounter grass conflict). The Hinode path no longer draws isolated zero-mask posts. Failed connections fall back to existing boundary art; reciprocal topology is enforced in the mask functions. Regression cases cover denied center, adjacent arm, isolated end and non-fence center.
- Browser harness finds guarded, route-ID-specific decoration anchors around the Route 13 and Route 43 old camera positions; actual atlas/fence/animated draws are now required for every route and settlement. Dedicated fence fixtures prefer corners and require actual fence atlas draws. No production debug interface or navigation change.
- Route 47 mobile smoke fixture now uses the exact coordinate observed after save recovery. Strict position assertion remains; next deployed run must verify it. This is a fixture correction, not a claim of a repaired navigation defect.
- Existing original art, approved layouts, collision, saves and progression unchanged.

## Remaining acceptance
Fresh CI on the corrections; inspect screenshots for visual quality, clipping, depth, spacing and joins; verify physical touch traversal, sustained running, doors, stairs and gates; owner approval. Five unmatched specialized roles (two reed weaving tables, water-level display, kite work table and basalt bench), specialist motion art and unsafe deferred candidates remain listed in earlier reports. Do not place mismatched or drawn-in placeholders or force unsafe placements. The 47 broader regression failures remain a separate unresolved workstream. No visual-complete status until evidence and approval exist.
