import { generateMaze, solveMaze, mulberry32, hashSeed, type Maze } from './maze'

export interface LevelConfig {
  level: number
  cols: number
  rows: number
  seed: string
  decoys: number
  maxMoves: number
}

const BASE: Record<number, { cols: number; rows: number; decoys: number }> = {
  1: { cols: 11, rows: 9, decoys: 0 },
  2: { cols: 13, rows: 11, decoys: 2 },
  3: { cols: 17, rows: 13, decoys: 4 },
  4: { cols: 21, rows: 15, decoys: 6 },
  5: { cols: 25, rows: 17, decoys: 8 },
}

export function getLevel(n: number): LevelConfig {
  const lvl = Math.max(1, Math.floor(n))
  const base = BASE[lvl] ?? {
    cols: Math.min(31, 25 + (lvl - 5) * 2),
    rows: Math.min(21, 17 + (lvl - 5) * 2),
    decoys: Math.min(14, 8 + (lvl - 5) * 2),
  }
  return {
    level: lvl,
    cols: base.cols,
    rows: base.rows,
    seed: `echomaze-level-${lvl}`,
    decoys: base.decoys,
    maxMoves: Math.ceil(base.cols * base.rows * 1.6),
  }
}

const N = 1, E = 2, S = 4, W = 8

/** Add decoy walls to a maze. Decoys are extra walls on open edges that keep the maze solvable. */
export function addDecoys(maze: Maze, count: number, seed: string | number): Maze {
  if (count <= 0) return { ...maze, decoys: [] }
  const rand = mulberry32(hashSeed(`decoy-${seed}`))
  const walls = maze.walls.map((row) => row.slice())
  const decoys: string[] = []
  const edges: { x: number; y: number; dir: number; opp: number }[] = []
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const w = walls[y][x]
      if (x + 1 < maze.cols && !(w & E)) edges.push({ x, y, dir: E, opp: W })
      if (y + 1 < maze.rows && !(w & S)) edges.push({ x, y, dir: S, opp: N })
    }
  }
  // shuffle
  for (let i = edges.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[edges[i], edges[j]] = [edges[j], edges[i]]
  }
  const candidate = (x: number, y: number, dir: number, opp: number): Maze => {
    const nx = dir === E ? x + 1 : x
    const ny = dir === S ? y + 1 : y
    const w2 = walls.map((row) => row.slice())
    w2[y][x] |= dir
    w2[ny][nx] |= opp
    return { ...maze, walls: w2 }
  }
  for (const e of edges) {
    if (decoys.length >= count) break
    const trial = candidate(e.x, e.y, e.dir, e.opp)
    if (solveMaze(trial)) {
      walls[e.y][e.x] |= e.dir
      const nx = e.dir === E ? e.x + 1 : e.x
      const ny = e.dir === S ? e.y + 1 : e.y
      walls[ny][nx] |= e.opp
      decoys.push(`${e.x},${e.y},${e.dir === E ? 'E' : 'S'}`)
    }
  }
  return { ...maze, walls, decoys }
}

export function generateLevelMaze(level: number, seed?: string): Maze {
  const cfg = getLevel(level)
  const effectiveSeed = seed ?? cfg.seed
  const maze = generateMaze(cfg.cols, cfg.rows, effectiveSeed)
  return addDecoys(maze, cfg.decoys, effectiveSeed)
}
