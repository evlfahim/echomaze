# EchoMaze

A browser maze where every ping sends a sound wave that reflects off walls and reveals hidden corridors — sound is the core navigation mechanic, not decoration.

## Quick start

```bash
npm install
npm run dev      # dev server (Vite)
npm test         # Vitest unit tests
npm run test:e2e # Playwright browser smoke tests (canvas render + touch/swipe)
npm run build    # production build -> dist/
npm run check    # lint + typecheck + tests + build
```

Open the printed local URL (default `http://localhost:5173`).

## How to play

- **Move** with Arrow keys / WASD, the on-screen D-pad, or swipe on the canvas.
- **Ping** with Space, the Ping button, the ◉ pad button, or a tap on the canvas.
- Echoes reveal hidden walls and corridors. Reach the exit before you run out of moves.
- Hidden **decoy walls** (pink) appear from level 2+; they are real walls and block movement.
- Win a level to advance; best scores persist in `localStorage`.

## Seeds

Every maze is generated from a deterministic seed.

- The seed is shown in the HUD and synced to the URL (`?seed=...`).
- Type a seed into the Seed field and press **Apply** to load that maze.
- Press **Copy link** to copy a shareable URL with the seed in it.
- Same seed → same maze, every time.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Move |
| Space | Ping |
| Touch D-pad / swipe | Move |
| Tap on canvas | Ping |
| Mute button | Toggle sound |
| Reset | Restart current level |
| Next Level | Advance to next level (default seed) |

## Project layout

```
src/core/    Pure TypeScript game logic (no DOM/canvas)
  maze.ts      Seeded recursive-backtracker maze generation
  echo.ts      Ray-cast echo solver (reflections, distance, time-to-return)
  state.ts     Game state: player, revealed cells, score, timer, win/lose
  levels.ts    Level configs, decoy walls, solvability check
  scores.ts    Best-score persistence (injectable store)
  seed.ts      Seed parsing/URL helpers
src/ui/       Canvas rendering + WebAudio sound
  render.ts    Maze/player/echo-trail drawing
  audio.ts     Ping/echo/win/bump tones with mute
src/main.ts    UI wiring (HUD, input, canvas loop)
tests/         Vitest unit tests for core modules
tests/e2e/     Playwright browser smoke tests
```

## Plugin wrap

The core is UI-free and importable as a small module:

```ts
import {
  generateLevelMaze, getLevel, createGame, movePlayer, ping, tick,
  castEchoes, loadBest, saveBest, seedFromUrl, seedToUrl,
} from './src/core/index' // or import from individual files
import type { Maze, GameState, EchoResult, LevelConfig, BestScore } from './src/core/index'
```

To wrap it as a component/package: keep `src/core` untouched, render `GameState` with your own canvas/DOM/Web component, and drive it with `movePlayer` / `ping` / `tick`. The UI layer (`src/ui`) is a reference implementation, not a dependency of the core.

## Accessibility & motion

- Reduced-motion support via `prefers-reduced-motion`.
- Keyboard focus styles on all interactive elements; canvas is focusable.
- `aria-live` status region, `aria-pressed` mute toggle, labeled touch pad.
- Responsive layout with safe-area insets and ≥44px touch targets.
