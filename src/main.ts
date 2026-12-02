import { generateMaze } from './core/maze'
import { createGame, movePlayer, ping, tick } from './core/state'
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
      <span id="stat-status"></span>
    </div>
    <div class="controls">
      <button id="btn-ping">Ping (Space)</button>
      <button id="btn-reset">Reset</button>
      <button id="btn-mute" aria-pressed="false">Sound: On</button>
    </div>
  </div>
  <canvas id="game" aria-label="EchoMaze canvas"></canvas>
  <p class="hint">Arrow keys / WASD to move · Space to ping · echoes reveal hidden corridors</p>
`

const canvas = document.getElementById('game') as HTMLCanvasElement
const ctx = canvas.getContext('2d')!
const statTime = document.getElementById('stat-time')!
const statScore = document.getElementById('stat-score')!
const statPings = document.getElementById('stat-pings')!
const statStatus = document.getElementById('stat-status')!

const COLS = 21
const ROWS = 15
const SEED = 'echomaze'

let maze = generateMaze(COLS, ROWS, SEED)
let state = createGame(maze)
const trails: EchoTrail[] = []
const sound = new SoundManager()

function reset() {
  maze = generateMaze(COLS, ROWS, SEED)
  state = createGame(maze)
  trails.length = 0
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

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const maxW = Math.min(window.innerWidth - 24, 900)
  const cellSize = Math.max(12, Math.floor(maxW / maze.cols))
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
    cellSize: canvas.width / (Math.min(2, window.devicePixelRatio || 1) * maze.cols),
    dpr: 1,
    trails,
    now,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
  statTime.textContent = `${(state.elapsedMs / 1000).toFixed(1)}s`
  statScore.textContent = `Score ${state.score}`
  statPings.textContent = `Pings ${state.pings}`
  statStatus.textContent = state.status === 'won' ? 'You win!' : state.status === 'lost' ? 'Lost' : ''
  requestAnimationFrame(loop)
}

window.addEventListener('keydown', (e) => {
  const k = e.key
  const wasWon = state.status === 'won'
  const before = { x: state.player.x, y: state.player.y }
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { movePlayer(state, 0, -1); e.preventDefault() }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { movePlayer(state, 0, 1); e.preventDefault() }
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { movePlayer(state, -1, 0); e.preventDefault() }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { movePlayer(state, 1, 0); e.preventDefault() }
  if (state.player.x === before.x && state.player.y === before.y && state.status === 'playing' && (k.startsWith('Arrow') || /^[wasdWASD]$/.test(k))) sound.bump()
  else if (k === ' ') { doPing(); e.preventDefault() }
  if (!wasWon && state.status === 'won') sound.win()
})

document.getElementById('btn-ping')!.addEventListener('click', doPing)
const btnMute = document.getElementById('btn-mute')!
btnMute.addEventListener('click', () => {
  sound.setMuted(!sound.muted)
  btnMute.textContent = sound.muted ? 'Sound: Off' : 'Sound: On'
  btnMute.setAttribute('aria-pressed', String(sound.muted))
})
document.getElementById('btn-reset')!.addEventListener('click', () => { reset(); last = performance.now() })
window.addEventListener('resize', resize)

resize()
requestAnimationFrame(loop)
