// Общее для всех танцев: ключевые позы, сборка программы и поза на любой доле.
import { lerpPose, type ArmPose, type Dir, type FootPose, type PoseSpec } from './rig'

export const BEATS_PER_BAR = 4

export type Level = 'easy' | 'medium' | 'hard'
/** Как тело приходит в позу: swing мягко, hit резко с отдачей, flow без остановок, hop прыжком. */
export type How = 'swing' | 'hit' | 'flow' | 'hop'
export interface Key {
  beat: number
  pose: PoseSpec
  how: How
  /** Сколько долей до счёта занимает само движение. */
  takes: number
}
/** Кач: что тело делает на каждую долю само по себе, поверх поз. Метры и градусы. */
export interface Groove { bounce: number; rock: number; nod: number; shrug: number }
export interface Move {
  name: string
  start: number
  beats: number
  groove: Groove
  /** Сколько раз движение повторяется за этот отрезок: на сложном уровне бывает дважды. */
  times: number
}
export interface Dance {
  /** Песня и уровень: под этим ключом хранятся рекорды. */
  id: string
  level: Level
  /** Длина доли в секундах. */
  beat: number
  keys: Key[]
  moves: Move[]
  /** Длина в долях. */
  beats: number
  /** Самый короткий промежуток между позами, в долях. */
  tightest: number
  /** Движения, которые в этом темпе потеряли часть поз. В готовом танце таких быть не должно. */
  lost: string[]
}

export const arm = (ua: number, fa: number, uaF = 4, faF = 10): ArmPose => ({ ua: [ua, uaF], fa: [fa, faF] })
export const foot = (x: number, y = 0, z = 0, yaw = 14): FootPose => ({ x, y, z, yaw })

const DOWN = arm(13, 9, 2, 14)
export const ON_HIP = arm(52, -48, -6, 12)

export const STAND: PoseSpec = {
  hipX: 0, hipZ: 0, turn: 0, drop: 0.02, hipRoll: 0, hipYaw: 0,
  spineRoll: 0, spinePitch: 2, spineYaw: 0, shrug: 0,
  headRoll: 0, headPitch: 0, headYaw: 0,
  armL: DOWN, armR: DOWN,
  footL: foot(-0.13), footR: foot(0.13),
}

export const pose = (p: Partial<PoseSpec>): PoseSpec => ({ ...STAND, ...p })
export const feet = (w: number, y = 0) => ({ footL: foot(-w, y), footR: foot(w, y) })

/** Движение на один такт: позы и доли, на которые они приходятся. */
export type Seq = readonly (readonly [beat: number, pose: PoseSpec, how?: How])[]
/** Своя манера качаться нужна движениям, которые выбиваются из песни: робот, например, не качается. */
export type Program = readonly (readonly [name: string, seq: Seq, groove?: Groove, times?: number])[]

/** Каждое движение идёт столько раз подряд, потом начинается следующее. */
export const REPEATS = 2
export const again = (name: string, seq: Seq, groove?: Groove): Program => Array.from({ length: REPEATS }, () => [name, seq, groove] as const)
/** Столько же повторов, но вдвое быстрее: два на такт. */
export const quick = (name: string, seq: Seq, groove?: Groove): Program => {
  const twice: Seq = [0, 2].flatMap((from) => seq.map(([b, p, how]) => [from + b / 2, p, how] as const))
  return Array.from({ length: REPEATS / 2 }, () => [`${name}, быстро`, twice, groove, 2] as const)
}
/** То же место в танце, но в стороне от середины: dx метров вправо, dz ближе к зрителю. */
export const shifted = (p: PoseSpec, dx: number, dz = 0): PoseSpec => {
  const go = (f: FootPose): FootPose => ({ ...f, x: f.x + dx, z: f.z + dz })
  return { ...p, hipX: p.hipX + dx, hipZ: p.hipZ + dz, footL: go(p.footL), footR: go(p.footR) }
}

