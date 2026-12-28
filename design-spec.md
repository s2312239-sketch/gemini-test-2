# Swell & Counterweight — Design Specification

## 1. Art Direction & Story
It is 7:15 AM on a brisk, sunlit autumn morning along a sheltered Atlantic stone breakwater, where a low amber sun cuts across coastal mist and warms weathered limestone blocks streaked with dried sea-salt tides. Faded maritime slate paint peels gently along timber mooring pilings and iron winch housings, while a linen harbor pennant flutters steadily against a pale seafoam horizon. Every prop feels like a handcrafted storybook miniature diorama—matte oiled cedar, chalky cut stone, braided hemp rope, oxidized brass gauges, and warm terracotta—completely free of dark-mode chrome or neon glows.

---

## 2. 90/10 Color Palette

### 90% Dominant Families
- **Sun-Bleached Limestone & Warm Timber (Primary Light Family ~50%):**
  - Parchment / Cut Limestone: `#EFE6D5`
  - Weathered Coping Stone: `#DDD1BC`
  - Salt-Washed Driftwood: `#C8B08E`
  - Oiled Cedar Decking & Crates: `#B99164`
  - Warm Morning Haze / Sky Zenith: `#DCE6E4`
- **Deep Maritime Teal-Slate (Primary Anchor Family ~40%):**
  - Harbor Slate / UI Panels & Crane Steel: `#1E4D58`
  - Deep Basin Trough Water: `#163B44`
  - Sunlit Swell Crest Teal: `#2F6975`
  - Wet Pier Slate / Ironwork: `#2C3E45`
  - Muted Coastal Timber Shadow: `#4B5D63`

### 10% Single High-Contrast CTA Accent
- **Signal Vermilion (`#D94E34`, pressed `#B83B24`):**
  - Strictly reserved for: primary clickable action buttons (`LAUNCH TIDE`, `GRAB / RELEASE`, `NEXT TIDE`), active crane hoist hook indicator, Plimsoll waterline danger stripes, and inclinometer >28° capsize redline.
  - Supporting naturalistic accents stay earthy and subordinate: Foreman oilskin slicker (`#C99A3B`), unglazed terracotta (`#9E6248`), oxidized brass trim (`#B69354`).

---

## 3. Custom UI Language
- **Non-Rectangular Silhouettes:**
  - **Beveled Brass-Tag Controls:** Octagonal chamfered panels (`clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)`) with inset parchment hairlines and corner brass rivet pips.
  - **Notched Maritime Pennant CTA:** Primary hoist action and tide-start button feature a swallowtail notch on the right edge (`clip-path`) echoing harbor signal flags.
- **Typography Pairing:**
  - Display / Headers: `Fraunces` (characterful coastal serif with soft optical curves).
  - Live Telemetry / Weights / Tilt: `IBM Plex Mono` with `font-variant-numeric: tabular-nums` so angles and kilograms never jitter horizontally.
- **Bespoke Inline SVG Icons:**
  - *Winch Hook* (sheave wheel + forged J-hook + latch)
  - *Anchor* (stock, curved arms, flukes for stability hold indicator)
  - *Compass Reset* (4-point nautical rose for camera orbit reset)
  - *Manifest Tally* (slatted crate outline with ledger check)
  - *Harbor Bell* (audio mute/unmute toggle)

---

## 4. Silhouettes & Material Breakdown

