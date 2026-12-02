# EchoMaze

> A browser maze where every ping sends a sound wave that reflects off walls and reveals hidden corridors, turning sound into the core navigation mechanic.

Task: EchoMaze: browser maze where echoes reveal hidden paths; better than generic mazes by making sound the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic mazes: sound is the mechanic, not decoration
- odedw/sound-of-maze-generation: audiblization becomes gameplay, not just a video
- mBot-maze-solver: runs in any browser without hardware
- 0xHericles/SoundMaze: echoes reveal geometry instead of only training a model
- Jenichholoki/Maze and NeetuNaikya/echo-maze: deeper echo simulation, levels, scoring, and tests

## Features
- Procedural seeded maze generation with solvable paths
- Ray-cast echolocation: ping, reflections, distance/time-to-return
- Hidden walls and paths revealed only by returning echoes
- Movement with keyboard/touch and visible echo trail
- Levels with increasing size, fog, and decoy walls
- Score, timer, best-time persistence, and deterministic seeds
- WebAudio ping/echo tones with mute and accessibility controls
- Pure TypeScript core separated from canvas/DOM UI
- Vitest unit tests for maze, echo, and game state
- Responsive canvas layout with reduced-motion support

## Stack
Plain web app: TypeScript + Vite + Canvas + WebAudio, Vitest for tests, no paid services

## Becoming a plugin
Keep src/core pure and UI-free; export maze/echo/game-state as a small TS module, then wrap it as a Vite/Web component or npm package that renders the same core with any UI.

## Steps
- [x] 1. Set up Vite + TypeScript + Vitest and add npm test; run npm test
- [x] 2. Implement seeded recursive-backtracker maze generator in src/core; add maze tests
- [x] 3. Implement ray-cast echo solver in src/core; add reflection/distance tests
- [x] 4. Implement game state (player, revealed cells, score, timer) in src/core; add state tests
- [x] 5. Render maze, player, and echo trail on canvas in src/ui; verify npm run dev
- [x] 6. Add WebAudio ping and echo tones with mute toggle; verify in browser
- [x] 7. Add keyboard and touch movement plus ping action; verify path reveal
- [x] 8. Add levels, decoy walls, and win/lose conditions; add level tests
- [x] 9. Add score, timer, and localStorage best scores; verify refresh persistence
- [x] 10. Add deterministic seed input and shareable seed display; verify same seed same maze
- [x] 11. Add responsive layout, reduced-motion, and keyboard focus styles; verify at mobile width
- [x] 12. Add lint/typecheck and production build; run npm run build
- [x] 13. Write README with run, test, seed, controls, and plugin-wrap instructions
- [ ] 14. Cache canvas resize and best-score reads so they only run on state/viewport change, not every frame
- [ ] 15. Add a Playwright/browser smoke test covering canvas render and touch/swipe input
- [ ] 16. Re-export Maze and related core types from src/core/index.ts to match the README plugin-wrap docs
- [ ] 17. Schedule echo tones on the AudioContext clock instead of per-echo setTimeout
