# Continuous Hoshino overworld and encounter vegetation

Owner requested a single continuous outdoor world rather than section changes, and tall grass only for outdoor land encounters.

## Implemented
- Native renderer uses the existing three tall-grass variants, including a foreground pass over feet.
- Habitat classification is shared with wild encounters. Land paint on traversable outdoor tiles receives tall grass; water, caves, interiors, roads, bridges, doors, safe unpainted areas, restrictions and objects are excluded. Encounter rates, species, collision and source geography are unchanged.
- Shared-world layout module projects all 14 portal-linked settlements to their exact regional marker centers at native tile resolution. Every local tile is addressable in world space, with viewport queries and reverse lookup. All 30 existing route links retain their original junction, requirement and direction. Tests cover every local tile in these settlements.

## Not yet active in production
The existing outdoor cross-dissolve/portal runtime remains active. The layout module is a tested foundation, not a completed seamless overworld. The regional source is a coarse 200×200 planning grid and the local maps are separate detailed sketches. The old links can span hundreds of runtime tiles. Simply removing the transition would teleport the player or create disconnected roads.

Next implementation gates:
1. Derive continuous connector paths from local exits to authored regional junctions. Preserve source boundaries, elevations, all progression requirements, regional actor/prop placements and water access. Do not create unapproved shortcuts.
2. Resolve Mizuhama's western junction inside the projected footprint and its pier exit with four water tiles between the authored endpoint and the edge. Validate all other connections, including remote gates.
3. Integrate global navigation, viewport rendering of neighboring settlements and region together, and continuous camera movement. Only actual interiors/caves should use separate scenes. Preserve save compatibility, local encounters, doors, Gym access, atlas coordinates and trainer routines.
4. Validate every route in both directions, all progression stages, real mobile walking/running across boundaries, and mobile performance. Verify no new impassable seams, gates bypassed, or outdoor transitions remain.

The proposed world projection is a derived runtime arrangement, not a modification to the uploaded blueprint. No production corridor geometry has been invented or approved.
