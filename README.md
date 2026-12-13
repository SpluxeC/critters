# Critters — The Beginning

An original Japanese-inspired browser monster-collecting RPG.

## Play
Visit **https://spluxec.github.io/critters/**. GitHub Pages publishes `main` from `/(root)`. The game saves to your browser's local storage.

## Shared development knowledge base

Start every development session with [PROJECT_MEMORY.md](PROJECT_MEMORY.md) and [CURRENT_PROGRESS.md](CURRENT_PROGRESS.md). Maintain the [roadmap](DEVELOPMENT_ROADMAP.md), [design decisions](DESIGN_DECISIONS.md), [art standards](ART_STANDARDS.md), [Emerald comparison](EMERALD_COMPARISON.md) and [development rules](DEVELOPMENT_RULES.md) alongside code. [AGENTS.md](AGENTS.md) defines the workflow. Historical notes below may describe superseded prototypes; check current source and progress.

## Implemented through the current development phases
- New Adventure: choose the original male or female player sprite and name your character.
- Top-down tile navigation, NPC interaction and a research laboratory.
- Rock, Water or Electric **starter type placeholders**, with the childhood rival choosing the advantaged starter.
- Tutorial rival battle with no money penalty, even on a loss.
- Starting Village → rice-field Route 1 → first small town → bamboo Route 2 → foothills Route 3 → traditional Garden Town.
- Optional Hidden Forest reachable from Route 2; Mountain Cave requires the first badge's Critter Index vegetation cutter.
- Wild encounters drawn from the 200-species habitat registry, four equipped moves from the 312-move library, type effectiveness across the expanded type chart, switching, potions and revives.
- Capture beam with higher success when the target has lower HP. Maximum eight active Critters; excess captures automatically go to home storage.
- Experience only for participating Critters, levels, HP, trainer rewards, loss penalty and blackout recovery.
- Critter Centers heal party, allow storing/retrieving Critters, and install/remove up to four basic modules.
- Shops sell potions, revives and basic Critter Index modules. Modules affect battle values automatically.
- Route trainers with interaction/sight triggers and optional rematches.
- Childhood rival battle at the entrance to the first Grass Gym; defeat not required to proceed.
- First Grass Gym: three trainers, garden mechanism and an overgrown maze, plus a four-Critter level 13–18 leader. The first badge unlocks cutting vegetation.
- Browser-local saves and Continue compatible with previous prototypes.

## Controls
- Arrow keys or WASD: move
- E / Enter: interact or advance dialogue
- I: Critter Index
- On mobile: directional pad, Talk / Use and Index buttons
- Save Game button, or save through the Critter Index

## Current limitations
This is a substantial playable prototype, not the finished full game. The 200-species and 312-move draft libraries are integrated into wild encounters, regional trainer battles and the searchable Critter Index. Original artwork and final creator-approved species designs are still pending. The starter and rival-starter placeholders remain until official starter designs are assigned. The four-move combat model and module values are simplified initial implementations; full status mechanics, smart enemy strategy, exploration collectibles, detailed NPC quests and production audio/art remain in later phases. The Garden Town cutting unlock is functional for the Mountain Cave entrance; additional vegetation-cut interactions will be placed as maps expand.

All approved type relationships are retained in the 15-type matchup data. The selected single-player Gym uses 1v1 battles; 2v2 trainer-only encounters remain future work.

## Release scope
The approved initial release targets the first Grass Gym badge, with optional exploration after that milestone.

## Phase 9 — Species gameplay integration (November 2026)
The Index reads the 200-species registry and 312-move library, including habitat filters, learnsets, stats, discovered/captured records and party species names. Regional trainer teams now select distinct non-legendary draft species from their areas while keeping their approved types and levels. Tutorial and rival starters remain placeholders. The game preserves fallback type-based encounters and moves when catalogs cannot load.

## Phase 10 — Battle stability (November 2026)
- Damage-over-time conditions now tick after both teams complete their actions, including faint checks and logged HP loss.
- 2v2 action selection validates legal active targets and prevents two teammates from reserving the same switch-in.
- Empty ally-target menus fall back safely to self, while enemy targeting never substitutes the acting ally.
- Trainer AI can consider ally-targeting moves for both deployed teammates.
- Existing type effectiveness, PP, 1v1 wild encounters and trainer-only 2v2 rules remain unchanged.

## Phase 11 — Capture and party management (November 2026)
- Maximum active party size is **8**. New captures join the party when space is available and automatically go to home storage otherwise.
- Capture Beam displays an estimated catch percentage based on wild Critter HP; chances still use the existing formula.
- Critter Center maintenance displays species names and lets players move party members up or down, send them home, and retrieve stored Critters while preserving at least one active partner.
- Save migration keeps any excess party entries in home storage instead of discarding them.
- Party editing and retrieving Critters remain exclusive to Critter Centers.

## Phase 12 — Critter Center storage and watch maintenance (November 2026)
- Home storage browser supports name/type/level search, stored-order/name/level sorting, and 16-entry pages for large collections.
- Stored Critters can swap directly with a selected party slot even with eight active members. Reordering, sending home, and retrieving remain Center-only.
- Module maintenance now shows all four watch sockets, owned/equipped quantities, module descriptions, and safer installation/removal checks.
- These changes reuse the existing saved party, storage, and module arrays without altering the eight-Critter party limit.

