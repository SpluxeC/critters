# Phase 10.2 — Blueprint codec

Use Node 22+ on the development branch:

```sh
node hoshino/convert.mjs /path/to/hoshino-world-design-09.critters.json data/critters.json hoshino-world-v1.json
```

The command pins the exact source SHA-256 and the Git blob SHA of the species catalog. It refuses to overwrite a file. It reconstructs the original JSON and performs a deep equality test before writing. The runtime format is version 1: map metadata and stable parent/child map IDs, 16-by-16 **authored cell** chunks, terrain run-length encoding, per-layer shared value dictionaries, sparse overlay pairs and stable species bindings. Regional cells still represent 25-by-25 game tiles. The codec does not synthesize actual walkable tiles or implement collision. Use readChunk and readCell for lazy decoding; do not use decode during normal gameplay. The compact bundle is loaded as one JSON at this stage; network streaming and cache limits come later. Preserve all raw source annotations. Scripted/native teams and unresolved dynamic rival slots must remain under existing runtime logic, never inferred from free text.

Actual master test: 137 maps, 140204 cells, 717 chunks, 6193 encounter cells, 63 distinct encounter tables, 64 bound encounter species, 105 explicit team bindings and 7 deferred teams. Output 1138306 bytes (source 5508096 bytes). Round-trip equality, source corruption, map edges, malformed run, altered legendary level and missing encounter species tests passed locally against referenced catalog records extracted from the pinned repository. The CLI verifies the entire catalog blob when run in a checkout. The generated pack is delivered separately; the original blueprint remains the master. Do not activate this data in the legacy game, or deploy the development branch. Phase 10.3 will create the lazy game-tile generation adapter.
