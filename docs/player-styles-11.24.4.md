# Phase 11.24.4 — Animation and appearance persistence

The production renderer now selects all four distance-driven walking and running poses, idle, both seated water poses and a short interaction pose. All land poses share the same foot anchor; swimming uses the seated anchor. Reduced motion suppresses water bobbing. Legacy saves receive the gender-matched classic appearance; all six valid IDs survive JSON persistence and Continue. The existing mount requirements, camera, collision and battle systems are unchanged.

The previous phase regression failed solely on a hard-coded old game.js cache tag in the settlement artwork test. The assertion now checks a versioned production script while keeping the actual settlement rendering assertions intact.

Browser QA exercises every style on both phone profiles using the production Continue flow; animation routing and frame bounds are unit tested. In-game visual polish and NPC/camera changes remain later phases.
