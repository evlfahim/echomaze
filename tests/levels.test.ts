import { describe, it, expect } from 'vitest'
import { getLevel, generateLevelMaze, addDecoys } from '../src/core/levels'
import { generateMaze, solveMaze } from '../src/core/maze'
import { createGame, movePlayer } from '../src/core/state'

describe('levels', () => {
  it('getLevel returns increasing sizes', () => {
    const l1 = getLevel(1), l2 = getLevel(2), l3 = getLevel(3)
    expect(l2.cols).toBeGreaterThan(l1.cols)
    expect(l3.rows).toBeGreaterThan(l2.rows)
    expect(l2.decoys).toBeGreaterThan(l1.decoys)
  })
  it('generateLevelMaze is deterministic', () => {
    const a = generateLevelMaze(2), b = generateLevelMaze(2)
    expect(a.walls).toEqual(b.walls)
    expect(a.seed).toBe(b.seed)
  })
  it('level mazes are solvable', () => {
    for (let l = 1; l <= 5; l++) {
      const m = generateLevelMaze(l)
      expect(solveMaze(m)).not.toBeNull()
    }
  })
  it('decoys are added and maze stays solvable', () => {
    const base = generateMaze(9, 7, 'x')
    const withDecoys = addDecoys(base, 3, 'x')
    expect(withDecoys.decoys!.length).toBeGreaterThan(0)
    expect(solveMaze(withDecoys)).not.toBeNull()
  })
  it('loses when moves exceed maxMoves', () => {
    const m = generateLevelMaze(1)
    const s = createGame(m, { level: 1, maxMoves: 1 })
    const dirs = [[1,0],[0,1],[-1,0],[0,-1]] as const
    for (const [dx,dy] of dirs) {
      if (movePlayer(s, dx, dy).moved) break
    }
    expect(s.status).toBe('lost')
  })
})
