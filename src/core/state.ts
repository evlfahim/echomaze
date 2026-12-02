import type { Maze } from './maze'
import { castEchoes } from './echo'

export type GameStatus = 'playing' | 'won' | 'lost'

export interface Player {
  x: number
  y: number
}

export interface GameState {
  maze: Maze
  player: Player
  revealed: Set<string> // "x,y" keys
  moves: number
  pings: number
  elapsedMs: number
  score: number
  status: GameStatus
  wonAtMs: number | null
  level: number
  maxMoves: number | null
}

export interface MoveResult {
  moved: boolean
  reason?: 'blocked' | 'won' | 'lost'
}

export interface PingResult {
  revealed: number // newly revealed cells
  pings: number
}

export const key = (x: number, y: number) => `${x},${y}`

export function createGame(maze: Maze, opts: { level?: number; maxMoves?: number | null } = {}): GameState {
  const revealed = new Set<string>()
  revealed.add(key(maze.start.x, maze.start.y))
  return {
    maze,
    player: { ...maze.start },
    revealed,
    moves: 0,
    pings: 0,
    elapsedMs: 0,
    score: 0,
    status: 'playing',
    wonAtMs: null,
    level: opts.level ?? 1,
    maxMoves: opts.maxMoves ?? null,
  }
}

const N = 1, E = 2, S = 4, W = 8

function canMove(maze: Maze, x: number, y: number, dx: number, dy: number): boolean {
  const nx = x + dx
  const ny = y + dy
  if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false
  const w = maze.walls[y][x]
  if (dx === 1 && (w & E)) return false
  if (dx === -1 && (w & W)) return false
  if (dy === 1 && (w & S)) return false
  if (dy === -1 && (w & N)) return false
  return true
}

export function movePlayer(state: GameState, dx: number, dy: number): MoveResult {
  if (state.status !== 'playing') return { moved: false, reason: state.status }
  if (!canMove(state.maze, state.player.x, state.player.y, dx, dy)) {
    return { moved: false, reason: 'blocked' }
  }
  state.player.x += dx
  state.player.y += dy
  state.moves++
  state.revealed.add(key(state.player.x, state.player.y))
  if (state.player.x === state.maze.end.x && state.player.y === state.maze.end.y) {
    state.status = 'won'
    state.wonAtMs = state.elapsedMs
    state.score += 1000 + Math.max(0, 500 - Math.floor(state.elapsedMs / 1000) * 10)
    return { moved: true, reason: 'won' }
  }
  if (state.maxMoves !== null && state.moves >= state.maxMoves) {
    state.status = 'lost'
    return { moved: true, reason: 'lost' }
  }
  return { moved: true }
}

/** Cast echoes from the player cell and reveal every cell the rays pass through. */
export function ping(state: GameState, rayCount = 16): PingResult {
  if (state.status !== 'playing') return { revealed: 0, pings: state.pings }
  const { player, maze } = state
  const results = castEchoes(maze, player.x, player.y, rayCount, 0, 1)
  let newly = 0
  for (const r of results) {
    for (const seg of r.segments) {
      // reveal cells along the segment by sampling
      const len = Math.hypot(seg.endX - seg.startX, seg.endY - seg.startY)
      const steps = Math.max(1, Math.ceil(len * 2))
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const cx = Math.floor(seg.startX + (seg.endX - seg.startX) * t)
        const cy = Math.floor(seg.startY + (seg.endY - seg.startY) * t)
        if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) continue
        const k = key(cx, cy)
        if (!state.revealed.has(k)) {
          state.revealed.add(k)
          newly++
        }
      }
    }
  }
  state.pings++
  state.score += newly * 5
  return { revealed: newly, pings: state.pings }
}

export function tick(state: GameState, dtMs: number): void {
  if (state.status !== 'playing') return
  if (dtMs < 0) return
  state.elapsedMs += dtMs
}

export function revealedCount(state: GameState): number {
  return state.revealed.size
}

export function totalCells(state: GameState): number {
  return state.maze.cols * state.maze.rows
}
