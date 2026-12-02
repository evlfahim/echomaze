# Changelog

## 0.1.0

Initial release.

- Procedural seeded maze generation (recursive backtracker) with solvable paths
- Ray-cast echolocation: ping, reflections, distance / time-to-return
- Hidden walls and paths revealed only by returning echoes
- Keyboard, touch D-pad, swipe, and tap controls with a visible echo trail
- Levels with increasing size, fog, and decoy walls
- Score, timer, best-time persistence, and deterministic seeds
- WebAudio ping/echo tones with mute and accessibility controls
- Pure TypeScript core separated from canvas/DOM UI
- Responsive canvas layout with reduced-motion support
- Vitest unit tests and Playwright browser smoke tests
