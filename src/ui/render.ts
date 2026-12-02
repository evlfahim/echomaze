import type { GameState } from '../core/state'
import { key } from '../core/state'

export interface EchoTrail {
  segments: { startX: number; startY: number; endX: number; endY: number }[]
  bornAt: number
}

export interface RenderOptions {
  cellSize: number
  dpr: number
  trails: EchoTrail[]
  now: number
  reducedMotion: boolean
}

const N = 1, E = 2, S = 4, W = 8

export function render(ctx: CanvasRenderingContext2D, state: GameState, opts: RenderOptions): void {
  const { maze } = state
  const cs = opts.cellSize
  const w = maze.cols * cs
  const h = maze.rows * cs

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#0b1020'
  ctx.fillRect(0, 0, w, h)

  // Revealed floor
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!state.revealed.has(key(x, y))) continue
      ctx.fillStyle = '#1b2540'
      ctx.fillRect(x * cs, y * cs, cs, cs)
    }
  }

  // Walls (only drawn if adjacent cell revealed or wall borders revealed cell)
  const decoySet = new Set(maze.decoys ?? [])
  const isDecoy = (x: number, y: number, bit: number) => {
    if (bit === E) return decoySet.has(`${x},${y},E`)
    if (bit === W) return decoySet.has(`${x - 1},${y},E`)
    if (bit === S) return decoySet.has(`${x},${y},S`)
    if (bit === N) return decoySet.has(`${x},${y - 1},S`)
    return false
  }
  ctx.strokeStyle = '#5b6b9e'
  ctx.lineWidth = Math.max(1, cs * 0.08)
  ctx.lineCap = 'round'
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const revealed = state.revealed.has(key(x, y))
      const wall = maze.walls[y][x]
      const x0 = x * cs, y0 = y * cs
      const drawWall = (bit: number, adjacentRevealed: boolean) => {
        if (!(wall & bit)) return
        if (!revealed && !adjacentRevealed) return
        if (isDecoy(x, y, bit)) ctx.strokeStyle = '#f472b6'
        else ctx.strokeStyle = '#5b6b9e'
        ctx.beginPath()
        if (bit === N) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cs, y0) }
        if (bit === S) { ctx.moveTo(x0, y0 + cs); ctx.lineTo(x0 + cs, y0 + cs) }
        if (bit === W) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cs) }
        if (bit === E) { ctx.moveTo(x0 + cs, y0); ctx.lineTo(x0 + cs, y0 + cs) }
        ctx.stroke()
      }
      const n = y > 0 && state.revealed.has(key(x, y - 1))
      const s = y < maze.rows - 1 && state.revealed.has(key(x, y + 1))
      const wv = x > 0 && state.revealed.has(key(x - 1, y))
      const e = x < maze.cols - 1 && state.revealed.has(key(x + 1, y))
      drawWall(N, n)
      drawWall(S, s)
      drawWall(W, wv)
      drawWall(E, e)
    }
  }

  // Echo trails (fading)
  for (const trail of opts.trails) {
    const age = opts.now - trail.bornAt
    const life = opts.reducedMotion ? 200 : 900
    const alpha = Math.max(0, 1 - age / life)
    if (alpha <= 0) continue
    ctx.strokeStyle = `rgba(96, 220, 255, ${alpha * 0.9})`
    ctx.lineWidth = Math.max(1, cs * 0.06)
    for (const seg of trail.segments) {
      ctx.beginPath()
      ctx.moveTo(seg.startX * cs, seg.startY * cs)
      ctx.lineTo(seg.endX * cs, seg.endY * cs)
      ctx.stroke()
    }
  }

  // Start / end markers (only if revealed)
  const drawMarker = (x: number, y: number, color: string, label: string) => {
    if (!state.revealed.has(key(x, y))) return
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc((x + 0.5) * cs, (y + 0.5) * cs, cs * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0b1020'
    ctx.font = `bold ${Math.max(8, cs * 0.28)}px system-ui`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, (x + 0.5) * cs, (y + 0.5) * cs)
  }
  drawMarker(maze.start.x, maze.start.y, '#4ade80', 'S')
  drawMarker(maze.end.x, maze.end.y, '#fbbf24', 'E')

  // Player
  const px = (state.player.x + 0.5) * cs
  const py = (state.player.y + 0.5) * cs
  ctx.fillStyle = '#f472b6'
  ctx.beginPath()
  ctx.arc(px, py, cs * 0.32, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = Math.max(1, cs * 0.05)
  ctx.stroke()
}
