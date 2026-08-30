# COMMANDER — Personal Execution OS

> **The anti-distraction, proof-driven personal execution operating system.**  
> Built for builders who want to stop over-planning, resist perfectionism, and ship high-leverage work daily.

![COMMANDER OS](public/favicon.svg)

---

## ⚡ Overview & Philosophy

**COMMANDER** is not another bloated todo list or gamified streak tracker. It is a strict **Personal Execution Operating System** engineered from the ground up to eliminate:
1. **Endless Task Lists & Decision Fatigue** — Replaced with the **What Now?** single-move calculation engine.
2. **Prioritization Dilution** — Enforces a non-negotiable **3-Mission Daily Limit**.
3. **Perfectionism & Polishing Delays** — Guarded by the **Polishing Defense Filter** requiring technical verification before delaying release.
4. **Passive AI Dependency** — Replaced by the **Think First Deliberate Thinking Gate** with 24-hour locked commitment logs.
5. **Inspiration Procrastination** — Constrained by a strict **5-Reference Inspiration Budget** requiring active work unlocks.
6. **Passive Tutorial Consumption** — Guarded by the **4-Phase Learning Protocol** (Watch $\to$ Recall $\to$ Build Proof $\to$ Pass).

---

## 🚀 Key Features

### 1. **"What Should I Do Right Now?" (What Now Engine)**
- Computes your single highest-leverage next physical action in real time based on active sessions, urgent deadlines, prioritized project tasks, and daily missions.
- Single dominant action card with immediate **Start Work Mode** CTA.
- Controlled escape hatches (*Pick Different Action*, *Quick 5-Min Task*, *Emergency Distraction*).

### 2. **Today's Missions & Daily Minimums**
- Hard limit of **3 primary missions** per day.
- Daily minimum checkboxes: Work, Learning, Body, Mindfulness, Personal.
- Truthful execution tracking without vanity scores.

### 3. **Work Mode & Distraction Tracking**
- Millisecond-accurate timestamp-based timer surviving system sleep, tab closures, and refreshes.
- Instant distraction logger categorizing internal vs. external interruptions with truthful time-loss metrics.
- Fullscreen distraction-free mode.

### 4. **Idea Parking Lot & Triage**
- One-hotkey quick capture (`P`) to instantly park ideas and prevent mid-task context switching.
- Review triage mode: **KEEP**, **KILL**, **LATER**, or **CONVERT TO PROJECT**.

### 5. **Think First Protocol (Independent Reasoning Gate)**
- Four-question structured mental sandbox before consulting AI:
  1. *What is the specific problem or decision?*
  2. *What is my current hypothesis or default choice?*
  3. *Why? What are the key trade-offs and alternatives?*
  4. *What are the specific uncertainties I need AI for?*
- Generates high-context, primed AI prompts.
- **24-hour decision lock** with change-log defense to prevent second-guessing.

### 6. **Inspiration Budget & Research Limiter**
- Hard limit of **5 reference items** per active building session.
- Mandatory field: *"What am I taking from this reference?"*
- Unlocking additional references requires logging 30 minutes of active building.

### 7. **Shipping Gateway & Polishing Defense**
- Interactive launch checklist verifying core outcomes.
- Anti-perfectionism filter that intercepts vague excuses (*"doesn't look clean yet"*, *"tweaking styles"*) and requires concrete functional failure criteria.
- Integrated Content Pipeline (Draft $\to$ Assets Ready $\to$ Editing $\to$ Ready $\to$ Scheduled $\to$ Published).
- Immutable, permanent **Ship Log** celebrating real completed releases.

### 8. **Learning OS (Proof-Driven Learning)**
- Strict 4-phase protocol:
  - Phase 1: **Watch / Read**
  - Phase 2: **Active Recall & Core Principles**
  - Phase 3: **Build Practical Proof / Working Code**
  - Phase 4: **Completion & Retention Gate**

### 9. **100% Offline-First Architecture & Data Sovereignity**
- **14 IndexedDB tables** managed via Dexie.js.
- Synthesized Web Audio sound effects generated offline with zero external audio assets.
- Complete JSON export and import with structural validation and schema verification.
- Cross-tab reactive synchronization via BroadcastChannel.
- Progressive Web App (PWA) with service worker offline caching.

---

## ⌨️ Global Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `W` | Open **What Should I Do Right Now?** |
| `T` | Open **Today's Missions** |
| `Space` | Start / Pause / Resume Active Work Timer |
| `P` | Quick Park Distraction / Idea |
| `Cmd / Ctrl + K` | Global Search & Command Palette |
| `Cmd / Ctrl + S` | Navigate to **Ship System** |
| `?` | Toggle Keyboard Shortcuts Modal |
| `Esc` | Close Open Modals / Dialogs |

---

## 🛠️ Technology Stack

- **Framework**: React 18 + Vite + TypeScript (Strict mode)
- **Styling**: Tailwind CSS with custom Design Tokens (Dark, OLED, Slate themes)
- **Database**: Dexie.js (IndexedDB wrapper with 14 typed tables)
- **State Management**: `dexie-react-hooks` (`useLiveQuery`) + Custom Hooks
- **Sound Effects**: Synthesized Web Audio API (tactile clicks, start/stop hums, fanfare)
- **PWA & Offline**: `vite-plugin-pwa` with Workbox caching
- **Testing**: Vitest + `@testing-library/react` + `fake-indexeddb`

---

## 💻 Getting Started Locally

### Prerequisites
- Node.js 18+
- npm or pnpm or yarn

### Installation
```bash
# Clone the repository
git clone https://github.com/Shezan-op/Command-app.git
cd Command-app

# Install dependencies
npm install

# Start development server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🧪 Testing & Verification

Run the full Vitest automated test suite:
```bash
# Run all unit, integration, and edge-case tests
npm test
```

### Test Coverage Highlights:
- `polishingDefense.test.ts` — Validates regex filtering of perfectionist excuses.
- `dbOperations.test.ts` — Tests IndexedDB CRUD operations across all tables.
- `smartNextAction.test.ts` — Tests priority calculation and dead project exclusions.
- `exportImport.test.ts` — Tests backup JSON generation, validation, and conflict handling.
- `edgeCases.test.ts` — 11 automated test scenarios covering the 50 core failure modes from specification.
- `screens.test.tsx` — Full UI navigation and onboarding integration tests.

---

## 📦 Building for Production

```bash
# Type check and build production distribution
npm run build

# Preview production build locally
npm run preview
```

---

## 📄 License

MIT License. Designed and built for focused builders.
