import { describe, it, expect } from 'vitest'
import { generateMaze, solveMaze, hashSeed, mulberry32 } from '../src/core/maze'

describe('maze generator', () => {
  it('is deterministic for the same seed', () => {
    const a = generateMaze(9, 7, 'abc')
    const b = generateMaze(9, 7, 'abc')
    expect(a.walls).toEqual(b.walls)
    expect(a.seed).toBe(b.seed)
  })
  it('differs across seeds', () => {
    const a = generateMaze(9, 7, 'a')
    const b = generateMaze(9, 7, 'b')
    expect(a.walls).not.toEqual(b.walls)
  })
  it('produces a solvable maze', () => {
    for (const seed of ['x', 1, 42, 12345]) {
      const m = generateMaze(11, 9, seed)
      const path = solveMaze(m)
      expect(path).not.toBeNull()
      expect(path![0]).toEqual(m.start)
      expect(path![path!.length - 1]).toEqual(m.end)
    }
  })
  it('hashSeed is stable and mulberry32 is in [0,1)', () => {
    expect(hashSeed('echo')).toBe(hashSeed('echo'))
    const r = mulberry32(hashSeed('echo'))
    for (let i = 0; i < 100; i++) {
      const v = r()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
  it('rejects tiny mazes', () => {
    expect(() => generateMaze(1, 5, 's')).toThrow()
  })
})