| Asset | Major Sub-Parts & Proportions | Materials & Surface Textures |
|---|---|---|
| **Harbor Derrick Crane** | Octagonal stone plinth (`r=1.6m, h=1.0m`), riveted cast-iron slewing turntable, timber-framed operator cab (`2.1×2.2×2.0m`) with 3 angled glazed windows + pitched roof + brass chimney, rear concrete counterweight block (`2.3×1.4×1.6m`) with cast lift rings, 13.5m open 4-chord steel lattice jib with diagonal X-bracing, 4-wheel traveling trolley, grooved spinning winch drum, dynamic hoist cable, forged hook block with articulated twin grapple jaws. | Procedural speckled limestone, brushed slate iron (`#1E4D58` / `#2C3E45`), weathered concrete, warm reflective cab glass, matte forged iron, signal vermilion hook latch (`#D94E34`). |
| **Wooden Cargo Barge** | Chamfered-bow harbor lighter (`3.6m beam × 7.4m length × 1.32m hull depth`), recessed planked cedar cargo deck (`3.1×6.4m`), raised timber gunwale coamings (`0.34m`), 4 corner timber mooring bitts, dark rubber tire fenders along both rub-rails, stern rudder post, painted Plimsoll waterline band + draft markers on port and starboard flanks. | Canvas-textured cedar deck planks with caulk seams, dark pine hull strakes, salt-line patina near keel, `#EFE6D5` and `#D94E34` Plimsoll draft stripes. |
| **Harbor Foreman** | Height `1.72m` standing at breakwater corner (`1.5, 2.6, 5.2`): heavy slate sea boots, cuffed trousers, flared yellow-ochre oilskin slicker with storm collar and brass buttons, articulated upper/lower arms holding twin maritime signal paddles, bearded head with peaked harbor cap. Reacts dynamically to hoisting, high list (>20°), 3s stability countdown, and capsize/splash events. | Matte canvas oilskin (`#C99A3B`), dark rubber boots, painted wooden paddles, warm ceramic skin tone. |
| **Breakwater & Lighthouse** | Multi-course cut-limestone breakwater quay (`y=2.6m`) with beveled stone coping, staging bay chalk markings, timber pier pilings wrapped in hemp rope bollards; outer headland tapered masonry lighthouse (`h=11.5m`) with salt-stained lower stone courses, iron gallery railing, faceted lantern room, oxidized copper cupola, rotating warm Fresnel beam, and vertex-animated cloth pennant flag. | Procedural ashlar limestone blocks with salt staining, weathered oak pilings, braided rope rings, painted lighthouse bands, translucent additive beam cones. |

---

## 5. Physics Sheet

| System / Property | Numerical Constant / Formula | Gameplay Purpose |
|---|---|---|
| Gravity | $g = 9.81\text{ m/s}^2$ | Real-world drop acceleration & pendulum period |
| Fixed Timestep | $\Delta t = 1/60\text{ s}$, 2 substeps ($120\text{ Hz}$) | Crisp contact stability with zero NaN explosions |
| Barge Dry Mass & Hull | $M = 3,200\text{ kg}$, $3.6\text{ m} \times 7.4\text{ m} \times 1.32\text{ m}$ | Nimble coastal lighter that responds tangibly to every crate |
| Archimedes Buoyancy | $\rho_w = 1,025\text{ kg/m}^3$, 12 hull sample cells ($3 \times 4$ grid, $A_{\text{cell}}=1.52\text{ m}^2$, chine beam $\pm 1.05\text{ m}$) | Off-center 1.15t drum lists barge $\sim 7^\circ$–$13^\circ$ and sinks low side |
| Water Drag & Damping | Linear $c_v = 2.6\text{ s}^{-1}$, angular $c_\omega = 2.9\text{ s}^{-1}$, mooring spring $k_{\text{moor}} = 4,800\text{ N/m}$ | Natural ocean bobbing without drifting away from crane reach |
| Capsize & Plimsoll Limits | Capsize at $|\text{roll}| > 38^\circ$ or $|\text{pitch}| > 38^\circ$; Plimsoll redline at max gunwale draft $> 0.94\text{ m}$; Win hold $= 3.0\text{ s}$ | Clear visual and quantitative risk-reward threshold |
| Cable Pendulum | $L \in [1.8, 12.2]\text{ m}$, $\ddot{\theta} = -\frac{g}{L}\sin\theta - \frac{a_{\text{pivot}}}{L} - \zeta\dot{\theta}$, $\zeta = 0.34\text{ s}^{-1}$ (loaded), $0.18\text{ s}^{-1}$ (free) | Slewing/trolley inertia visibly swings load; release imparts real momentum |
| Ocean Swells | Level 1: $A_1=0.14\text{ m}, T_1=5.4\text{ s}$; Level 2: $A_1=0.27\text{ m}, A_2=0.12\text{ m}$ + crosswind; Level 3: $A_1=0.35\text{ m}, A_2=0.16\text{ m}$ | Escalating timing challenge across 3 tides |
| Cedar Crate | `[1.4, 1.0, 1.0]m`, $420\text{ kg/m}^3$ (`588 kg`), $\mu=0.62$, $e=0.12$, fragile `false` | Reliable base layer that grips wooden planking |
| Iron Drum | `[0.82, 1.08, 0.82]m`, $2,050\text{ kg/m}^3$ (`1,168 kg`), $\mu=0.30$, $e=0.18$, fragile `false` | Heavy counterweight; slides early past $\sim 16.7^\circ$ tilt |
| Terracotta Amphora | `[0.86, 1.15, 0.86]m`, $820\text{ kg/m}^3$ (`548 kg`), $\mu=0.50$, $e=0.08$, fragile `true` (breaks $>3.6\text{ m/s}$) | Demands gentle touch-down on rising wave crests |
| Strapped Timber Beam | `[2.7, 0.56, 0.72]m`, $560\text{ kg/m}^3$ (`610 kg`), $\mu=0.58$, $e=0.10$, fragile `false` | Wide load that bridges deck stacks and affects pitch |

