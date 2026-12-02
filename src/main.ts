import { generateLevelMaze, getLevel } from './core/levels'
import { seedFromUrl, seedToUrl, defaultSeedForLevel } from './core/seed'
import { createGame, movePlayer, ping, tick } from './core/state'
import { loadBest, saveBest } from './core/scores'
import { castEchoes } from './core/echo'
import { render, type EchoTrail } from './ui/render'
import { SoundManager } from './ui/audio'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <div class="hud">
    <h1>EchoMaze</h1>
    <div class="stats">
      <span id="stat-time">0.0s</span>
      <span id="stat-score">Score 0</span>
      <span id="stat-pings">Pings 0</span>
      <span id="stat-status" aria-live="polite"></span>
      <span id="stat-level"></span>
      <span id="stat-moves"></span>
      <span id="stat-best"></span>
    </div>
    <div class="controls">
      <button id="btn-ping">Ping (Space)</button>
      <button id="btn-reset">Reset</button>
      <button id="btn-next">Next Level</button>
      <button id="btn-mute" aria-pressed="false">Sound: On</button>
    </div>
    <form id="seed-form" class="seed-row">
      <label for="seed-input">Seed</label>
      <input id="seed-input" type="text" autocomplete="off" spellcheck="false" />
      <button type="submit">Apply</button>
      <button type="button" id="btn-share">Copy link</button>
      <span id="seed-display" class="seed-display" aria-live="polite"></span>
    </form>
  </div>
  <canvas id="game" aria-label="EchoMaze canvas"></canvas>
  <div class="touch-pad" role="group" aria-label="Touch controls">
    <button class="tp tp-up" data-dx="0" data-dy="-1" aria-label="Move up">▲</button>
    <button class="tp tp-left" data-dx="-1" data-dy="0" aria-label="Move left">◀</button>
    <button class="tp tp-ping" id="tp-ping" aria-label="Ping">◉</button>
    <button class="tp tp-right" data-dx="1" data-dy="0" aria-label="Move right">▶</button>
    <button class="tp tp-down" data-dx="0" data-dy="1" aria-label="Move down">▼</button>
  </div>
  <p class="hint">Arrow keys / WASD to move · Space to ping · swipe or use the pad on touch · echoes reveal hidden corridors</p>
`

const canvas = document.getElementById('game') as HTMLCanvasElement
canvas.tabIndex = 0
canvas.setAttribute('role','img')
const ctx = canvas.getContext('2d')!
const statTime = document.getElementById('stat-time')!
const statScore = document.getElementById('stat-score')!
const statPings = document.getElementById('stat-pings')!
const statStatus = document.getElementById('stat-status')!
const statLevel = document.getElementById('stat-level')!
const statMoves = document.getElementById('stat-moves')!
const statBest = document.getElementById('stat-best')!
let level = 1
let seed = seedFromUrl(window.location.href) ?? defaultSeedForLevel(level)
let maze = generateLevelMaze(level, seed)
let state = createGame(maze, { level, maxMoves: getLevel(level).maxMoves })
const seedInput = document.getElementById('seed-input') as HTMLInputElement
const seedDisplay = document.getElementById('seed-display')!
seedInput.value = seed
seedDisplay.textContent = `seed: ${seed}`
function syncUrl() {
  const url = seedToUrl(window.location.href, seed)
  window.history.replaceState(null, '', url)
  seedDisplay.textContent = `seed: ${seed}`
}
syncUrl()
const trails: EchoTrail[] = []
const sound = new SoundManager()

function reset() {
  cachedResizeKey = ''
  maze = generateLevelMaze(level, seed)
  state = createGame(maze, { level, maxMoves: getLevel(level).maxMoves })
  trails.length = 0
  invalidateBestCache()
}

function nextLevel() {
  cachedResizeKey = ''
  level++
  seed = defaultSeedForLevel(level)
  const input = document.getElementById('seed-input') as HTMLInputElement
  input.value = seed
  maze = generateLevelMaze(level, seed)
  state = createGame(maze, { level, maxMoves: getLevel(level).maxMoves })
  trails.length = 0
  invalidateBestCache()
}

function doPing() {
  const before = state.pings
  const result = ping(state, 16)
  if (result.pings > before) {
    sound.ping()
    const echoes = castEchoes(state.maze, state.player.x, state.player.y, 16, 0, 1)
    const segments = echoes.flatMap((e) => e.segments)
    trails.push({ segments, bornAt: performance.now() })
    // schedule echo tones based on first-hit distance
    for (const e of echoes) {
      if (e.hit) {
        const dist = Math.hypot(e.hit.hitX - state.player.x - 0.5, e.hit.hitY - state.player.y - 0.5)
        const delay = Math.min(0.5, dist * 0.03)
        setTimeout(() => sound.echo(0, dist), delay * 1000)
      }
    }
  }
}

let cachedCellSize = 0
let cachedResizeKey = ''
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const maxW = Math.min(window.innerWidth - 24, 900)
  const cellSize = Math.max(12, Math.floor(maxW / maze.cols))
  const key = `${maze.cols}x${maze.rows}|${cellSize}|${dpr}`
  if (key === cachedResizeKey) return
  cachedResizeKey = key
  cachedCellSize = cellSize
  canvas.width = maze.cols * cellSize * dpr
  canvas.height = maze.rows * cellSize * dpr
  canvas.style.width = `${maze.cols * cellSize}px`
  canvas.style.height = `${maze.rows * cellSize}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

