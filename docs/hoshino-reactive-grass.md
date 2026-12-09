# Reactive tall grass

Hoshino's existing encounter-grass art now responds to the player's interpolated on-screen feet. Entering a tile pushes and shortens nearby native pixel blades away from the feet. A short 280 ms recovery follows the player as they move on; stationary idle grass remains static. The original rear/front layers, tile coverage, colors, root positions and world encounter mask stay unchanged. No new grass assets or external sources: this uses the project's original procedural pixel artwork.

The effect is ephemeral runtime rendering state, keyed by projected world tiles, so ordinary outdoor chart seams remain continuous. Only visible eligible grass cells get a reaction; reduced motion, interior changes, teleport jumps and long frame gaps clear it. Airborne ledge hops do not press new grass. No game saves, movement, collision, encounter probabilities, map data, or player sprite measurements are modified.

Automated tests cover local contact, residue decay, stale-state clearing, reduced motion, airborne movement, grass blade bounds and preserved layers; native browser evidence is a separate QA gate. Owner visual approval is pending.
