# Phase 11.24.5 — NPC art

Original role-based native pixel templates cover residents, family, researchers, assistants, healers, merchants, rival, leaders, trainers, farmers, guards and harbor workers. Generic actors use deterministic palettes, four directions and walk poses, with a bounded canvas cache. Standing artwork occupies 19–20 native pixels and shares the player's foot anchor. Dedicated named sheets and explicit editor overrides retain their art and are aspect-fitted within 32×40 world pixels. Legendary encounters and battle portraits remain unchanged. No movement, collision, map or story changes.

Previous player-style browser persistence test timed out on a fixture reload. Fixture now leaves the running world before injecting a save and checks the restored value explicitly; browser rerun required to confirm the diagnosis.