let last = performance.now()
function loop(now: number) {
  const dt = now - last
  last = now
  tick(state, dt)
  // prune old trails
  while (trails.length && now - trails[0].bornAt > 1000) trails.shift()
  resize()
  render(ctx, state, {
    cellSize: cachedCellSize,
    dpr: 1,
    trails,
    now,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
  statTime.textContent = `${(state.elapsedMs / 1000).toFixed(1)}s`
  statScore.textContent = `Score ${state.score}`
  statPings.textContent = `Pings ${state.pings}`
  statStatus.textContent = state.status === 'won' ? 'You win!' : state.status === 'lost' ? 'Out of moves' : ''
  statLevel.textContent = `Level ${state.level}`
  statMoves.textContent = state.maxMoves !== null ? `Moves ${state.moves}/${state.maxMoves}` : `Moves ${state.moves}`
  const best = getCachedBest()
  statBest.textContent = best ? `Best ${best.score} · ${(best.timeMs / 1000).toFixed(1)}s` : 'Best —'
  requestAnimationFrame(loop)
}

let bestCache: { level: number; value: ReturnType<typeof loadBest> } | null = null
function getCachedBest() {
  if (!bestCache || bestCache.level !== state.level) bestCache = { level: state.level, value: loadBest(state.level) }
  return bestCache.value
}
function invalidateBestCache() { bestCache = null }

function recordWin() {
  if (state.status !== 'won') return
  saveBest(state.level, { score: state.score, timeMs: state.wonAtMs ?? state.elapsedMs, pings: state.pings })
  invalidateBestCache()
}

function tryMove(dx: number, dy: number) {
  const wasPlaying = state.status === 'playing'
  const res = movePlayer(state, dx, dy)
  if (!res.moved && res.reason === 'blocked' && state.status === 'playing') sound.bump()
  if (wasPlaying && state.status === 'won') { sound.win(); recordWin() }
  return res
}

window.addEventListener('keydown', (e) => {
  const k = e.key
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { tryMove(0, -1); e.preventDefault() }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { tryMove(0, 1); e.preventDefault() }
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { tryMove(-1, 0); e.preventDefault() }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { tryMove(1, 0); e.preventDefault() }
  else if (k === ' ') { doPing(); e.preventDefault() }
  // win sound/record handled inside tryMove
})

document.getElementById('btn-ping')!.addEventListener('click', doPing)

// Touch D-pad
document.querySelectorAll<HTMLButtonElement>('.tp[data-dx]').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    tryMove(Number(btn.dataset.dx), Number(btn.dataset.dy))
  })
})
document.getElementById('tp-ping')!.addEventListener('pointerdown', (e) => {
  e.preventDefault()
  doPing()
})

// Canvas swipe to move
let touchStart: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => { touchStart = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', (e) => {
  if (!touchStart) return
  const dx = e.clientX - touchStart.x
  const dy = e.clientY - touchStart.y
  touchStart = null
  if (Math.hypot(dx, dy) < 18) { doPing(); return }
  if (Math.abs(dx) > Math.abs(dy)) tryMove(dx > 0 ? 1 : -1, 0)
  else tryMove(0, dy > 0 ? 1 : -1)
})
const btnMute = document.getElementById('btn-mute')!
btnMute.addEventListener('click', () => {
  sound.setMuted(!sound.muted)
  btnMute.textContent = sound.muted ? 'Sound: Off' : 'Sound: On'
  btnMute.setAttribute('aria-pressed', String(sound.muted))
})
document.getElementById('btn-reset')!.addEventListener('click', () => { reset(); last = performance.now() })
document.getElementById('seed-form')!.addEventListener('submit', (e) => {
  e.preventDefault()
  const v = seedInput.value.trim()
  if (!v) return
  seed = v
  cachedResizeKey = ''
  maze = generateLevelMaze(level, seed)
  state = createGame(maze, { level, maxMoves: getLevel(level).maxMoves })
  trails.length = 0
  invalidateBestCache()
  syncUrl()
  last = performance.now()
})
document.getElementById('btn-share')!.addEventListener('click', async () => {
  const url = seedToUrl(window.location.href, seed)
  try { await navigator.clipboard.writeText(url); seedDisplay.textContent = `copied! seed: ${seed}` }
  catch { seedDisplay.textContent = url }
})
document.getElementById('btn-next')!.addEventListener('click', () => { nextLevel(); last = performance.now() })
window.addEventListener('resize', resize)

resize()
requestAnimationFrame(loop)
