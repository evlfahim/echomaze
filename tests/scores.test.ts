import { describe, it, expect } from 'vitest'
import { loadBest, saveBest, bestKey, type ScoreStore } from '../src/core/scores'

function memStore(): ScoreStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v) } }
}

describe('scores', () => {
  it('returns null when no best exists', () => {
    expect(loadBest(1, memStore())).toBeNull()
  })
  it('saves and loads a best score', () => {
    const s = memStore()
    saveBest(1, { score: 100, timeMs: 5000, pings: 3 }, s)
    expect(loadBest(1, s)).toEqual({ score: 100, timeMs: 5000, pings: 3 })
  })
  it('keeps higher score', () => {
    const s = memStore()
    saveBest(1, { score: 100, timeMs: 5000, pings: 3 }, s)
    saveBest(1, { score: 50, timeMs: 1000, pings: 1 }, s)
    expect(loadBest(1, s)!.score).toBe(100)
  })
  it('breaks score ties with faster time', () => {
    const s = memStore()
    saveBest(1, { score: 100, timeMs: 5000, pings: 3 }, s)
    saveBest(1, { score: 100, timeMs: 2000, pings: 1 }, s)
    expect(loadBest(1, s)!.timeMs).toBe(2000)
  })
  it('keeps slower time on equal score', () => {
    const s = memStore()
    saveBest(1, { score: 100, timeMs: 2000, pings: 1 }, s)
    saveBest(1, { score: 100, timeMs: 9000, pings: 1 }, s)
    expect(loadBest(1, s)!.timeMs).toBe(2000)
  })
  it('isolates levels', () => {
    const s = memStore()
    saveBest(1, { score: 100, timeMs: 1000, pings: 1 }, s)
    saveBest(2, { score: 200, timeMs: 1000, pings: 1 }, s)
    expect(loadBest(1, s)!.score).toBe(100)
    expect(loadBest(2, s)!.score).toBe(200)
  })
  it('handles corrupt data gracefully', () => {
    const s = memStore()
    s.data.set(bestKey(1), 'not-json')
    expect(loadBest(1, s)).toBeNull()
  })
  it('returns null store gracefully', () => {
    expect(loadBest(1, null)).toBeNull()
    expect(() => saveBest(1, { score: 1, timeMs: 1, pings: 0 }, null)).not.toThrow()
  })
})
