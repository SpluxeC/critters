# Animation standards
- Player walking/running: continuous interpolated movement and camera tracking; preserve tile collision and encounter accounting. No snap or fade at outdoor chart seams. Keep crisp sampling without introducing visible jitter.
- Four directional walk cycles, coherent foot anchoring and idle state; movement cadence matches speed. NPCs nearby should not share synchronized routines.
- Water, waterfalls and selected foliage may loop with coherent cadence and stable tile edges; avoid synchronized flashing.
- Tall grass responds when traversed; ordinary decoration need not animate continuously.
- Doors animate only on interaction/entry or exit: closed, opening, open, closing, with frame timing and threshold state synchronized. Never use doors for outdoor chart boundaries.
- Test on portrait mobile, including sustained running, direction reversals, watch interaction, background/resume and save/reload. Record frame pacing and device/browser; do not assert a frame rate without measurement.
