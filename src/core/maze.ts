export interface Maze {
  cols: number
  rows: number
  // walls[y][x] = bitmask: 1=N, 2=E, 4=S, 8=W
  walls: number[][]
  start: { x: number; y: number }
  end: { x: number; y: number }
  seed: number
  decoys?: string[]
}

export function hashSeed(seed: string | number): number {
  if (typeof seed === 'number') return seed >>> 0
  let h = 2166136261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const N = 1, E = 2, S = 4, W = 8

export function generateMaze(cols: number, rows: number, seed: string | number): Maze {
  if (cols < 2 || rows < 2) throw new Error('maze must be at least 2x2')
  const s = hashSeed(seed)
  const rand = mulberry32(s)
  const walls: number[][] = []
  for (let y = 0; y < rows; y++) {
    const row: number[] = []
    for (let x = 0; x < cols; x++) row.push(N | E | S | W)
    walls.push(row)
  }
  const visited = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false))
  const stack: { x: number; y: number }[] = [{ x: 0, y: 0 }]
  visited[0][0] = true
  while (stack.length > 0) {
    const cur = stack[stack.length - 1]
    const neighbors: { x: number; y: number; dir: number; opp: number }[] = []
    if (cur.y > 0 && !visited[cur.y - 1][cur.x]) neighbors.push({ x: cur.x, y: cur.y - 1, dir: N, opp: S })
    if (cur.x < cols - 1 && !visited[cur.y][cur.x + 1]) neighbors.push({ x: cur.x + 1, y: cur.y, dir: E, opp: W })
    if (cur.y < rows - 1 && !visited[cur.y + 1][cur.x]) neighbors.push({ x: cur.x, y: cur.y + 1, dir: S, opp: N })
    if (cur.x > 0 && !visited[cur.y][cur.x - 1]) neighbors.push({ x: cur.x - 1, y: cur.y, dir: W, opp: E })
    if (neighbors.length === 0) { stack.pop(); continue }
    const pick = neighbors[Math.floor(rand() * neighbors.length)]
    walls[cur.y][cur.x] &= ~pick.dir
    walls[pick.y][pick.x] &= ~pick.opp
    visited[pick.y][pick.x] = true
    stack.push({ x: pick.x, y: pick.y })
  }
  return { cols, rows, walls, start: { x: 0, y: 0 }, end: { x: cols - 1, y: rows - 1 }, seed: s }
}

export function solveMaze(maze: Maze): { x: number; y: number }[] | null {
  const { cols, rows, walls, start, end } = maze
  const key = (x: number, y: number) => y * cols + x
  const prev = new Map<number, number>()
  const seen = new Set<number>([key(start.x, start.y)])
  const queue = [start]
  while (queue.length > 0) {
    const cur = queue.shift()!
    if (cur.x === end.x && cur.y === end.y) {
      const path: { x: number; y: number }[] = []
      let k = key(end.x, end.y)
      let node = end
      while (node) {
        path.push(node)
        const p = prev.get(k)
        if (p === undefined) break
        node = { x: p % cols, y: Math.floor(p / cols) }
        k = p
      }
      return path.reverse()
    }
    const w = walls[cur.y][cur.x]
    const dirs = [
      { dx: 0, dy: -1, bit: N }, { dx: 1, dy: 0, bit: E },
      { dx: 0, dy: 1, bit: S }, { dx: -1, dy: 0, bit: W },
    ]
    for (const d of dirs) {
      if (w & d.bit) continue
      const nx = cur.x + d.dx, ny = cur.y + d.dy
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue
      const nk = key(nx, ny)
      if (seen.has(nk)) continue
      seen.add(nk)
      prev.set(nk, key(cur.x, cur.y))
      queue.push({ x: nx, y: ny })
    }
  }
  return null
}
