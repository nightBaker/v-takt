// С какой стороны показывать танцора. Шаги, пинки и удары вперёд и назад спереди почти не видны,
// поэтому на таких движениях камера на экране плавно уходит вбок и возвращается.
import type { Dance } from '../dance/choreo'
import { solveJoints, type Joints, type PoseSpec } from '../dance/rig'

/** Дальше нельзя: игрок должен узнавать в танцоре своё отражение. Градусы. */
const SIDE = 30
/** Доли: камера приходит на место чуть раньше, чем начинается движение. */
const LEAD = 0.3, TRAVEL = 1.6

const ENDS = ['wrL', 'wrR', 'anL', 'anR', 'pelvis'] as const
const ease = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x) }

/** Какая часть хода рук, ног и тела идёт к зрителю и от него, а не вбок: от 0 до 1. */
export function depthShare(poses: readonly PoseSpec[]): number {
  const all: Joints[] = poses.map(solveJoints)
  let deep = 0, side = 0
  all.forEach((a, i) => {
    const b = all[(i + 1) % all.length]!
    for (const e of ENDS) { deep += Math.abs(a[e].z - b[e].z); side += Math.abs(a[e].x - b[e].x) }
  })
  return deep / (deep + side || 1)
}

const cache = new WeakMap<Dance, number[]>()
/** Угол камеры для каждого движения. Повторы показаны одинаково. Сторона меняется только после движения, снятого спереди:
 *  если перелетать с одного бока на другой, у игрока закружится голова. */
function plan(dance: Dance): number[] {
  let out = cache.get(dance)
  if (out) return out
  out = []
  let sign = -1, name: string | undefined
  const mean = (poses: readonly PoseSpec[]) => poses.reduce((n, p) => n + p.turn, 0) / poses.length
  for (const m of dance.moves) {
    if (m.name === name) { out.push(out.at(-1)!); continue }
    name = m.name
    const poses = dance.keys.filter((k) => k.beat >= m.start && k.beat < m.start + m.beats).map((k) => k.pose), share = depthShare(poses), turn = mean(poses)
    const side = SIDE * ease((share - 0.3) / 0.15)
    // Танцор всё движение стоит вполоборота, как в лунной походке: камера уходит за его плечо, и видно почти чистый профиль.
    if (side > 4 && !out.at(-1)) sign = Math.abs(turn) > 10 ? -Math.sign(turn) : -sign
    out.push(side > 4 ? sign * side : 0)
  }
  cache.set(dance, out)
  return out
}

/** С какой стороны видно движение, которое идёт на этой доле. Нужно ленте: силуэты там повёрнуты так же. */
export const sideOf = (dance: Dance, beat: number) => plan(dance)[dance.moves.findIndex((m) => beat >= m.start && beat < m.start + m.beats)] ?? 0

/** Угол камеры в градусах: плюс, когда она справа. */
export function angleAt(dance: Dance, beat: number): number {
  const angles = plan(dance)
  let at = 0
  dance.moves.forEach((m, i) => { at += ((angles[i] ?? 0) - (angles[i - 1] ?? 0)) * ease((beat - (m.start - LEAD - TRAVEL)) / TRAVEL) })
  return at * (1 - ease((beat - dance.beats) / 2))
}