/** Быстрее человек руку не перебросит, да и камера её смажет. Градусы в секунду. */
const TOO_FAST = 480
/** Путь кости в градусах. Чем сильнее рука смотрит на зрителя, тем меньше значит угол во фронтальной плоскости. */
const sweep = (a: Dir, b: Dir) => Math.hypot((a[0] - b[0]) * Math.cos((Math.min(Math.abs(a[1]), Math.abs(b[1])) * Math.PI) / 180), a[1] - b[1])
const swing = (a: PoseSpec, b: PoseSpec) =>
  Math.max(...(['armL', 'armR'] as const).flatMap((s) => (['ua', 'fa'] as const).map((k) => sweep(a[s][k], b[s][k]))))

/** Позы на полудолях, к которым или от которых не успеть в этом темпе, пропускаются. */
function reachable(keys: Key[], beat: number): Key[] {
  const out: Key[] = []
  keys.forEach((k, i) => {
    const before = out.at(-1), after = keys[i + 1]
    const quick = (a: Key, b: Key) => swing(a.pose, b.pose) / ((b.beat - a.beat) * beat) > TOO_FAST
    if (k.beat % 1 !== 0 && ((before && quick(before, k)) || (after && quick(k, after)))) return
    out.push(k)
  })
  return out
}

const ARMS = ['armL', 'armR'] as const, BONES = ['ua', 'fa'] as const
/** Угол в пределах одного оборота. */
const plain = (a: number) => a - 360 * Math.floor((a + 140) / 360)

/** Рука может пройти полный круг: тогда углы следующих движений отсчитываются от нового оборота, и рука не раскручивается назад.
 *  Предплечье, которому пришлось бы описать больше полукруга, идёт короткой дорогой. */
function unwind(keys: Key[], starts: Set<number>): Key[] {
  const turn = { armL: { ua: 0, fa: 0 }, armR: { ua: 0, fa: 0 } }
  let last: PoseSpec | undefined
  return keys.map((k) => {
    if (last && starts.has(k.beat)) for (const s of ARMS) for (const b of BONES) turn[s][b] = last[s][b][0] - plain(last[s][b][0])
    if (last) for (const s of ARMS) {
      const far = k.pose[s].fa[0] + turn[s].fa - last[s].fa[0]
      if (Math.abs(far) > 200) turn[s].fa -= 360 * Math.sign(far)
    }
    const bone = (s: (typeof ARMS)[number], b: (typeof BONES)[number]) => [k.pose[s][b][0] + turn[s][b], k.pose[s][b][1]] as const
    const turned = ARMS.some((s) => BONES.some((b) => turn[s][b] !== 0))
    const pose = turned ? { ...k.pose, armL: { ua: bone('armL', 'ua'), fa: bone('armL', 'fa') }, armR: { ua: bone('armR', 'ua'), fa: bone('armR', 'fa') } } : k.pose
    last = pose
    return turned ? { ...k, pose } : k
  })
}

/** Длительность движения в долях, если до счёта gap долей. */
const SPAN: Record<How, (gap: number) => number> = {
  swing: (gap) => Math.min(gap * 0.86, 0.95),
  hit: (gap) => Math.min(gap * 0.7, 0.5),
  flow: (gap) => Math.min(gap, 2),
  hop: (gap) => Math.min(gap * 0.8, 0.7),
}
/** Даже резкий удар должен успеть разглядеть и повторить человек: градусы в секунду. */
const SNAP = 540
const takes = (prev: Key | undefined, k: Key, beat: number) => {
  const gap = prev ? k.beat - prev.beat : 2
  return Math.min(gap * 0.95, Math.max(SPAN[k.how](gap), swing(prev?.pose ?? STAND, k.pose) / SNAP / beat))
}

const LIGHT: Groove = { bounce: 0.022, rock: 0, nod: 0, shrug: 0 }