## Phase 13 — Wild encounter and regional balancing (November 2026)
- Wild encounter rates are tuned for Routes 1–3, Hidden Forest, Garden Town outskirts, and Mountain Cave. After a wild encounter, at least four additional eligible wild-terrain steps must pass before another random encounter. The first Route 1 encounter remains guaranteed after five exploration steps.
- Wild species are selected from the existing authored habitat registry, with per-region starting level bands: Route 1 (2–5), Route 2 (5–10), Hidden Forest (7–14), Route 3 (10–18), Garden outskirts (12–20), and Mountain Cave (15–22).
- With additional badges beyond the first, the encounter-level ceiling of advanced regions increases by two levels per badge, capped at twelve extra levels. High-level species become eligible for wilderness revisits when their original habitat ranges overlap the new ceiling.
- Existing rarity, discovery novelty, day/night type influence, and first-badge legendary gating remain intact. All 200 species records and their original habitat entries remain unchanged. The encounter cooldown counter is saved compatibly with old browser saves.

## Phase 13 follow-up — smaller starting wild rosters (v42)
- Each of the 200 authored species retains its single original home region; no species or habitat records were deleted or reassigned.
- Instead of making every resident eligible immediately, the starting wild roster contains up to 9 species on Route 1, 12 on Route 2, 12 in Hidden Forest, 13 on Route 3, 12 near Garden Town, and 13 in Mountain Cave (subject to the area's level limits and existing legendary restrictions).
- Every eight wild encounters within a particular region unlock four more eligible resident species for that same region. Wild-encounter progress is saved per region, so exploration gradually reveals more species without making them appear in other locations.
- The existing weighted rarity system remains in force (rare species have far lower weights than common residents). The Critter Index describes this regional discovery behavior.

## Phase 14 — Progression, leveling and evolution polish (v43)
- In the Critter Index Party screen, each active Critter now displays its current XP, XP required for the next level, a visual progress bar, and its next authored level-up move (when one exists).
- Defeating a Critter now reports level-ups, newly learned moves, and evolutions in the battle log.
- Existing XP rewards, level thresholds (level × 12), per-level HP growth (+4), four equipped moves, and authored conditional evolution chains are preserved. The eight-Critter party limit and old save schema are unchanged.

## Phase 15 — Exploration and world discoveries (v44)
- Added optional glowing landmark discovery markers on Route 2 (Bamboo Wayfinder), Hidden Forest (Shrine), Route 3 (Mountain Lookout), Mountain Cave (Crystal Alcove), and Garden Town outskirts (Memorial).
- Walking over a landmark triggers a one-time description and reward (Potions, Revives, or credits) without blocking movement or modifying the maps' collision footprints.
- Each discovery is saved in the existing `s.discoveries` collection; returning to a collected location grants no duplicate reward.
- The Critter Index Records screen now lists landmark discoveries and completion count. Existing Route 1 finds, story progression, battles, and eight-member party cap remain unchanged.

## Evolution stones and expanded Critter Shops (v45)
- The First Town and Garden Town shops now sell twelve type stones for 220 credits each: Grass, Water, Fire, Rock, Electric, Ice, Flying, Shadow, Ghost, Venom, Psychic, and Fighting.
- Stones are stored in the Critter Index item inventory. Twelve authored draft Critter evolution paths now require the original minimum level **and** the corresponding stone: Thistlehop (Grass, Lv 23), Driftkip (Water, Lv 18), Emberling (Fire, Lv 18), Bouldibble (Rock, Lv 18), Coilfin (Electric, Lv 18), Rimesnout (Ice, Lv 18), Breezlet (Flying, Lv 12), Umbrapip (Shadow, Lv 18), Booquill (Ghost, Lv 18), Mirelet (Venom, Lv 12), Oracub (Psychic, Lv 18), and Sparlet (Fighting, Lv 18).
- To evolve, reach the specified minimum level, own the matching stone, and select **Use Stone & Evolve** in the Critter Index Party screen. One stone is consumed only on a successful evolution. Automatic level-up evolution cannot use a stone. All other evolution paths and conditions remain unchanged.
- The expanded shop keeps healing items and modules available; modules still require a Critter Center for installation. Existing save inventories are compatible.

## v46 — Normal, Steel and Ground evolution stones
- Added Normal Stone, Steel Stone, and Ground Stone to both existing Critter Shops for 220 credits each, bringing the current stone catalog to 15 types.
- Staticat requires Normal Stone and Lv 23; Granipup requires Steel Stone, Lv 23 and the first badge; Pebblit requires Ground Stone and Lv 12. These are editable draft evolution assignments.
- Existing evolution conditions remain cumulative: a stone never bypasses its minimum level, time, place, or badge requirements. All 200 species and existing inventory/save rules are preserved.

## Phase 16 — Cinematic world animation (v47)
- The rice paddies on Route 1 and in the starting village have layered, curved rice stalks with individual leaves and golden grain heads. Broad, traveling wind waves bend the plants smoothly over time; flooded paddy floors have subtle reflections and ripples.
- Tall grass and wooded foliage respond to the same deterministic wind field; ponds and streams have moving water highlights. Forest and bamboo environments get restrained moving sunbeams and haze, while cave lighting has a cooler tint.
- The improvements run entirely in the renderer. Map coordinates, collision, NPCs, interactions, encounters, saves, battles, evolution stones and the eight-Critter party maximum are unchanged. No new image assets are needed.
- JavaScript syntax was checked; live in-browser visual/performance testing remains necessary, particularly on mobile devices.

## Phase 17 — Battle visual overhaul (v48)
- Battle scenes now overlay type-colored animated attack trails, traveling energy cores and impact rings, with separate directions for ally and enemy actions and a miss-aware effect.
- A successful Critter Index capture-beam result displays a brief illuminated watch, beam, and registration animation in the battle completion panel.
- Evolution notifications have a celebratory shimmer. Responsive CSS and a reduced-motion fallback keep battle controls accessible.
- Animations are presentation-only and do not alter combat math, PP, action order, capture chances, evolution conditions or saves. No new Critter artwork is required.
- JavaScript syntax checks passed; end-to-end browser/mobile testing remains outstanding.

## Phase 18 — NPC side quests (v49)
- Four optional side quests are available through existing friendly NPCs: Rice Farmer on Route 1 (capture two Route 1 Critters after accepting; 90 credits and one Potion), Town Naturalist in First Town (capture two Route 2 Critters; one Grass Stone), Forest Guide in Hidden Forest (discover the Hidden Forest Shrine; one Ghost Stone), and Garden Caretaker in Garden Town (discover the Garden Memorial; one Water Stone).
- Speak with a quest NPC to accept or decline. Progress is recorded per quest; return to the same NPC to claim the one-time reward. Objectives are independent from trainer battles and do not block story progression.
- Quest progress and completion are displayed on the Critter Index Records screen. New quest state uses additive, old-save-friendly fields (`sideQuests`, `questCaptureCounts`) and preserves existing party, storage, evolution stones, and captures.
- A completed objective alone does not automatically grant a reward. Players must talk to the quest giver and explicitly claim it.
- The JavaScript syntax check passed; full gameplay and mobile interaction testing remain pending.

## Phase 19 — Gameplay stability and regression checks (v50)
- Fixed a real battle bug: when all PP is exhausted, Last Resort no longer permanently inserts itself into a Critter's four learned move slots, which previously could erase one learned attack. Last Resort remains available as a temporary fallback.
- Added a guard so captures do not proceed if the target is already unavailable.
- Added `tests/smoke.test.mjs`, a dependency-free Node.js regression test suite covering: game source syntax, 200-species / 312-move integrity, authored evolution links and stone IDs, capture odds, eight-member party overflow into home storage, cumulative stone-and-badge evolution requirements, optional quest progress, and the Last Resort regression.
- Added `.github/workflows/critters-tests.yml` to run these tests on future pushes and pull requests using Node 22.
- To run locally: `node --test tests/smoke.test.mjs`.
- Isolated runtime logic and data checks were performed through the connected repository tools. Full device/browser integration and GitHub Actions run results were not available for verification in this session.

## v51 — Three cinematic tree variants
- Added the three approved transparent tree designs as self-contained assets at `assets/trees/broadleaf.svg`, `assets/trees/tiered.svg`, and `assets/trees/round.svg`. They wrap compact PNG renditions so GitHub Pages can serve them without a build tool.
- All existing `T.tree` tiles now display one of the three leafy tree variants, selected deterministically from tile coordinates. Tree sprites have layered branches, textured bark and foliage and subtle wind-driven sway.
- Dense forest and bamboo areas use appropriately smaller tree art; more open regions display larger canopies. The collision footprint, tree locations, walking routes, terrain, NPCs, quests, and existing saves are unchanged.
- The original hand-drawn tree shapes remain available if the new assets have not loaded or fail to load. JavaScript syntax was checked, but live mobile-browser visual testing is still recommended.

## v52 — Classic-style battle screen
- The battle presentation now uses a scenic arena with layered hills, sky, clouds and foliage, side-by-side opposing and friendly Critters, and restyled type and health panels. Existing Critter placeholder icons remain until official artwork is added.
- At the beginning of each player action, players choose **Battle**, **Index**, or **Escape**. Escape uses exactly the existing Run action and is disabled in trainer battles.
- Battle reveals colorful attack cards arranged around the active Critter, with PP, type and (in 2v2) target names. Guard and Focus stay available as tactical battle actions; existing turn order, damage, move availability and 2v2 targeting are preserved.
- Index opens **Switch Critter**, **Use Item** (Potion/Revive), and (during wild battles) **Critter Index Capture Beam**. Back navigation returns to the preceding menu without consuming turns.
- UI changes are responsive for portrait and landscape phones and support reduced-motion preferences. The party remains capped at eight, and stored Critters remain accessible only at Critter Centers.
- Tests now include classic battle menu states, move buttons, Index controls and trainer Escape restrictions. This release has passed JavaScript parsing and isolated rendering/menu tests; physical device visual tests are still pending.

## v53 — Battle arenas reflect the map and indoor buildings
- The environment at the instant a battle starts is captured as an ephemeral scene snapshot: current area, tile terrain (rice, tall grass, stone, flowers, path, water or field) and world time phase. Battle transitions or subsequent world changes do not alter this scene mid-fight.
- Distinct scenic arena treatments now cover Starting Village and Route 1 rice paddies, First Town, Route 2 bamboo, Hidden Forest, Route 3 foothills, Mountain Cave, Garden Town, Grass Gym, Research Laboratory, Player Home, and Village Home. Caves use rocks/crystal textures rather than blue sky; laboratories, homes and gym battles use interior walls/flooring.
- Day, dawn, dusk, and night tint the outdoor scenes without changing battle logic, damage, PP, captures or the approved Battle / Index / Escape controls.
- The terrain variants and location labels are expressed as CSS classes on the battle arena; no world maps, collision or existing save fields are modified.
- Added regression checks for environment classification, snapshot independence, and CSS coverage across all areas. JavaScript syntax validation passed; real device/browser visual testing remains pending.

## v54 — Eight approved cinematic battle paintings integrated
- All eight creator-approved, **background-only** images are committed to `assets/battle-scenes/` as standalone self-contained web-ready SVG files (each wraps a compact JPEG rendition of the exact corresponding original painting). None of the temporary Pokémon-containing mockups is used, and the discarded blue-crystal/lantern cave image is explicitly excluded.
- **Rice Fields** (`rice-fields.svg`) is used for Starting Village and Route 1; **Bamboo Forest** (`bamboo-forest.svg`) for Route 2; **Hidden Forest** (`hidden-forest.svg`) for Hidden Forest; **Mountain Foothills** (`mountain-foothills.svg`) for Route 3; **revised natural Mountain Cave** (`mountain-cave.svg`) for the cave; **Town & Garden** (`town-garden.svg`) for First Town and Garden Town; **Grass Gym** (`grass-gym.svg`) for the Gym; and **Research Laboratory** (`research-lab.svg`) for the Lab.
- Battlefield artwork is selected from the existing battle-start environment snapshot, so moving regions never swaps backgrounds mid-battle. An existing procedural indoor backdrop remains for Player Home and Village Home, which did not receive a separate commissioned painting.
- The rice and bamboo images get a slightly closer crop, following creator feedback that opponents could look too distant. The images stay behind the live Critters, overlays, HP cards, attack buttons and Battle / Index / Escape menu.
- Existing day/dusk/night arena effects, move targeting, 1v1 and occasional 2v2, capture chances, eight-Critter party cap and saved progress are preserved.
- Regression tests verify that all eight asset files exist, contain actual image data, and are mapped to the intended regions. JavaScript syntax and static asset checks were run; in-browser/mobile rendering still needs device verification.

## v55 — Fullscreen cinematic battles and full-screen paused Critter Index
- The battle dialog now occupies the entire visible game viewport; the chosen cinematic painting fills the background edge-to-edge, with ally/enemy figures and HP panels layered over it.
- The opening Battle, Index, and Escape actions are vertically stacked over the bottom-right corner of the arena, rather than appearing below it. Attack buttons remain over the battlefield when Battle is selected. Layout accounts for phone safe areas and short landscape screens.
- Selecting Index opens the actual Critter Index as a **full-screen takeover**. The active encounter and queued actions stay in memory; inspecting tabs and returning to battle does **not** spend a turn.
- In battle, the Party tab offers **Switch into battle** for eligible reserves, the Bag tab offers Potion and Revive actions, and a wild battle's Index offers Capture Beam. Choosing one of those queues the original battle action and uses the existing team-turn combat rules.
- Battle Index intentionally hides evolution actions and Save / Return to Title; permanent party rearrangement, home storage retrieval and module maintenance remain Critter Center-only.
- The existing eight-approved cinematic backgrounds, individual arena mapping, 1v1 and occasional 2v2, eight-Critter party cap, evolution stones and existing saves are preserved.
- Added smoke tests for the full-screen UI and opening/closing the Index without changing active turn or pending actions. JavaScript syntax and isolated pause/restore checks passed; a full mobile-browser visual check is still recommended.

## v56 — Discovery-order Critter IDs (not separate display numbers)
- Species IDs **are** the Critter Index numbers: `cr-001-...` through `cr-209-...`, with no independent `number` field. This supersedes the earlier idea of keeping old internal IDs with separate display-order numbers.
- #001–#003: three-form **Water** starter family; #004–#006: **Rock**; #007–#009: **Electric**. Their final names, designs and artwork remain reserved for Cody and Kyle; each family currently has two level-up evolution links (three total forms, matching the nine reserved slots).
- Starter-exclusive moves registered in `data/moves.json`: **Tidal Heart** (Water), **Bedrock Vow** (Rock), and **Storm Promise** (Electric), learned at level 14 by every form of its respective lineage. Existing starter type advantage rules are preserved.
- #010–#209 are the original 200 draft world species, ordered by likely discovery location and minimum encounter level, with every one-/two-evolution family numbered directly next to its forms. Each existing creature retains its type, authored habitats, moves, evolution requirements, and restricted Dragon/Primordial/Beast status.
- Save migration runs after the full species catalog loads. A `legacySpeciesId` alias within each species entry safely translates old party and stored Critters, capture logs, evolution histories, and collection records to the new actual species IDs; no duplicate discovery numbering is maintained.
- The starter-selection and childhood rival systems now instantiate their reserved real species IDs, with a safe fallback if species data is still loading. Collection and Index search, entry cards, and evolution-chain labels parse numbers directly from IDs.
- New regression coverage checks real sequential IDs, family adjacency, unique starter move exclusivity, and old-save migration. Existing shop and battle functionality remains unchanged.
- **Total Index entries: 209** (200 existing drafted world species plus nine reserved starter forms). Original starter art is still pending.

## v57 — Critical pre-v56 starter migration hotfix
- **Do not infer a starter from the first party slot or from its type/level.** An ordinary same-type catch must remain an ordinary catch even if the original starter was moved to Home storage or reordered.
- A type-only Critter is assigned the reserved starter ID only if it has an explicit `starterOrigin: true` marker. Newly chosen starters receive that provenance flag automatically. Older type-only starters without reliable provenance remain **unidentified rather than guessed**; preserve them for manual review.
- Before pressing Continue on a save that has not completed the new ID migration, the game stores a non-overwriting raw localStorage backup at `critters-v1-before-species-id-migration`. The backup is separate from the primary `critters-v1` key.
- The ID remapping now executes before normalizing party/storage when Continue is clicked **and** after asynchronous species loading, covering either order of operations.
- Added regression tests for same-type catch in first slot, unmarked starter in Home, marked starter in Home, idempotence and backup wiring.
- **Important recovery limitation:** A previously loaded v56 save that has already autosaved the wrong starter ID cannot be reliably repaired from the resulting record alone. Do not overwrite known-good earlier backups; restore or manually identify a Critter using verifiable saved history before assigning starter provenance.

## v60 — Official starter names and Kyle's nine approved sprites
- Water: #001 **Bubblit**, #002 **Rillisk**, #003 **Tiderax**.
- Rock: #004 **Grumlet**, #005 **Craghorn**, #006 **Titanstag**.
- Electric: #007 **Zappit**, #008 **Voltimp**, #009 **Stormbrute**.
- Copy only the nine original pixel-art PNGs from `tune/starter-battle-sprites-20261121` into `main` at unchanged paths and content; do not merge unrelated branch code.
- Starter selection shows first-stage sprite and name; battle figures, Index collection portraits, Index tiles, party details, and watch slots render these sprites with type-icon fallbacks for other Critters.
- Save migration, authoritative IDs, starter signature moves, evolution rules, and portrait battle layout remain unchanged.

## v64 — Starter signatures at level 70 and universal level cap
- Water, Rock, and Electric starter signature moves unlock at level 70 for all three stages instead of level 14.
- All Critters cap at level 100, with no XP accumulation or further level-ups at maximum. Existing party and home storage saves are clamped and the party view displays MAX LEVEL rather than Level 101.
- Previously approved starter names remain until replacement names are approved.

## v65 — Provisional starter evolution names
- Water: #001 Drizzlet → #002 Riptalon → #003 Tidalisk.
- Rock: #004 Craglet → #005 Granibuck → #006 Monolithorn.
- Electric: #007 Sparkin → #008 Voltrix → #009 Tempestrike.
- These provisional names replace the v60 names for display and gameplay only. Species IDs, art paths, starter origin, evolution rules, saves, and level-70 signature moves remain unchanged. Existing saved Critter names are refreshed from species metadata.

## v66 — Natural random wild encounters
- Removed encounter-count and battle-count species unlocking. Every species authored for a region can be encountered from the beginning when its habitat overlaps the area's currently permitted level range; normal legendary badge restrictions still apply.
- Every eligible wild tile independently rolls that area's encounter probability rather than requiring a four-tile cooldown. The first Route 1 encounter guarantee remains for introductory progression.
- Species selection remains weighted by rarity, discovery status and day/night influences; original habitats, level bands, badges, saves, capture mechanics and the full Critter library remain intact. Legacy regional encounter counters are ignored, not deleted, for old-save compatibility.

## v67 — Battle interface refinement
- Battle, Index, and Escape are text-only, shorter buttons.
- Active allied HP cards appear beneath the player's Critter, above the battle narrator (including two allied cards in 2v2).
- The player's combat artwork is larger and positioned closer to the foreground; opponent placement remains unchanged.
- Attack and hit effects display once on resolution rather than replaying on Battle, Index, Back and other interface redraws. Ambient Critter hovering is disabled during battle menus.

## v68 — Battle narrator, health and overlay polish
- Allied active HP cards now use the opponent's original card colors and sit flush with the top of a full-width narrator strip.
- Battle, Index, and Escape are vertically stacked without gaps directly above the narrator, while the narrator extends edge-to-edge underneath.
- Removed redundant in-arena Critter name captions and the oval auras plus artificial arena ellipse overlays; battle sprites, background paintings, and genuine move effects remain intact.

## v69 — Visible build identifier
- Show the current v69 build label on the overworld and combat status header, correcting a stale v62 display that made successful battle deployments look unchanged.
- Refresh the game script query token for a clean asset request when loading the updated index page.

## v70 — Battle Use/Critters and PP supplies
- Four black-bordered commands in a 2×2 cluster: Battle, Use, Critters (blue), Escape.
- Use opens the watch bag with HP Potion, Revive, purchasable PP Potion (restores up to 10 PP to one move), and the capture beam during wild encounters; PP Potion is stocked in shops for 45 credits.
- Critters opens the watch Party screen with existing legal in-battle switch actions; original turn cost is retained.
- Allied health card now has an opaque pale background with dark lettering for contrast across battle scenery.

## v71 — Focused watch access from battle
- Use opens only battle-usable inventory actions and the Capture Beam (wild battles); no unrelated inventory or watch tabs.
- Critters opens only the clock-style party selector, with switching directly from the selected clock slot; no tabs during combat.
- Removed the redundant Party tab from the full Index; normal clock/party info remains accessible without duplicate tabs.
- Blue Critters battle button now has black text.

## v72 — Simplified Attack selection
- Renamed the primary battle command from Battle to Attack.
- Tapping Attack displays only the existing move choices around the active Critter. The previous Guard/Focus/Back pop-up is removed, and Attack toggles the move choices closed.
- Blue Critters button now has a dark label matching the rest of the battle menu's dark text style.

## v73 — Battle narration and sequential attack turns
- Attack, Use, Critters, and Escape now share dark text on their colored buttons.
- Opening Attack displays “Choose a move…”; each move announces “[Critter] uses [move]” and displays effectiveness separately for type multipliers.
- Player and opponent actions now resolve individually rather than simultaneously. The narrator displays one line at a time; tap to finish typing, tap again to advance. An attack animation gets at least 820 ms before the next narrated line can advance.
- Preserves the previous turn ordering, PP rules, item usage, move effects, and save compatibility.

## v74 — Automatic battle narration
- Narration automatically advances one second after a message finishes typing, while preserving the separate attack effect minimum animation time. Taps still optionally finish typing or skip ahead.
- Removed the redundant “Resolving team turn…” overlay. Sequential player and opponent attacks are unchanged.

## v75 — Minimal overworld HUD and contextual controls
- Run/Walk button removed; double-tap the joystick (two short taps within 330ms) to switch, with a gold walking-mode ring on the joystick.
- Interact fades nearly transparent until the player faces an NPC, usable door, interior object, route inspection point, or gym entrance; dialogue can still be advanced.
- Removed the top Save button, the top DOM HUD, and the player/starter/money/badges canvas banner. The time/weather display remains.
- Changed visible 'credits' currency labels to 'money', retaining internal reward property names and saved monetary balances for compatibility.

## v76 — Subtle interaction affordance and joystick hint
- Increased the inactive Interact button visibility without changing the fully opaque interactable state.
- Placed “Double Tap-Run/Walk” immediately below the joystick as noninteractive fixed text; the joystick's placement and touch handling are unchanged.

## v77 — Index navigation reorganization
- Replaced the six top-level watch tabs with the player-name tab, Clock, Encyclopedia, and Tools.
- Player tab now contains Money plus Bag and Records inner sections; removed player name and Money/Badges/Captures counters from above the top navigation.
- Encyclopedia combines the previous Critters and Moves reference libraries, preserving their discovery, type, and search tools.
- Battle Use remains locked to battle supplies; battle Critters remains locked to the clock interface.

## v78 — Index-first watch with usable bag
- Index (formerly Clock) is the first and default top tab, before the player-name tab, Encyclopedia, and Tools. Top and inner tabs are text-only.
- Field Bag now allows Potion healing, Revive, PP Potion (target then move), and eligible evolution stones by selecting a party Critter. Items are consumed only when successfully used, and all actions save normally.
- Items not usable outside battle remain visible but unavailable; battle-only Capture Beam and battle menus are unchanged.

## v79 — Watch Settings
- Tools now lives in the Index tab as an internal section alongside the clock.
- The former Tools top-level tab is Settings, containing Save Game, Save & Return to Title and a note for future audio settings. No nonfunctional volume controls were added.
- Battle watch access still skips regular tabs.

## v80 — Route 1 artwork
- Imported 14 front and back sprites from Kyle's Route 1 branch and six species Falquill, Falrift, Falgrath, Toxidot, Mothoxin and Scruffin, leaving existing species intact.
- Front views appear for opponents and in Encyclopedia; rear views appear for players in battle. Scruffin's two color variants remain in the artwork registry.

## v81 — Regional atlas and Critter Center fast travel
- Index now has Critters, Tools, and Map inner tabs. Map shows a detailed, top-down illustrated atlas of the existing region with discovered location labels and a current-location indicator.
- Visited areas are tracked in old-save-compatible discoveredAreas; Critter Centers unlock only after the player speaks to the technician. Existing lastCenter is recognized for returning saves.
- Two legitimate destinations: Small Town Critter Center (tile 23,13) and Garden Town Critter Center (tile 14,14). Travel requires selecting the map marker and confirming, then uses the existing region transition/save logic.
- Undiscovered locations remain unknown. Interior labels appear in the discovered list. No new areas are invented.

## v82 — Connected non-linear overworld and fades
- Reworked the outdoor geography into two interconnected route loops: Starting Village → Rice Fields → Small Town → Bamboo Forest → Hidden Forest → Rice Fields, and Small Town → Bamboo Forest → Foothills → Garden Town → Small Town.
- All exterior chunks share a continuously scrolling camera and seamless tile drawing; moving across outdoor edges no longer cuts to a new screen.
- Preserved alternate paths, vines unlocked by the first badge, and cave entrance as an interior. Both sides of the gates are cleared into traversable paths.
- Added full-screen fade to black on building/cave entry and exit and prior to loading battles. Outdoor changes never invoke black fade.
- Removed region arrival dialogue popups. Existing save states, wild battles, center travel and quest locations remain preserved.
- Updated the illustrated Index > Map atlas to show the branching routes and loops.

## v83 — Varied-size terrain sections, longer fade and location HUD
- Exterior sections now use different playable dimensions (column widths 40/44/51/46 tiles, row heights 34/40) rather than identical 34×26 rectangles; existing authored buildings, NPCs and save coordinates are preserved in their original parts.
- New exterior terrain has deterministic tree lines, stone fringes, rice patches and irregular boundary outlines with pathways to the existing adjacent sections. Region crossing coordinates use each destination's actual dimensions so outward edges remain connected.
- The Index atlas overlays seven irregular, differently sized district footprints.
- Interior/battle fade-in and fade-out durations are each extended from ~250 to ~750 milliseconds, making the sequence about one second longer overall. Outdoor map travel remains continuous without fades.
- Current location name now shares the top-right HUD banner with the right-aligned in-game time and phase; entrance popups remain removed.

## v84 — Smooth outdoor boundary crossings
- Preserve the precise interpolated player position in WORLD coordinates across outdoor area rebuilds instead of snapping to the next area's local origin.
- Add a persistent spring-smoothed camera that follows the same world position across sections, eliminating camera recentering at transitions.
- Keep existing run/walk speeds, destination tile coordinates, save states, collision and outdoor no-fade rules unchanged.

## v2.32 — Larger, less uniform overworld
- Enlarged the outdoor grid from 36–51 tile columns and 34–40 tile rows to 36–145 tile columns and 56–72 tile rows. Original interiors, town services, story coordinates, and region gate coordinates are retained. The added terrain is built after the original authored core, avoiding a save-coordinate migration.
- Longer winding east/south connectors and branching biome-specific clearings replace the old short direct edge approaches. Existing regional links, badge restrictions, and fast-travel targets are unchanged.
- Each of the nine existing service towns receives a distinct outer street, plaza, residential layout and regional feature; new neighborhood buildings are scenery, not additional interactive interiors.
- Irregular forest, cliff and water margins shape the added walkable terrain. The rectangular internal chunk grid remains for seamless rendering; the illustrated Index atlas remains schematic rather than scale-accurate.
- Syntax and isolated geometry checks are covered; full browser/mobile playtesting and live deployment verification remain necessary.


## v2.34 — Temporary map editor

Open the Critter Index, select Settings, and choose **Open Map Editor**. The adventure simulation pauses and the independent editor camera opens on the player. Use the area selector to switch between the entire overworld and individual areas/interiors; drag to pan, pinch or use the wheel or zoom buttons, and use Fit for an overview.

The visual, searchable, paginated library includes 1,571 repository map-art files and the 17 terrain types. Select an asset once, then tap repeatedly to place it. Use Clear to deselect. The editor provides Place, Delete, Move (source then destination), Swap (select replacement first), Pick, and Pan. Choose whether a new asset is walkable scenery, a solid object, a dialogue sign, a one-time Potion chest, or a stationary dialogue NPC. Set its footprint and interaction text before placing. Existing registered NPCs and interactable objects retain their original IDs and functions when moved or reskinned; ordinary yard props, village fences/lanterns/stones, natural detail sprites and non-enterable neighborhood houses can also be rearranged.

Map edits are stored in the browser separately from adventure saves, including undo/redo and area reset. Exit restores the player's original area, coordinates and facing. Export JSON saves **critters-map-edits.json**, which can be shared with collaborators and imported on another device. Export before clearing browser data or removing the editor. These edits are not automatically committed to the repository; a later integration can bake the exported patches into the authored map data. 

For safety, structural service buildings retain their entrances/footprints and can be reskinned, but cannot yet be freely relocated or deleted. Certain hand-drawn architectural and story-specific elements are still authored directly in the game renderer, not independent assets. Native object relocation stays within its original map section; use a new placed asset to create an object in another section. Removing existing story NPCs/interactables can break progression, so use undo/reset and playtest after edits.

Validation: syntax, manifest, isolated editor operations and coordinate checks. Full browser/mobile playtesting is still required.


## v2.35 — Terrain construction and improved asset browser

Open **Browse assets** for a dedicated full-screen image library. Select a tile or asset and return to the map with the selection retained. The terrain brush supports 1×1, 3×3, 5×5 and 9×9 painting. Empty sectors in the existing world grid are buildable: choose grass or path to create real walkable land, and use Empty space / erase land to remove it. Newly painted land is stored in the existing local JSON map patch and appears in the Index atlas. To connect it to gameplay, paint matching walkable cells on both sides of a boundary with the sector's assigned neighboring region. New sectors have a single authored gateway region to preserve story gates; this does not expand the outer world grid or add arbitrary shortcuts.

The **Elevation tiles** category contains four directions each of stairs, solid cliff walls and one-way low ledges. Stairs can be traversed both ways along their axis; cliff walls are impassable; ledges can be jumped over only in the named downhill direction, with a clear, walkable landing tile. This is tile-based traversal rather than a separate multi-level elevation simulation. Existing maps are not automatically redesigned.


## v2.36 — Animated Assets

In the editor, open **Browse assets → Animated Assets**. The category contains 107 named animation presets using 170 existing art files. Tree, bamboo, grass and rice variants sway, water sprites have moving highlights, waterfalls and water channels flow, lanterns flicker, and building doors, chests, crates and cabinets use the authored opening sequences. Laboratory props, a well and a wind chime are also included. Natural terrain tile thumbnails have moving previews.

Selecting a preset returns to the map and retains it for repeated placement. Each preset suggests an appropriate footprint and collision/interaction type; these remain editable. The editor previews opening animations as cycles, while gameplay opens/closes interactive placed doors and containers on interaction. A supply chest gives one Potion only and remains opened in the adventure save. The animation ID is persisted in the existing JSON map patch; old static placements are unchanged. Move, pick and swap work with newly placed animated objects.

Newly placed door facades are interactive scenery, not automatically connected to a building interior. Decorative sprite variants do not add wild encounter rules; use the natural terrain tiles for those. Native quest objects retain their authored animations and functionality, and are not converted by the animated preset swap tool. The editor uses live motion at detailed zoom and a simplified map overview at low zoom. Reduced-motion preferences are respected by the new presets.

Validation: repository frame references, animation frame selection, simulated library previews, repeated placement, persistence, chest rewards and door toggling passed. Full mobile/browser playtesting is outstanding.


## v2.59 — Permanent map integration (Phase 22)

1. In the editor, keep a backup using **Export JSON**.
2. Open **Production map publishing**, enter a unique release ID (for example, `world-v1`), then select **Validate draft**. Fix errors and review warnings. Also run connectivity checks and playtest the candidate.
3. Select **Export published-world.js**. Review the downloaded file and replace `data/published-world.js` in the repository with it. This is a complete replacement of the published patch, not an incremental merge.
4. To ship without the development UI, set `window.CRITTERS_ENABLE_MAP_EDITOR = false;` in a script loaded before game.js (for example at the top of data/published-world.js), or remove the map-editor.js script tag. Keep the shared world-map-data.js, published-world.js, map-editor-assets.js, and game.js scripts. The production reader applies the published patch and ignores browser-local editor drafts.
5. Update the published-world.js cache query when releasing a new map. Keep the preceding release in Git for rollback and verify both a fresh adventure and an existing save.

The editor remains enabled in this build. A fresh editor uses the published baseline; an existing local draft is retained and never silently merged. The **Load published baseline** action replaces the current draft after confirmation. Publishing is not automatic: the export needs to be committed manually. The checked-in baseline is empty until a creator publishes their actual map. The release fingerprint detects accidental corruption or incompatible normalization; it is not a cryptographic signature. Validation is static and cannot guarantee every story path or save compatibility after map changes. Existing adventure saves and editor drafts use separate keys.


## v2.60 — Authored world restored; map editor paused

The editor is temporarily disabled by `window.CRITTERS_ENABLE_MAP_EDITOR = false` in `data/published-world.js`. The empty published patch restores the authored world and its original map dimensions, without applying browser-local terrain, NPC, object or encounter edits. Editor source, asset library, publishing tools and local drafts are retained. No browser storage is deleted. To resume editing, change the flag to `true` and update the script cache query in `index.html`; the editor will load the existing local draft on that browser when available. Saves in removed construction sectors return to their authored anchor (or the village before the tutorial); normal collision recovery handles invalid positions. No gameplay rollback is performed. Browser deployment still needs verification.


## v2.61 — Compact authored region

The 30 outdoor areas are now arranged in an 8-column, 5-row regional plan instead of the original 14-column, 3-row strip. Local authored building, quest, trainer, and species habitat identifiers are retained. Southern coast/wetlands, western volcanic districts and northern snow/highland/ancient districts are joined by varied trails. The map supports optional two-way return routes from Small Town to Wetlands (2 badges), Western Grounds to Volcanic Settlement (5), Hidden Forest to Ancient Trail (7), and Ridge Trail to Ascension Pass (8). Mountain Cave now opens from the eastern edge of the foothills. The map editor remains disabled; previous drafts are not migrated to the new grid and must be backed up/reviewed before reactivation. Current saves keep area IDs and are clamped/recovered if an old position is no longer valid. Automated headless geometry checks confirmed all 30 outdoor areas' portal centers, town-door approaches and existing route trainers were reachable in the tested initial progression state; live mobile visuals and full story playthrough remain unverified.


## v2.62 — Distinct settlements and wilderness journeys

Seven later Gym settlements now have individually authored building lots, street networks, public plazas and biome features, with room IDs retained. Starting Village, Small Town and Garden Town have separate neighborhood plans that retain their original core doors. Three new areas (Garden Meadow, Saltmarsh Trail, Highland Woodland) extend selected journeys; the required route from Highland Settlement to the Ruins Settlement runs through Highland Woodland and Hidden Forest after seven badges. New areas use established nearby species pools, as do Willow River Trail and Ridge Trail, rather than assigning new species. Eight wilderness sections have most continuous engineered roads removed; encounter belts create mandatory land crossings in 15 areas. Water crossings and the underlying encounter probability remain subject to normal gameplay. The region now measures 592 × 264 tiles and includes 33 outdoor areas. The editor remains disabled and old drafts need manual review before reactivation. Headless tests built all 33 outdoor areas at 0, 2, 5, 7, and 8 badges, checking portal-center connectivity, reciprocal links, room entrances, route trainers and eligible story NPC placement; no failures were found in these scenarios. Live mobile visuals, swimming bypasses and full story playthrough are not verified.
