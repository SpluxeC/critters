# 11.31.27 — Existing route path painting

Select Terrain and a compatible material (grass, yard, path, road, plaza, stone), choose Terrain brush, and paint inspected dry walkable regional path overlays. The original path overlay is retained for gameplay; the rendered material changes independently, including native material transitions. Compatible nonblocking decoration brush placement on empty route tiles is supported. Undo and redo use the same draft transaction history. Blocking construction, forest placement, bridges, protected connectors, elevation, restricted travel, encounter grass and occupied objects are not opened by this change. This is not an unrestricted route geometry rewrite.

Local compiler accepts route-specific source records and preserves underlying regional travel, progression, route and encounter metadata. Native candidate staging and global audit remain mandatory. Hosted drafts remain separate from game publication. Prior 11.31.26 hosted smoke passed; new route-specific checks and native compiler verification pending. No live map or save changes.

The existing regional browser suite now discovers real native path tiles with bounded probes, validates a road-material and fern draft, and stages it through the actual candidate and world audit. CI execution pending.
