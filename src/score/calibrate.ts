// Калибровка: игроки поднимают и опускают руки под счёт. Общий сдвиг между песней
// и записью движений и есть задержка камеры, звука и распознавания вместе.
import { CALIBRATION } from '../dance/choreo'
import { buildReference } from './limbs'
import { fitLag } from './score'
import type { LimbSeries } from './series'

export const calibrationReference = buildReference(CALIBRATION)
/** Трансляция на телевизор может отставать больше чем на секунду. Шире 2 секунд нельзя: упражнение повторяется. */
const RANGE = [-0.25, 1.6] as const
const MIN_SKILL = 0.5
const MIN_REPS = 4
const MAX_SPREAD = 0.06

export interface Calibration {
  ok: boolean
  /** Секунды. */
  delay: number
  /** Медианный разброс между повторами. */
  spread: number
  reps: number
}

export const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}

export function calibrate(series: readonly LimbSeries[]): Calibration {
  const perPlayer = series.map((s) => {
    const lags: number[] = []
    CALIBRATION.moves.forEach((m, i) => {
      if (i === 0) return // разминочный повтор
      const t0 = (m.start - 0.8) * CALIBRATION.beat
      const fit = fitLag(calibrationReference, s, t0, t0 + m.beats * CALIBRATION.beat, RANGE, 'upper')
      if (fit.skill >= MIN_SKILL) lags.push(fit.lag)
    })
    if (lags.length < MIN_REPS) return null
    const mid = median(lags)
    return { mid, spread: median(lags.map((l) => Math.abs(l - mid))), reps: lags.length }
  })
  const good = perPlayer.filter((p) => p !== null && p.spread <= MAX_SPREAD).map((p) => p!)
  if (!good.length) {
    const seen = perPlayer.filter((p) => p !== null).map((p) => p!)
    return { ok: false, delay: 0, spread: seen.length ? Math.min(...seen.map((p) => p.spread)) : Infinity, reps: 0 }
  }
  // Задержка у игроков общая (одна камера, одни колонки), поэтому поправка одна на всех.
  return {
    ok: true,
    delay: good.reduce((a, p) => a + p.mid, 0) / good.length,
    spread: Math.max(...good.map((p) => p.spread)),
    reps: Math.min(...good.map((p) => p.reps)),
  }
}
