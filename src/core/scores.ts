export interface BestScore {
  score: number
  timeMs: number
  pings: number
}

export interface ScoreStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const PREFIX = 'echomaze:best:'

export function bestKey(level: number): string {
  return `${PREFIX}${level}`
}

export function loadBest(level: number, store: ScoreStore | null = defaultStore()): BestScore | null {
  if (!store) return null
  try {
    const raw = store.getItem(bestKey(level))
    if (!raw) return null
    const parsed = JSON.parse(raw) as BestScore
    if (typeof parsed?.score !== 'number' || typeof parsed?.timeMs !== 'number') return null
    return parsed
  } catch {
    return null
  }
}

export function saveBest(level: number, entry: BestScore, store: ScoreStore | null = defaultStore()): BestScore {
  const prev = loadBest(level, store)
  const better = !prev || entry.score > prev.score || (entry.score === prev.score && entry.timeMs < prev.timeMs)
  const next = better ? entry : prev!
  if (store && better) {
    try { store.setItem(bestKey(level), JSON.stringify(next)) } catch { /* storage unavailable */ }
  }
  return next
}

function defaultStore(): ScoreStore | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage
  } catch { /* ignore */ }
  return null
}
