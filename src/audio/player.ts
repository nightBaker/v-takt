// Проигрывание и часы песни. Все события сравниваются в одном времени: performance.now().
import { playAloud } from '../device'
import type { Track } from './music'

export class SongPlayer {
  private ctx: AudioContext
  private source: AudioBufferSourceNode | null = null
  private startAt = 0
  private zero = 0
  /** Разница между часами звука (то, что слышно сейчас) и performance.now(), секунды. */
  private skew: number | null = null
  private lastSkew = 0

  private lastContextTime = -1
  private movedAt = 0

  constructor() {
    playAloud()
    this.ctx = new AudioContext({ latencyHint: 'interactive' })
  }

  async resume() { if (this.ctx.state !== 'running') await this.ctx.resume() }
  get running() { return this.ctx.state === 'running' }

  play(track: Track, onEnd?: () => void) {
    this.stop()
    const s = this.ctx.createBufferSource()
    s.buffer = track.buffer
    s.connect(this.ctx.destination)
    this.startAt = this.ctx.currentTime + 0.12
    this.zero = track.zero
    this.skew = null
    this.movedAt = performance.now()
    s.start(this.startAt)
    s.onended = () => { if (this.source === s) { this.source = null; onEnd?.() } }
    this.source = s
  }

  stop() {
    const s = this.source
    this.source = null
    if (s) { s.onended = null; try { s.stop() } catch { /* уже остановлен */ } s.disconnect() }
  }

  /** Часы звука стоят: например, звук переключился на телевизор или пришёл звонок. */
  get stalled() { return performance.now() - this.movedAt > 2000 }

  close() { this.stop(); void this.ctx.close().catch(() => {}) }

  /** Измерить разницу часов. Вызывается каждый кадр: ступеньки часов звука сглаживаются. */
  tick(now = performance.now()) {
    const { ctx } = this
    if (ctx.currentTime !== this.lastContextTime) { this.lastContextTime = ctx.currentTime; this.movedAt = now }
    let heard: number
    const stamp = ctx.getOutputTimestamp?.()
    if (stamp && stamp.contextTime && stamp.performanceTime && Math.abs(now - stamp.performanceTime) < 1000) {
      heard = stamp.contextTime + (now - stamp.performanceTime) / 1000
      // Некоторые браузеры не учитывают здесь задержку вывода; звук не может опережать расчёт.
      heard = Math.min(heard, ctx.currentTime)
    } else heard = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0)
    const skew = heard - now / 1000
    if (this.skew === null || Math.abs(skew - this.skew) > 0.12) this.skew = skew
    else {
      const dt = Math.min(0.1, (now - this.lastSkew) / 1000)
      this.skew += (skew - this.skew) * Math.min(1, dt * 1.5)
    }
    this.lastSkew = now
  }

  /** Время песни (0 = первая доля танца), которое было слышно в момент perfMs. */
  songTime(perfMs: number): number {
    if (this.skew === null) this.tick()
    return perfMs / 1000 + this.skew! - this.startAt - this.zero
  }
}
