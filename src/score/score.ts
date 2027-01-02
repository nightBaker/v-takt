// Подсчёт очков. Для каждого движения ищется сдвиг во времени, при котором игрок
// лучше всего совпадает с танцором. Совпадение при этом сдвиге даёт точность,
// сам сдвиг показывает, попал ли игрок в такт. Так опоздание не портит точность дважды.
import type { Dance, Move } from '../dance/choreo'
import { IDLE, LIMB_COUNT, LIMB_WEIGHT, inMode, refAt, type LimbFrame, type Reference } from './limbs'
import type { Rules } from './rules'
import type { LimbSeries } from './series'
import { tally, type Tally } from './streak'

export const ACCURACY_SHARE = 0.6
export const TIMING_SHARE = 0.4
export const LAG_RANGE = 0.45
const LAG_STEP = 1 / 60
/** Отрезок просматривается через каждые два шага сетки. */
const STRIDE = 2
const SAMPLE_STEP = LAG_STEP * STRIDE
/** Разница меньше этой доли от максимума без серий считается ничьей: это уровень шума измерения. */
export const TIE_SHARE = 0.01

/** Даже безупречного игрока камера узнаёт не целиком: это и считается полной точностью. */
const SEEN_BEST = 0.94

export type BodyMode = 'full' | 'upper'

/** Настолько камера ошибается в глубине (в синусах): такая разница не считается. Плечо она видит хуже остального. */
const DEPTH_FREE = Float32Array.from({ length: LIMB_COUNT }, (_, k) => (k === 1 || k === 3 ? 0.5 : 0.4))

/** Косинус угла между частью тела k у игрока p и у танцора r. free: сколько разницы в глубине простить. */
function cosine(p: LimbFrame, r: LimbFrame, k: number, free: number): number {
  const rz = r.z[k]!, pz = Math.max(rz - free, Math.min(rz + free, p.z[k]!))
  const dot = (p.x[k]! * r.x[k]! + p.y[k]! * r.y[k]!) * Math.sqrt(Math.max(0, 1 - rz * rz) * Math.max(0, 1 - pz * pz)) + rz * pz
  return Math.max(-1, Math.min(1, dot))
}
/** Сходство части тела: 1 при совпадении, 0 при большой ошибке. */
export function limbSim({ table, deep }: Rules, p: LimbFrame, r: LimbFrame, k: number): number {
  const i = Math.round((cosine(p, r, k, DEPTH_FREE[k]!) + 1) * 1000), share = Math.min(1, Math.abs(r.z[k]!) * 2.5)
  return table[i]! + (deep[i]! - table[i]!) * share
}

/** Веса частей тела для отрезка: сильнее весит то, что в этом движении работает. */
function windowWeights(ref: Reference, t0: number, t1: number, mode: BodyMode): Float32Array {
  const w = new Float32Array(LIMB_COUNT)
  for (let k = 0; k < LIMB_COUNT; k++) {
    if (!inMode(k, mode)) continue
    let dev = 0, n = 0
    for (let t = t0; t < t1; t += SAMPLE_STEP) {
      const f = refAt(ref, t)
      dev += (Math.acos(cosine(IDLE, f, k, 0)) * 180) / Math.PI
      n++
    }
    const work = Math.max(0.12, Math.min(1, dev / n / 45))
    w[k] = LIMB_WEIGHT[k]! * work
  }
  return w
}

/** Сходство на отрезке; 0 = как будто стоит на месте, 1 = полное совпадение. */
function skill(rules: Rules, refs: LimbFrame[], grid: LimbFrame[], shift: number, w: Float32Array): number {
  let got = 0, idle = 0, sum = 0
  for (let n = 0; n < refs.length; n++) {
    const r = refs[n]!
    const p = grid[shift + n * STRIDE]!
    for (let k = 0; k < LIMB_COUNT; k++) {
      const wk = w[k]! * r.c[k]!
      if (wk === 0) continue
      const base = limbSim(rules, IDLE, r, k)
      // Невидимая часть тела считается неподвижной, иначе было бы выгодно выйти из кадра.
      const c = p.c[k]!
      const sim = c > 0 ? c * limbSim(rules, p, r, k) + (1 - c) * base : base
      got += wk * sim
      idle += wk * base
      sum += wk
    }
  }
  if (sum === 0) return 0
  return (got - idle) / Math.max(0.15 * sum, sum - idle)
}

export interface LagFit { lag: number; skill: number }

