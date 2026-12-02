export function seedFromUrl(url: string): string | null {
  try {
    const u = new URL(url, 'http://localhost')
    const s = u.searchParams.get('seed')
    return s && s.length > 0 ? s : null
  } catch { return null }
}

export function seedToUrl(url: string, seed: string): string {
  try {
    const u = new URL(url, 'http://localhost')
    u.searchParams.set('seed', seed)
    return u.toString()
  } catch { return url }
}

export function defaultSeedForLevel(level: number): string {
  return `echomaze-level-${level}`
}
