// Сходство наших движений с записанными позами живого человека. Темп, начало, сторона и поворот к камере
// у живого свои, поэтому они подбираются, а сравнивается сама форма движения.
import { poseAt } from '../src/dance/choreo'
import { mirrorPose, solveJoints, type Joints } from '../src/dance/rig'
import { SONGS } from '../src/dance/songs'
import { IDLE, LIMB_COUNT, LIMB_WEIGHT, LIMBS, jointsToLimbs, type LimbFrame } from '../src/score/limbs'
import { limbSim } from '../src/score/score'
import { RULES } from '../src/score/rules'
import { LimbSeries } from '../src/score/series'
import { Reader, type Body } from '../src/pose/landmarks'
import { Quaternion, Vector3 } from 'three'

export type Rec = [player: number, t: number, body: number[][]][]
const STEPS = 32, UP = new Vector3(0, 1, 0), RULE = RULES.medium
const YAWS = [-60, -40, -20, 0, 20, 40, 60]
/** С какой стороны показано движение: гитару можно держать и так, и так, круг крутить в любую сторону. */
const VIEWS = [false, true].flatMap((flip) => YAWS.map((yaw) => ({ flip, yaw })))

/** Запись в направления частей тела. Ноги ниже кадра и прочее невидимое остаётся с нулевым доверием. */
export function seriesOf(rec: Rec, player = 0): LimbSeries {
  const s = new LimbSeries(), reader = new Reader()
  const bodies = rec.filter((r) => r[0] === player).map(([, t, b]) => [t, b.map(([x, y, v, a, c, d]) => ({ x, y, v, solid: [a, c, d] })) as unknown as Body] as const)
  // Первый проход только узнаёт пропорции человека.
  for (const [, b] of bodies) reader.limbs(b)
  for (const [t, b] of bodies) s.push(t, reader.limbs(b))
  return s
}

const turned = (j: Joints, deg: number): Joints => {
  const q = new Quaternion().setFromAxisAngle(UP, (deg * Math.PI) / 180)
  return Object.fromEntries(Object.entries(j).map(([k, v]) => [k, v instanceof Vector3 ? v.clone().applyQuaternion(q) : v])) as unknown as Joints
}

interface Ours { name: string; dance: string; start: number; beat: number; views: LimbFrame[][] }
/** Все движения игры, каждое одним кругом из STEPS кадров с каждого угла. Сами движения берутся из готовых танцев среднего уровня. */
export function ours(): Ours[] {
  const seen = new Map<string, Ours>()
  for (const song of SONGS) {
    const d = song.dances.medium
    d.moves.forEach((m, i) => {
      // Второй повтор: в него движение приходит уже из самого себя.
      if (seen.has(m.name) || d.moves[i - 1]?.name !== m.name) return
      const poses = Array.from({ length: STEPS }, (_, n) => {
        // Последняя доля берётся из первого повтора: во втором она уже переходит в следующее движение.
        const b = (n / STEPS) * m.beats
        return poseAt(d, m.start + (b > m.beats - 1 ? b - m.beats : b))
      })
      seen.set(m.name, { name: m.name, dance: d.id, start: m.start, beat: d.beat, views: VIEWS.map(({ flip, yaw }) => poses.map((p) => jointsToLimbs(turned(solveJoints(flip ? mirrorPose(p) : p), yaw)))) })
    })
  }
  return [...seen.values()]
}

export interface Match { name: string; score: number; cycle: number; oursCycle: number; view: number; yaw: number; flip: boolean; phase: number }

