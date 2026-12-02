import type { Maze } from './maze'

export interface RayHit {
  distance: number // in cells
  hitX: number // grid coords of hit point
  hitY: number
  side: 'x' | 'y' // which grid axis the wall is perpendicular to
  normalX: number // wall normal pointing back toward source
  normalY: number
  cells: { x: number; y: number }[] // cells traversed before the hit
}

export interface EchoSegment {
  startX: number
  startY: number
  endX: number
  endY: number
  distance: number
}

export interface EchoResult {
  segments: EchoSegment[]
  totalDistance: number
  hit: RayHit | null // first hit
}

const N = 1, E = 2, S = 4, W = 8

/**
 * Cast a single ray from (px, py) (grid coords, e.g. cell center) along
 * (dx, dy) (need not be normalized; will be normalized). Returns the first
 * wall hit, or null if the ray never hits (shouldn't happen in a bounded maze).
 */
export function castRay(
  maze: Maze,
  px: number,
  py: number,
  dx: number,
  dy: number,
): RayHit | null {
  const len = Math.hypot(dx, dy)
  if (len === 0) return null
  dx /= len
  dy /= len
  const { cols, rows, walls } = maze

  let cellX = Math.floor(px)
  let cellY = Math.floor(py)
  const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0
  const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0
  const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity
  const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity
  let tMaxX = dx !== 0
    ? (dx > 0 ? cellX + 1 - px : px - cellX) / Math.abs(dx)
    : Infinity
  let tMaxY = dy !== 0
    ? (dy > 0 ? cellY + 1 - py : py - cellY) / Math.abs(dy)
    : Infinity

  const cells: { x: number; y: number }[] = []
  let prevX = cellX
  let prevY = cellY

  for (let guard = 0; guard < 10000; guard++) {
    let t: number
    let side: 'x' | 'y'
    if (tMaxX < tMaxY) {
      t = tMaxX
      side = 'x'
      tMaxX += tDeltaX
      cellX += stepX
    } else {
      t = tMaxY
      side = 'y'
      tMaxY += tDeltaY
      cellY += stepY
    }

    // Out of bounds: boundary wall
    if (cellX < 0 || cellY < 0 || cellX >= cols || cellY >= rows) {
      const hitX = px + dx * t
      const hitY = py + dy * t
      return {
        distance: t,
        hitX,
        hitY,
        side,
        normalX: side === 'x' ? -stepX : 0,
        normalY: side === 'y' ? -stepY : 0,
        cells,
      }
    }

    // Check wall between previous cell and new cell
    let wallBit = 0
    if (side === 'x') {
      if (stepX > 0) wallBit = E
      else if (stepX < 0) wallBit = W
    } else {
      if (stepY > 0) wallBit = S
      else if (stepY < 0) wallBit = N
    }
    if (wallBit && walls[prevY][prevX] & wallBit) {
      const hitX = px + dx * t
      const hitY = py + dy * t
      return {
        distance: t,
        hitX,
        hitY,
        side,
        normalX: side === 'x' ? -stepX : 0,
        normalY: side === 'y' ? -stepY : 0,
        cells,
      }
    }

    cells.push({ x: cellX, y: cellY })
    prevX = cellX
    prevY = cellY
  }
  return null
}

/**
 * Cast an echo from a cell center at the given angle (radians, 0 = east,
 * positive = clockwise/down). Returns segments including reflections.
 */
export function castEcho(
  maze: Maze,
  cellX: number,
  cellY: number,
  angle: number,
  maxBounces = 1,
): EchoResult {
  const segments: EchoSegment[] = []
  let px = cellX + 0.5
  let py = cellY + 0.5
  let dx = Math.cos(angle)
  let dy = Math.sin(angle)
  let total = 0
  let firstHit: RayHit | null = null

  for (let i = 0; i <= maxBounces; i++) {
    const hit = castRay(maze, px, py, dx, dy)
    if (!hit) break
    if (i === 0) firstHit = hit
    segments.push({
      startX: px,
      startY: py,
      endX: hit.hitX,
      endY: hit.hitY,
      distance: hit.distance,
    })
    total += hit.distance
    if (i === maxBounces) break
    // reflect
    const dot = dx * hit.normalX + dy * hit.normalY
    dx -= 2 * dot * hit.normalX
    dy -= 2 * dot * hit.normalY
    px = hit.hitX + dx * 1e-4
    py = hit.hitY + dy * 1e-4
  }

  return { segments, totalDistance: total, hit: firstHit }
}

/** Cast evenly spaced echoes around a cell. */
export function castEchoes(
  maze: Maze,
  cellX: number,
  cellY: number,
  count: number,
  startAngle = 0,
  maxBounces = 1,
): EchoResult[] {
  const out: EchoResult[] = []
  for (let i = 0; i < count; i++) {
    const angle = startAngle + (i / count) * Math.PI * 2
    out.push(castEcho(maze, cellX, cellY, angle, maxBounces))
  }
  return out
}
