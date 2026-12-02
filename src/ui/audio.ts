/** WebAudio sound manager for EchoMaze. UI-layer only; core stays pure. */
export class SoundManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  muted = false

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    if (!this.ctx) {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.5
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.master) this.master.gain.value = m ? 0 : 0.5
  }

  private tone(freq: number, startOffset: number, duration: number, type: OscillatorType, peak: number) {
    const ctx = this.ensure()
    if (!ctx || !this.master || this.muted) return
    const t0 = ctx.currentTime + startOffset
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
    osc.connect(gain).connect(this.master)
    osc.start(t0)
    osc.stop(t0 + duration + 0.05)
  }

  /** Short sonar ping. */
  ping() {
    const ctx = this.ensure()
    if (!ctx || this.muted) return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, t0)
    osc.frequency.exponentialRampToValueAtTime(440, t0 + 0.25)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3)
    osc.connect(gain).connect(this.master!)
    osc.start(t0)
    osc.stop(t0 + 0.35)
  }

  /** Echo blip; delay/pitch scale with distance (longer = farther). */
  echo(delaySec: number, distance: number) {
    const d = Math.min(0.6, Math.max(0, delaySec))
    const freq = Math.max(180, 720 - distance * 40)
    this.tone(freq, d, 0.18, 'triangle', 0.18)
  }

  /** Win fanfare. */
  win() {
    this.tone(523.25, 0, 0.18, 'sine', 0.25)
    this.tone(659.25, 0.12, 0.18, 'sine', 0.25)
    this.tone(783.99, 0.24, 0.35, 'sine', 0.3)
  }

  /** Blocked bump. */
  bump() {
    this.tone(140, 0, 0.08, 'square', 0.08)
  }
}