/** Лучший сдвиг игрока относительно эталона на отрезке [t0, t1]. Плюс = опоздание. */
export function fitLag(
  ref: Reference, series: LimbSeries, t0: number, t1: number,
  range: readonly [number, number], mode: BodyMode, offset = 0,
): LagFit {
  const w = windowWeights(ref, t0, t1, mode)
  const refs: LimbFrame[] = []
  for (let n = 0; n * SAMPLE_STEP < t1 - t0 - 1e-9; n++) refs.push(refAt(ref, t0 + n * SAMPLE_STEP))
  const lagCount = Math.round((range[1] - range[0]) / LAG_STEP) + 1
  const grid = Array.from({ length: lagCount + refs.length * STRIDE }, (_, i) => series.at(t0 + range[0] + offset + i * LAG_STEP))
  const lagOf = (i: number) => range[0] + i * LAG_STEP
  const values = Array.from({ length: lagCount }, (_, i) => skill(ref.rules, refs, grid, i, w))
  let i = 0, best = -Infinity
  values.forEach((s, q) => {
    // При равном сходстве выигрывает меньший сдвиг.
    const v = s - 0.02 * Math.abs(lagOf(q))
    if (v > best) { best = v; i = q }
  })
  // Максимум часто плоский из-за допуска по углу, поэтому берём середину вершины.
  const top = values[i]!
  const level = top - 0.03 * Math.max(0.2, top)
  let a = i, b = i
  while (a > 0 && values[a - 1]! >= level) a--
  while (b < values.length - 1 && values[b + 1]! >= level) b++
  return { lag: (lagOf(a) + lagOf(b)) / 2, skill: Math.max(0, Math.min(1, top / SEEN_BEST)) }
}

export interface MoveScore {
  /** 0..1 */
  accuracy: number
  /** 0..1 */
  timing: number
  /** Секунды, плюс = поздно. Есть только там, где движение узнаваемо. */
  lag: number | null
  /** 0..100 */
  total: number
}

const smoothstep = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export const timingFromLag = ({ perfect, zero }: Rules, lag: number) =>
  1 - Math.max(0, Math.min(1, (Math.abs(lag) - perfect) / (zero - perfect)))

export function moveWindow({ beat }: Dance, m: Move): [number, number] {
  // Движение к первой позе начинается за долю до такта.
  return [(m.start - 0.8) * beat, (m.start + m.beats - 0.8) * beat]
}

/** Когда для движения уже записано всё, что нужно (время песни). */
export const moveReadyAt = (dance: Dance, m: Move, delay: number) => moveWindow(dance, m)[1] + LAG_RANGE + Math.max(0, delay) + 0.12

export function scoreMove(ref: Reference, series: LimbSeries, m: Move, delay: number, mode: BodyMode): MoveScore {
  const [t0, t1] = moveWindow(ref.dance, m)
  const fit = fitLag(ref, series, t0, t1, [-LAG_RANGE, LAG_RANGE], mode, delay)
  const accuracy = fit.skill
  // Такт засчитывается, только если движение вообще похоже на нужное.
  const gate = smoothstep(0.2, 0.5, accuracy)
  const timing = gate * timingFromLag(ref.rules, fit.lag)
  return {
    accuracy, timing,
    lag: accuracy >= 0.35 ? fit.lag : null,
    total: 100 * (ACCURACY_SHARE * accuracy + TIMING_SHARE * timing),
  }
}

/** Мгновенное сходство для живой шкалы. */
export function liveMatch(ref: Reference, f: LimbFrame, t: number, mode: BodyMode): number {
  const r = refAt(ref, t)
  let got = 0, sum = 0
  for (let k = 0; k < LIMB_COUNT; k++) {
    if (!inMode(k, mode)) continue
    const w = LIMB_WEIGHT[k]! * r.c[k]!
    sum += w
    got += w * f.c[k]! * limbSim(ref.rules, f, r, k)
  }
  return sum ? got / sum : 0
}

export interface Summary extends Tally { accuracy: number; timing: number; total: number; lag: number | null; best: number; moves: number }

export function summarize(scores: readonly MoveScore[]): Summary {
  const mean = (f: (s: MoveScore) => number) => (scores.length ? scores.reduce((a, s) => a + f(s), 0) / scores.length : 0)
  const lags = scores.flatMap((s) => (s.lag === null ? [] : [s.lag])).sort((a, b) => a - b)
  let best = 0
  scores.forEach((s, i) => { if (s.total > scores[best]!.total) best = i })
  return {
    ...tally(scores),
    moves: scores.length,
    accuracy: 100 * mean((s) => s.accuracy),
    timing: 100 * mean((s) => s.timing),
    total: mean((s) => s.total),
    lag: lags.length ? lags[lags.length >> 1]! : null,
    best,
  }
}

/** 0 или 1: номер победителя, null: ничья. */
export function winner(a: Summary, b: Summary): 0 | 1 | null {
  if (Math.abs(a.points - b.points) < TIE_SHARE * 100 * a.moves) return null
  return a.points > b.points ? 0 : 1
}
