# Cat vs Evil

<p align="center">
  <img src="public/assets/scout/cat-vs-evil-game.png" alt="Cat vs Evil" width="420" />
</p>

<p align="center">
  <img src="public/logo/cc-2026-12-06%20(2).gif" alt="Cat vs Evil Preview" width="460" />
</p>

A stylized 2D tower defense game built with **React**, **TypeScript**, **Tailwind CSS**, **HTML5 Canvas**, and **Firebase Firestore**. Deploy Cat Defenders, trigger active abilities, defend against multi-trait Evil waves, and customize maps, units, rigs, and wave timelines in the built-in **Admin Studio**.

---

## Preview Gallery

### Difficulty Modes
| Easy | Casual | Hell | Fallen | Anomaly |
| :---: | :---: | :---: | :---: | :---: |
| <img src="public/assets/modes/easy.png" width="76" alt="Easy" /> | <img src="public/assets/modes/casual.png" width="76" alt="Casual" /> | <img src="public/assets/modes/hell.png" width="76" alt="Hell" /> | <img src="public/assets/modes/fallen.png" width="76" alt="Fallen" /> | <img src="public/assets/modes/anomaly.png" width="76" alt="Anomaly" /> |

### Wave Types
| Normal | Special | Miniboss | Boss | Hidden (Secret) |
| :---: | :---: | :---: | :---: | :---: |
| <img src="public/assets/waves/wave-normal.png" width="56" alt="Normal Wave" /> | <img src="public/assets/waves/wave-special.png" width="56" alt="Special Wave" /> | <img src="public/assets/waves/wave-miniboss.png" width="56" alt="Miniboss Wave" /> | <img src="public/assets/waves/wave-boss.png" width="56" alt="Boss Wave" /> | <img src="public/assets/waves/wave-hidden.png" width="56" alt="Hidden Wave" /> |

### Currencies & Cat Skills
| Paw Coins | Fish Gems | Scout Quickdraw | Sniper Headshot |
| :---: | :---: | :---: | :---: |
| <img src="public/assets/currency/paw-coin.png" width="48" alt="Paw Coin" /> | <img src="public/assets/currency/fish-gem.png" width="48" alt="Fish Gem" /> | <img src="public/assets/skills/skill-scout.png" width="48" alt="Quickdraw" /> | <img src="public/assets/skills/skill-sniper.png" width="48" alt="Headshot" /> |

---

## Features

- **Tactical Cat Defenders**: Deploy Scouts, Snipers, and Bombacats with per-unit placement limits, upgrade phases, target priorities (`First`, `Last`, `Strong`, `Weak`, `Close`, `Farthest`, `Random`), and total damage dealt tracking.
- **Stacked Skill Bar (`F`, `Q`, `R`, `T`, `G`)**: Active skills stack into right-side square boxes with charge counts and cooldowns. Tap to cast immediately or **hold the hotkey + Arrow keys** to aim at a specific cat.
- **Dynamic Speed & Audio Sync**: Cycle **1X / 2X / 3X** speed with synced BGM tempo, drifting clouds, and swaying trees/bushes, plus independent **SFX** and **BGM** mute toggles.
- **Articulated Enemies & Bosses**: Multi-part rigged enemies (`Skull Brute`, `Skull Summoner`, `Rusher`, `Stealth`, `Mini Wasp`), `Split` / `Boxed` death spawns, `Necromancer` summoners, modifiers (`Bloated`, `Armored`, `Blessed`, `Hidden`, `Rush`, `Tiny`), 3-phase Boss death animations, and a 5-second Victory showcase.
- **Admin Studio (`/admin`)**: Full in-app editor for Maps (curved paths, bridges, brush sizes), Cats (stats & placement limits), Evils (stats, Boss Tier, Split/Boxed contents, Necromancer summons, Rig & Layer Animation Studio), and Gamemodes (video-style drag-and-drop Wave Timeline & simulation).

---

## Controls

| Key / Input | Action |
| :--- | :--- |
| `1` – `5` | Select / toggle cat deployment slot |
| `E` | Upgrade selected cat |
| `X` | Sell selected cat |
| `F`, `Q`, `R`, `T`, `G` | Tap to cast skill · Hold + Arrow keys to pick target cat |
| `WASD` / Arrow Keys / Drag | Pan camera (Mouse wheel to zoom) |
| `Tab` | Pause / Resume |
| `Esc` | Deselect / Cancel placement |
| `Alt + P` | Toggle Developer Mode panel |

---

## Setup & Installation

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**

### 1. Clone the repository
```bash
git clone https://github.com/rexshimura/cat-vs-evil.git
cd cat-vs-evil
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your own Firebase project credentials (`.env` is gitignored and never committed):
```bash
cp .env.example .env
```

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

### 4. Run locally
```bash
npm run dev
```

### 5. Run tests & build
```bash
npm test
npm run build
```