---

## 6. File Plan & Pre-Coding Draft Critique

| File | Scope | Target Lines |
|---|---|---:|
| `index.html` | Semantic shell, fonts, Three.js ES importmap, HUD mounts | ~95 |
| `src/theme.css` | 90/10 palette, typography, notched/beveled buttons, HUD layout | ~245 |
| `src/physics.js` | Data manifests, wave field, 12-pt buoyancy, pendulum, deck/stack contacts | ~370 |
| `src/assets/crane.js` | Procedural lattice crane, cab, counterweight, trolley, winch, hook & plumb guide | ~210 |
| `src/assets/props.js` | Procedural canvas textures, 4 cargo models, barge hull/Plimsoll, animated foreman | ~290 |
| `src/assets/harbor.js` | Breakwater quay, pilings/bollards, lighthouse + rotating beam, pennant, animated sea | ~210 |
| `src/scene.js` | Renderer, 3-point sunlit lighting, fog, orbit + preset camera, splash/shard particles | ~175 |
| `src/ui.js` | Custom SVG icons, manifest/inclinometer HUD, overlays, procedural Web Audio cues | ~210 |
| `src/main.js` | State machine, input routing, fixed-timestep game loop, level/restart lifecycle | ~170 |
| **Total Code** | **9 Modular ES Files** | **~1,975** |

### Two Draft Flaws Identified & Fixed Before Coding
1. **3D Perspective Depth Blindness Over a Moving Deck:** Operating a suspended hook in a 3D perspective camera makes it notoriously hard to judge whether a crate is centered over the barge or hanging 1.5m behind it. **Pre-Coding Fix:** Attach a grounded vertical plumb-line laser-free *chalk/rope drop reticle* directly onto the surface below the hook (barge deck or stone quay) that shrinks cleanly as the load nears touchdown, paired with instant 1-key camera snaps (`1` Overview, `2` Crane Operator, `3` Deck Plimsoll Profile).
2. **Naive World-Space Box Sliding & Micro-Bounce on Rolling Decks:** Resolving crate collisions purely in world space against a rotating barge plane produces jittery bounce and artificial drift even in calm swells. **Pre-Coding Fix:** Transform resting/contacting cargo into the barge's local deck frame, apply real Coulomb static-vs-kinetic friction against tangential gravity $g\sin\phi$ plus deck acceleration, and resolve stacked crate support cleanly in barge-local coordinates—so cedar crates grip firmly while iron drums credibly break loose and slide toward the low rail on heavy tilt.
