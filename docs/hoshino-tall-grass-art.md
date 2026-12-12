# Hoshino tall grass art — overlay rendering

Published 32×32 transparent sprites with three biome palettes (green, cold, dry), three variations per palette, two layers and twelve poses. The renderer draws the rear foliage before actors and the foreground at foot height. Local contact selects pressure/direction poses; walking is gentler, running is stronger, and the existing transient contact map clears on recovery or transition. No encounter data, map collision or tile placement is modified. Original legacy editor assets are unchanged.