export function build(id: string, level: Level, beat: number, program: Program, style: Groove = LIGHT): Dance {
  const all: Key[] = []
  const moves: Move[] = []
  program.forEach(([name, seq, groove = style, times = 1], bar) => {
    const start = bar * BEATS_PER_BAR
    moves.push({ name, start, beats: BEATS_PER_BAR, groove, times })
    for (const [b, p, how = 'swing'] of seq) all.push({ beat: start + b, pose: p, how, takes: 0 })
  })
  const kept = reachable(unwind(all, new Set(moves.map((m) => m.start))), beat)
  const keys = kept.map((k, i) => ({ ...k, takes: takes(kept[i - 1], k, beat) }))
  const tightest = Math.min(...keys.slice(1).map((k, i) => k.beat - keys[i]!.beat))
  const lost = moves.filter((m, i) => keys.filter((k) => k.beat >= m.start && k.beat < m.start + m.beats).length < program[i]![1].length).map((m) => m.name)
  return { id, level, beat, keys, moves, beats: program.length * BEATS_PER_BAR, tightest, lost }
}

/** Для лёгкого уровня: шаги уже, колени ниже. */
const gentle = (p: PoseSpec): PoseSpec => {
  const ease = (f: FootPose, home: number): FootPose => ({ x: home + (f.x - home) * 0.7, y: f.y * 0.7, z: f.z * 0.7, yaw: f.yaw })
  return { ...p, hipZ: p.hipZ * 0.7, turn: p.turn * 0.8, drop: p.drop * 0.75, footL: ease(p.footL, -0.13), footR: ease(p.footR, 0.13) }
}

/** Насколько позы разные: самый большой поворот руки или шаг (10 см за 15 градусов). */
const apart = (a: PoseSpec, b: PoseSpec) =>
  Math.max(swing(a, b), 150 * Math.max(...(['footL', 'footR'] as const).map((k) => Math.hypot(a[k].x - b[k].x, a[k].z - b[k].z))))

/** Насколько руки в позе ушли от стойки, градусы. */
const reach = (p: PoseSpec) => (['armL', 'armR'] as const).reduce((n, s) => n + sweep(p[s].ua, STAND[s].ua) + sweep(p[s].fa, STAND[s].fa), 0)

/** Лёгкий уровень: те же движения вдвое медленнее, поза держится две доли, прыжков нет. */
export function halfTime(program: Program): Program {
  return program.map(([name, seq, groove]) => {
    const on = seq.filter(([b]) => b % 1 === 0)
    // Из пар «раз и три» и «два и четыре» берётся та, где руки дальше уходят от стойки: её легче повторить.
    const grand = (from: number) => on.filter(([b]) => b % 2 === from).reduce((n, [, p]) => n + reach(p), 0) / Math.max(1, on.filter(([b]) => b % 2 === from).length)
    const first = (on.length === 4 && grand(1) > grand(0) * 1.1 ? on[1] : on[0])!
    // Если позы в паре одинаковые, вместо второй берётся соседняя.
    const second = on.find(([b, p]) => b >= first[0] + 2 && apart(first[1], p) > 40) ?? on[first[0] + 1] ?? on[0]
    const ease = (how?: How) => (how === 'hop' ? 'swing' : how)
    return [name, [[0, gentle(first[1]), ease(first[2])], ...(second ? [[2, gentle(second[1]), ease(second[2])] as const] : [])], groove] as const
  })
}

/** Что танцуют на этой доле: который повтор из скольких и что будет дальше. */
export function repeatAt({ moves }: Dance, beat: number) {
  const at = moves.findIndex((m) => beat >= m.start && beat < m.start + m.beats)
  const now = moves[at]
  if (!now) return null
  let first = at, end = at
  while (moves[first - 1]?.name === now.name) first--
  while (moves[end]?.name === now.name) end++
  const turn = now.beats / now.times
  return {
    name: now.name,
    nth: Math.floor((beat - moves[first]!.start) / turn) + 1,
    of: Math.round((moves[end - 1]!.start + now.beats - moves[first]!.start) / turn),
    next: moves[end]?.name ?? '',
  }
}

