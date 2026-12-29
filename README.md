# The Gilded Christmas

An intimate, enchanted 3D Christmas gift-opening experience set in a moonlit emerald-and-gold winter estate. Unwrap richly detailed presents with varied physical animations, discover handwritten keepsakes and miniature curiosities, explore hidden secrets around the snowy clearing, and save your favourite discoveries to a personal Memory Book.

![The Gilded Christmas — Enchanted 3D Estate](docs/media/scene-overview.png)

---

## Demo & Screenshots

### Unwrapping the Present

![Animated gift unwrapping demo](docs/media/unwrapping-demo.gif)

| Unwrapping in Motion | Poem Scroll Keepsake |
| :---: | :---: |
| ![Golden bow lifting and ribbons peeling](docs/media/unwrapping-action.png) | ![Parchment poem scroll with gold rollers](docs/media/poem-scroll.png) |
| *Ribbons peel away and the sculpted bow pops upward as the parcel opens* | *Secret keepsake poem unfurling on a parchment scroll with golden rollers* |

| Handwritten Letter | Memory Book Archive |
| :---: | :---: |
| ![Handwritten cotton stationery letter with wax seal](docs/media/letter-keepsake.png) | ![Personal Memory Book drawer with category filters](docs/media/memory-book.png) |
| *Folded letter stationery stamped with a crimson wax seal* | *Save and revisit favourite discoveries stored locally in your browser* |

---

## Highlights

- **The Present as the Centerpiece** — Click or tap the gift itself to unwrap it, drag to orbit around it, or gently tilt it with your cursor. Opens on a royal crimson velvet parcel with metallic gold ribbon, sculpted bow, wax seal, and hanging handwritten gift tag.
- **5 Non-Repeating Unwrapping Sequences** — Each opening selects a tactile animation: classic lid lift, spiralling ribbons, popping bow, slow majestic reveal, or a playful shaking wobble. Includes **rare golden editions** (guaranteed on every 5th opening), **nested presents** with a smaller golden box inside, **tiny wonders**, and **restless mischievous boxes** that shiver and knock on their own.
- **8 Gift Wrap Themes & Proportions** — Cycles through `Royal Crimson`, `Imperial Emerald Velvet`, `Glossy Forest Satin`, `Heirloom Antique Gold`, `Vintage Burgundy Tower`, `Petite Emerald Jewel`, `Restless Ruby Parcel`, and `Midnight Pine Foil`, mixing damask/starburst/holly/diamond embossing, matte velvet and glossy satin finishes, three bow styles, brass jingle bells, wax seals, and custom tags.
- **114 Curated Surprises Across 11 Formats** — Presented in tailored heirloom layouts with content-matched entrance animations:
  - Handwritten **letters** that unfold vertically with a crimson wax seal
  - Illustrated **postcards** from imaginary places with custom vector vistas (`harbour`, `train`, `cottage`, `observatory`, `forest`, `bakery`) and postmarks
  - **Poems** unfurling like parchment scrolls with golden rollers
  - Miniature illustrated **storybooks** that open horizontally with drop caps
  - **Wishes**, golden **fortune slips**, engraved **invitations**, **quotes**, **imaginary gifts**, interactive **riddles**, and **mischievous decrees** (including apparently-empty boxes you can peek beneath)
- **A Living Enchanted Christmas World** — Beyond the central gift and sculpted 7-tier decorated Christmas tree lies:
  - A **magical sky** with a crescent moon, twinkling starfield, subtle winter constellations, a faint emerald-and-gold aurora, and occasional shooting stars
  - A **distant snowy village** of warm-lit cottages, a bell-tower spire, rising chimney smoke, and lantern-lit lanes tucked between varied swaying evergreens
  - **Woodland life** including a curious little fox, a distant reindeer along the snowy ridge, and footprints that gently appear and fade beneath falling snow
  - **Foreground props** — antique brass lantern, miniature wooden sleigh with a brass bell, swirling glass snow globe, small wrapped presents, and scattered ornaments
  - An expressive **snowman** who occasionally turns his head, waves, and tips his top hat
- **8 Interactive Hidden Discoveries** — Click props tucked around the scene (no intrusive UI hints) to trigger animations, custom chimes, and secret keepsakes: snowman, wishing star, charmed tree ornament, note beneath the box, antique brass lantern, sleigh bell, snow globe, and distant village spire.
- **Procedural Web Audio Ambience** — Zero external audio files. Generates gentle winter wind, fireplace crackles, distant muted carol bells, hover chimes, knocks, bow pops, sleigh bells, music-box snow-globe notes, and rare golden arpeggios. Audio starts only after user interaction, with a discreet mute toggle in the top-right corner.
- **Personal Memory Book Archive** — Save any opened surprise or hidden discovery to your browser's `localStorage` archive, filter by category, re-read keepsakes in their original presentation style, or remove entries anytime.

