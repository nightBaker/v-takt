// Запись движений одного игрока во времени песни.
import { LIMB_COUNT, newFrame, setLimb, type LimbFrame } from './limbs'

interface Sample { t: number; f: LimbFrame }

/** Если кадров нет дольше этого, считаем, что игрока не видно. */
const MAX_GAP = 0.34
/** Сглаживание симметрично по времени, поэтому не добавляет запаздывания. */
const SMOOTH_SIGMA = 0.03

export class LimbSeries {
  private samples: Sample[] = []

  push(t: number, f: LimbFrame) {
    const last = this.samples.at(-1)
    if (last && t <= last.t) return
    this.samples.push({ t, f })
  }

  clear() { this.samples = [] }
  get length() { return this.samples.length }
  get lastTime() { return this.samples.at(-1)?.t ?? -Infinity }

  private lower(t: number) {
    let lo = 0, hi = this.samples.length
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (this.samples[m]!.t < t) lo = m + 1
      else hi = m
    }
    return lo
  }

  /** Направления в момент t: взвешенное среднее соседних кадров. */
  at(t: number): LimbFrame {
    const out = newFrame()
    const { samples } = this
    const i = this.lower(t)
    const before = samples[i - 1], after = samples[i]
    if (!before || !after || after.t - before.t > MAX_GAP) return out
    const wsum = new Float32Array(LIMB_COUNT)
    let total = 0
    const from = this.lower(t - 3 * SMOOTH_SIGMA)
    const use = (s: Sample, w: number) => {
      total += w
      for (let k = 0; k < LIMB_COUNT; k++) {
        const c = s.f.c[k]! * w
        const z = s.f.z[k]!, flat = Math.sqrt(Math.max(0, 1 - z * z)) * c
        out.x[k]! += s.f.x[k]! * flat
        out.y[k]! += s.f.y[k]! * flat
        out.z[k]! += z * c
        wsum[k]! += c
      }
    }
    // Линейная интерполяция даёт точное время, гауссово окно убирает дрожание.
    const u = (t - before.t) / (after.t - before.t)
    use(before, 1 - u)
    use(after, u)
    for (let n = from; n < samples.length && samples[n]!.t <= t + 3 * SMOOTH_SIGMA; n++) {
      const d = (samples[n]!.t - t) / SMOOTH_SIGMA
      use(samples[n]!, Math.exp(-0.5 * d * d))
    }
    for (let k = 0; k < LIMB_COUNT; k++) {
      const len = Math.hypot(out.x[k]!, out.y[k]!, out.z[k]!)
      setLimb(out, k, out.x[k]!, out.y[k]!, out.z[k]! / (len || 1), wsum[k]! > 0 && len > 1e-6 ? wsum[k]! / total : 0)
    }
    return out
  }
}