/** Каждая часть тела весит тем больше, чем сильнее она работает у нас или у живого: иначе лишнее или пропущенное движение не видно. */
const work = (f: LimbFrame, k: number) => {
  const dot = (f.x[k]! * IDLE.x[k]! + f.y[k]! * IDLE.y[k]!) * Math.sqrt(Math.max(0, 1 - f.z[k]! ** 2) * (1 - IDLE.z[k]! ** 2)) + f.z[k]! * IDLE.z[k]!
  return Math.min(1, (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI / 45)
}

/** Период живого движения: самый короткий сдвиг, при котором запись почти совпадает сама с собой. */
export function periodOf(s: LimbSeries, t0: number, t1: number): number {
  const far = (lag: number) => {
    let sum = 0, w = 0
    for (let t = t0; t + lag < t1; t += 0.05) {
      const a = s.at(t), b = s.at(t + lag)
      for (let k = 0; k < LIMB_COUNT; k++) {
        const c = Math.min(a.c[k]!, b.c[k]!) * LIMB_WEIGHT[k]!
        const dot = (a.x[k]! * b.x[k]! + a.y[k]! * b.y[k]!) * Math.sqrt(Math.max(0, (1 - a.z[k]! ** 2) * (1 - b.z[k]! ** 2))) + a.z[k]! * b.z[k]!
        sum += c * Math.acos(Math.max(-1, Math.min(1, dot))); w += c
      }
    }
    return sum / (w || 1)
  }
  const lags: number[] = []
  for (let lag = 0.4; lag < Math.min(4.5, (t1 - t0) * 0.6); lag += 0.02) lags.push(lag)
  const d = lags.map(far), low = Math.min(...d), high = Math.max(...d)
  const i = d.findIndex((v, n) => n > 0 && v <= d[n - 1]! && v <= (d[n + 1] ?? Infinity) && v < low + 0.2 * (high - low))
  if (i >= 0) return lags[i]!
  // Чёткого повтора нет: самый короткий сдвиг похож всегда, но это не период. Берётся лучшая из впадин.
  const dips = d.flatMap((v, n) => (n > 0 && n < d.length - 1 && v <= d[n - 1]! && v <= d[n + 1]! ? [n] : []))
  return lags[dips.sort((a, b) => d[a]! - d[b]!)[0] ?? d.indexOf(low)]!
}

/** У нас круг часто состоит из двух сторон, у живого может быть одна: поэтому подходит и половина, и два периода. */
export function compare(o: Ours, s: LimbSeries, t0: number, t1: number, period: number): Match {
  let best: Match = { name: o.name, score: -9, cycle: 0, oursCycle: o.beat * 4, view: 0, yaw: 0, flip: false, phase: 0 }
  for (const cycle of [0.5, 1, 2].flatMap((n) => [0.95, 0.975, 1, 1.025, 1.05].map((q) => n * q * period))) {
    if (cycle < 0.7 || cycle > t1 - t0) continue
    const live = Array.from({ length: Math.floor(((t1 - t0) / cycle) * STEPS) }, (_, n) => s.at(t0 + (n * cycle) / STEPS))
    const mine = live.map((f) => LIMBS.map((_, k) => work(f, k)))
    o.views.forEach((view, y) => {
      const base = view.map((r) => LIMBS.map((_, k) => limbSim(RULE, IDLE, r, k))), busy = view.map((r) => LIMBS.map((_, k) => work(r, k)))
      for (let phase = 0; phase < STEPS; phase++) {
        let got = 0, idle = 0, sum = 0
        for (let n = 0; n < live.length; n += 2) {
          const i = (n + phase) % STEPS, r = view[i]!, f = live[n]!
          for (let k = 0; k < LIMB_COUNT; k++) {
            if (!f.c[k]) continue
            const w = LIMB_WEIGHT[k]! * Math.max(0.12, busy[i]![k]!, mine[n]![k]!) * f.c[k]!
            got += w * limbSim(RULE, f, r, k); idle += w * base[i]![k]!; sum += w
          }
        }
        const score = sum ? (got - idle) / Math.max(0.15 * sum, sum - idle) : -9
        if (score > best.score) best = { ...best, score, cycle, view: y, ...VIEWS[y]!, phase: phase / STEPS }
      }
    })
  }
  return best
}

/** Размах: на сколько градусов часть тела уходит в сторону от своего среднего положения, у нас и у живого. */
export function limbReport(o: Ours, s: LimbSeries, t0: number, t1: number, m: Match) {
  const view = o.views[m.view]!, n = Math.floor(((t1 - t0) / m.cycle) * STEPS)
  const live = Array.from({ length: n }, (_, i) => s.at(t0 + (i * m.cycle) / STEPS)), mine = live.map((_, i) => view[(i + Math.round(m.phase * STEPS)) % STEPS]!)
  const vec = (f: LimbFrame, k: number) => { const q = Math.sqrt(Math.max(0, 1 - f.z[k]! ** 2)); return new Vector3(f.x[k]! * q, f.y[k]! * q, f.z[k]!) }
  const deg = (a: Vector3, b: Vector3) => (a.angleTo(b) * 180) / Math.PI
  const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN)
  return Object.fromEntries(LIMBS.map((limb, k) => {
    const on = live.flatMap((f, i) => (f.c[k]! > 0 ? [i] : []))
    const A = on.map((i) => vec(live[i]!, k)), B = on.map((i) => vec(mine[i]!, k))
    const swing = (v: Vector3[]) => { const c = v.reduce((a, b) => a.add(b), new Vector3()).normalize(); return mean(v.map((q) => deg(q, c))) }
    return [limb, { seen: on.length / n, off: mean(A.map((a, i) => deg(a, B[i]!))), live: swing(A), ours: swing(B) }]
  }))
}

/** Кадры для сравнения глазами: время на видео и то, что в этот миг показывает наш танцор. */
export const pairs = (o: Ours, t0: number, m: Match, n = 6) => Array.from({ length: n }, (_, i) => {
  const b = ((i / n + m.phase) % 1) * 4
  return { t: t0 + (i * m.cycle) / n, dance: o.dance, beat: o.start + (b > 3 ? b - 4 : b), flip: m.flip, yaw: m.yaw }
})

/** Сходство двух живых людей на одном видео: выше этого наши движения вряд ли поднимутся. */
export function people(a: LimbSeries, b: LimbSeries, t0: number, t1: number): number {
  let best = -9
  for (let lag = -0.3; lag <= 0.3; lag += 0.04) {
    let got = 0, idle = 0, sum = 0
    for (let t = t0 + 0.3; t < t1 - 0.3; t += 0.05) {
      const r = a.at(t), f = b.at(t + lag)
      for (let k = 0; k < LIMB_COUNT; k++) {
        const w = LIMB_WEIGHT[k]! * Math.max(0.12, work(r, k), work(f, k)) * Math.min(f.c[k]!, r.c[k]!)
        got += w * limbSim(RULE, f, r, k); idle += w * limbSim(RULE, IDLE, r, k); sum += w
      }
    }
    if (sum) best = Math.max(best, (got - idle) / Math.max(0.15 * sum, sum - idle))
  }
  return best
}
