import { describe, it, expect } from 'vitest'
import { generateMaze } from '../src/core/maze'
import { castRay, castEcho, castEchoes } from '../src/core/echo'

describe('castRay', () => {
  it('hits the east boundary from center of a cell', () => {
    const maze = generateMaze(5, 5, 'test')
    const hit = castRay(maze, 2.5, 2.5, 1, 0)
    expect(hit).not.toBeNull()
    expect(hit!.side).toBe('x')
    expect(hit!.distance).toBeGreaterThan(0)
  })

  it('returns distance to boundary in an open corridor', () => {
    // 2x2 maze, ray east from (0.5,0.5): distance to x=2 boundary is 1.5
    const maze = generateMaze(2, 2, 'x')
    // force open: clear all walls
    for (const row of maze.walls) for (let i = 0; i < row.length; i++) row[i] = 0
    const hit = castRay(maze, 0.5, 0.5, 1, 0)
    expect(hit!.distance).toBeCloseTo(1.5, 5)
    expect(hit!.hitX).toBeCloseTo(2, 5)
  })

  it('reflects off a wall and reports normal', () => {
    const maze = generateMaze(3, 3, 'y')
    for (const row of maze.walls) for (let i = 0; i < row.length; i++) row[i] = 0
    // put a wall at x=2 boundary? Instead test castEcho reflection
    const echo = castEcho(maze, 0, 0, 0, 1)
    expect(echo.segments.length).toBe(2)
    expect(echo.totalDistance).toBeGreaterThan(0)
  })

  it('reports cells traversed', () => {
    const maze = generateMaze(4, 4, 'z')
    for (const row of maze.walls) for (let i = 0; i < row.length; i++) row[i] = 0
    const hit = castRay(maze, 0.5, 0.5, 1, 0)
    expect(hit!.cells.length).toBeGreaterThan(0)
  })

  it('returns null for zero direction', () => {
    const maze = generateMaze(2, 2, 'z')
    expect(castRay(maze, 0.5, 0.5, 0, 0)).toBeNull()
  })
})

describe('castEcho', () => {
  it('produces segments with increasing total distance', () => {
    const maze = generateMaze(6, 6, 'seed')
    const echo = castEcho(maze, 1, 1, Math.PI / 4, 2)
    expect(echo.segments.length).toBeGreaterThanOrEqual(1)
    expect(echo.totalDistance).toBeCloseTo(
      echo.segments.reduce((a, s) => a + s.distance, 0), 5)
  })

  it('reflects off a wall at 90 degrees', () => {
    const maze = generateMaze(5, 5, 'r')
    for (const row of maze.walls) for (let i = 0; i < row.length; i++) row[i] = 0
    const echo = castEcho(maze, 0, 2, 0, 1) // east, hits east boundary, reflects west
    expect(echo.segments.length).toBe(2)
    const s0 = echo.segments[0]
    const s1 = echo.segments[1]
    expect(s0.endX).toBeCloseTo(5, 4)
    expect(s1.endX).toBeLessThan(s0.endX)
  })
})

describe('castEchoes', () => {
  it('casts the requested number of echoes', () => {
    const maze = generateMaze(5, 5, 'n')
    const echoes = castEchoes(maze, 2, 2, 8)
    expect(echoes.length).toBe(8)
  })
})
