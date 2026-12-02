import { describe, it, expect } from 'vitest'
import { seedFromUrl, seedToUrl, defaultSeedForLevel } from '../src/core/seed'
import { generateLevelMaze } from '../src/core/levels'

describe('seed helpers', () => {
  it('extracts seed from URL', () => {
    expect(seedFromUrl('http://x/?seed=abc')).toBe('abc')
    expect(seedFromUrl('http://x/?seed=')).toBeNull()
    expect(seedFromUrl('http://x/')).toBeNull()
  })
  it('builds URL with seed', () => {
    expect(seedToUrl('http://x/', 'abc')).toContain('seed=abc')
  })
  it('same seed same maze', () => {
    const a = generateLevelMaze(2, 'myseed')
    const b = generateLevelMaze(2, 'myseed')
    expect(a.walls).toEqual(b.walls)
    expect(a.decoys).toEqual(b.decoys)
  })
  it('different seed different maze', () => {
    const a = generateLevelMaze(2, 'seed-a')
    const b = generateLevelMaze(2, 'seed-b')
    expect(a.walls).not.toEqual(b.walls)
  })
  it('default seed matches level default', () => {
    expect(defaultSeedForLevel(3)).toBe('echomaze-level-3')
  })
})
