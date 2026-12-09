# Phase 11.24.6 — Camera framing

The shared camera uses 15 horizontal 32-pixel tiles in portrait, with vertical coverage based on aspect ratio. Landscape preserves at least 10 vertical tiles, giving exactly 15×10 at 3:2. No arbitrary minimum zoom overrides small mobile widths. Camera tracks interpolated positions with canvas-pixel snapping and nearest-neighbor rendering. Touch hit testing in Hoshino uses the actual last rendered camera transform and projected player tile, with stale/resize guards. Legacy world uses the same scale; map-editor zoom remains independent. No changes to maps, collisions, movement or battle.

Acceptance reference screenshots use matching camera geometry. Unit coverage includes portrait and landscape sizes, fractional movement and touch coordinate inversion. Actual visual comparison remains pending browser artifacts.