---

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8** (dev server & production bundler)
- **Three.js** (`0.188.0`) — procedural PBR geometry, custom GLSL shaders, `InstancedMesh` forest, `RoomEnvironment` IBL, raycasting, and software-WebGL fallback detection
- **Framer Motion** — physical emergence animations for letters, scrolls, postcards, storybooks, and the Memory Book drawer
- **Tailwind CSS v4** & **Lucide Icons**
- **Web Audio API** — real-time procedural sound synthesis

> Runs **100% client-side** with zero external image/audio assets, no backend required, and no API keys needed.

---

## Getting Started

### Prerequisites

- **Node.js** 20 or newer (recommended)
- **npm** 10 or newer

### Installation

```bash
git clone <your-repo-url>
cd <your-repo-folder>
npm install
```

### Development

Starts the Vite dev server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Type Checking & Production Build

```bash
npm run lint     # Run TypeScript type check (tsc --noEmit)
npm run build    # Bundle optimized production build into dist/
npm run preview  # Preview the production build locally
```

---

## Controls & Exploration

| Action | Effect |
| --- | --- |
| **Click / Tap the present** | Unwrap the current gift |
| **Drag horizontally** | Orbit around the present and inspect the ribbons and wrapping |
| **Move cursor** | Subtle parallax tilt and hover response |
| **Click scenic props** *(while idle)* | Trigger animations, custom sounds, and hidden estate notes |
| **Keep button on any card** | Save the keepsake to your Memory Book |
| **Book icon (top-right)** | Open, filter, and re-read saved keepsakes |
| **Speaker icon (top-right)** | Mute or unmute procedural winter ambience and sound effects |
| **Keyboard `Tab` + `Enter`** | Accessible focus trigger to open the present |

---

## Project Structure

```text
├── docs/media/                 # README screenshots & animated unwrapping GIF
├── index.html                  # Document metadata & typography (Cormorant Garamond, Lora)
├── metadata.json               # App title & description
├── package.json                # Dependencies & npm scripts
└── src/
    ├── App.tsx                 # Top-level state, stage transitions, Memory Book & discovery overlays
    ├── main.tsx                # React entry point
    ├── index.css               # Tailwind v4 theme tokens & full-viewport layout rules
    ├── components/
    │   ├── GiftCanvas.tsx      # Three.js renderer, lighting, camera damping, unwrapping choreographer & raycasting
    │   ├── SurpriseCard.tsx    # 11 heirloom card layouts, inline SVG postcard scenes & emergence animations
    │   └── KeepsakeDrawer.tsx  # LocalStorage-backed Memory Book slide-over with category filters
    ├── scene/
    │   ├── giftGeometry.ts     # Separate hollow box, lid, ribbons, 3 bow styles, bells, wax seal, tag & nested parcel
    │   ├── christmasTree.ts    # Sculpted 7-tier snow-dusted hero tree, garland, baubles & charmed ornament
    │   ├── environment.ts      # Gradient sky, moon, twinkling stars, constellations, aurora, shooting stars, forest & snow
    │   ├── winterWorld.ts      # Distant village cottages, chimney smoke, fox, reindeer, footprints, lantern, sleigh & snow globe
    │   ├── easterEggs.ts       # Animated snowman, hidden wishing star & secret note beneath the box
    │   └── textures.ts         # Procedural canvas textures (embossed velvet, satin, tag calligraphy, glow & snow sprites)
    ├── data/
    │   ├── surprises.ts        # 114 regular surprises + 8 hidden estate discoveries & non-repeating shuffle deck
    │   └── themes.ts           # 8 gift wrapping themes, proportions & rarity scheduling
    └── utils/
        ├── sound.ts            # Procedural Web Audio engine (wind, hearth crackles, bells, chimes, knocks)
        └── keepsakes.ts        # localStorage read/write/toggle helpers for saved keepsakes
```

---

## Persistence & Privacy

- Saved keepsakes are stored solely in your browser under the `localStorage` key `gilded_christmas_keepsakes_v1`.
- No accounts, analytics, cookies, or external network requests are used for app state.

---

## Performance Notes

- Built for smooth rendering across desktop and mobile devices (`isMobile` adjusts particle counts and layout framing automatically).
- Automatically detects software WebGL renderers (such as headless environments) and adjusts shadow mapping and frame pacing accordingly.
- Uses `InstancedMesh` for forest pines and baubles, pre-allocated math objects in the animation loop, and full resource disposal on unmount.

---

## License

This project is released under the [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) license (SPDX identifier as specified in the project files).