/** Калибровка: руки вверх на счёт 1, вниз на счёт 3. Первый повтор разминочный. */
export const CALIBRATION_REPS = 7
export const CALIBRATION: Dance = build('calibration', 'medium', 0.5, Array.from({ length: CALIBRATION_REPS }, () => [
  'Руки',
  [
    [0, pose({ armL: arm(150, 156), armR: arm(150, 156), ...feet(0.16), drop: 0.02 })],
    [2, pose({ armL: arm(16, 12), armR: arm(16, 12), ...feet(0.16), drop: 0.05 })],
  ],
] as const))

const smooth = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
const unit = (u: number) => Math.max(0, Math.min(1, u))
const HOP = 0.13

/** Поза prev; после резкого удара тело ещё чуть отдаёт. */
function settle(keys: Key[], i: number, beat: number): PoseSpec {
  const k = keys[i]!, before = keys[i - 1]
  const since = beat - k.beat
  if (k.how !== 'hit' || !before || since > 1) return k.pose
  return lerpPose(before.pose, k.pose, 1 + 0.07 * Math.exp(-5 * since) * Math.sin(since * 10))
}

/** Манера качаться переходит от движения к движению за последнюю долю такта. */
function grooveAt({ moves }: Dance, beat: number): Groove {
  const i = Math.max(0, Math.min(moves.length - 1, Math.floor(beat / BEATS_PER_BAR)))
  const a = moves[i]!.groove, b = moves[i + 1]?.groove ?? a
  const u = a === b ? 0 : unit(beat - i * BEATS_PER_BAR - 3)
  const mix = (k: keyof Groove) => a[k] + (b[k] - a[k]) * u
  return { bounce: mix('bounce'), rock: mix('rock'), nod: mix('nod'), shrug: mix('shrug') }
}

/** Поза на заданной доле. Движение занимает конец промежутка и приходит в позу ровно на счёт. */
export function poseAt(dance: Dance, beat: number): PoseSpec {
  const { keys } = dance
  let i = 0
  while (i < keys.length && keys[i]!.beat <= beat) i++
  const from = i > 0 ? settle(keys, i - 1, beat) : STAND
  const since = i > 0 ? keys[i - 1]!.beat : keys[0]!.beat - 2
  const next = keys[i]
  let p = from, air = 0
  if (next) {
    const { how, takes: dur } = next
    const u = unit((beat - (next.beat - dur)) / dur)
    const ease = how === 'flow' ? (x: number) => 0.4 * x + 0.6 * smooth(x) : smooth
    // Плечо идёт первым, предплечье догоняет. Резкие удары приходят целиком.
    p = how === 'hit' ? lerpPose(from, next.pose, ease(u)) : lerpPose(from, next.pose, ease(u), ease(unit(u * 1.12)), ease(unit((u - 0.1) / 0.9)))
    if (how === 'hop') air = HOP * Math.min(1, next.beat - since) * 4 * u * (1 - u)
  }
  const active = beat < dance.beats ? 1 : Math.max(0, 1 - (beat - dance.beats))
  const g = grooveAt(dance, beat)
  // Тело проседает точно на счёт и поднимается между счётами.
  const down = 0.5 + 0.5 * Math.cos(beat * 2 * Math.PI), nod = 0.5 + 0.5 * Math.cos((beat - 0.08) * 2 * Math.PI)
  return {
    ...p,
    drop: p.drop + g.bounce * active * down - air,
    spinePitch: p.spinePitch + g.rock * active * (down - 0.4),
    headPitch: p.headPitch + g.nod * active * (nod - 0.4),
    shrug: p.shrug + g.shrug * active * (1 - down),
    ...(air > 0 ? { footL: { ...p.footL, y: p.footL.y + air }, footR: { ...p.footR, y: p.footR.y + air } } : {}),
  }
}
