// Общий язык танцора и игрока: направления частей тела. Каждое состоит из направления на экране
// и глубины: насколько часть тела смотрит к зрителю или от него.
// Углы не зависят от роста, места в кадре и расстояния до камеры.
import { STAND, poseAt, type Dance } from '../dance/choreo'
import { BODY, solveJoints, type Joints, type PoseSpec } from '../dance/rig'
import { RULES, type Rules } from './rules'

export const LIMBS = ['torso', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'thR', 'shR', 'turn'] as const
export type Limb = (typeof LIMBS)[number]
export const LIMB_COUNT = LIMBS.length
/** Насколько часть тела важна сама по себе. turn: линия плеч, по ней виден разворот корпуса. */
export const LIMB_WEIGHT = [0.6, 1.1, 1.2, 1.1, 1.2, 0.8, 0.6, 0.8, 0.6, 0.5] as const
export const isArm = (k: number) => k >= 1 && k <= 4
/** Если ноги не помещаются в кадр, у всех игроков оцениваются только руки. */
export const inMode = (k: number, mode: 'full' | 'upper') => mode === 'full' || isArm(k)

/** Кадр: для каждой части тела единичный вектор на экране (x вправо, y вниз), глубина z и доверие c от 0 до 1.
 *  z: синус наклона к зрителю, от -1 (прямо от него) до 1 (прямо на него). У рук без знака: рука за спиной
 *  и рука перед собой для камеры почти одинаковы. */
export interface LimbFrame {
  x: Float32Array
  y: Float32Array
  z: Float32Array
  c: Float32Array
}

export const newFrame = (): LimbFrame => ({
  x: new Float32Array(LIMB_COUNT),
  y: new Float32Array(LIMB_COUNT),
  z: new Float32Array(LIMB_COUNT),
  c: new Float32Array(LIMB_COUNT),
})

/** dx, dy: направление на экране любой длины, z: синус наклона к зрителю. */
export function setLimb(f: LimbFrame, k: number, dx: number, dy: number, z: number, c: number) {
  const flat = Math.hypot(dx, dy)
  f.x[k] = flat > 1e-9 ? dx / flat : 0
  f.y[k] = flat > 1e-9 ? dy / flat : 1
  f.z[k] = isArm(k) ? Math.abs(z) : z
  f.c[k] = c
}

/** Сколько в глубине от объёмной модели распознавания; остальное от того, насколько часть тела укоротилась на картинке. */
const MODEL_SHARE = 0.15
/** model: синус наклона по объёмной модели, flat: видимая доля полной длины. Знак знает только модель, величину точнее показывает укорочение. */
export const depthOf = (model: number, flat: number) => Math.max(-1, Math.min(1, model / 0.12)) * (MODEL_SHARE * Math.abs(model) + (1 - MODEL_SHARE) * Math.sqrt(1 - Math.min(1, flat) ** 2))

/** Где обычно стоит камера игрока: высота и расстояние в метрах. Вблизи нога, выброшенная вперёд, видна ниже и крупнее. */
const EYE = { y: 0.95, z: 3.2 }
type Spot = { x: number; y: number; z: number }
const REST = BODY.spine - BODY.shoulderDrop + 0.03
const BONE = [0, BODY.upperArm, BODY.foreArm, BODY.upperArm, BODY.foreArm, BODY.thigh, BODY.shin, BODY.thigh, BODY.shin, 0]

/** Танцор глазами той же камеры, которая смотрит на игрока: так сравниваются одинаковые картинки. */
export function jointsToLimbs(j: Joints): LimbFrame {
  const f = newFrame()
  const mid = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 })
  const shown = (v: Spot) => { const near = EYE.z / (EYE.z - v.z); return { x: v.x * near, y: (EYE.y - v.y) * near } }
  const hips = mid(j.hiL, j.hiR), chest = mid(j.shL, j.shR), low = shown(hips), high = shown(chest)
  const torso = Math.hypot(high.x - low.x, high.y - low.y) / REST
  const pairs = [
    [hips, chest],
    [j.shL, j.elL], [j.elL, j.wrL], [j.shR, j.elR], [j.elR, j.wrR],
    [j.hiL, j.knL], [j.knL, j.anL], [j.hiR, j.knR], [j.knR, j.anR],
    [j.shL, j.shR],
  ] as const
  pairs.forEach(([a, b], k) => {
    const p = shown(a), q = shown(b), dx = q.x - p.x, dy = q.y - p.y
    const model = (b.z - a.z) / Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    setLimb(f, k, dx, dy, BONE[k] ? depthOf(model, Math.hypot(dx, dy) / torso / BONE[k]!) : model, 1)
  })
  return f
}

export const poseToLimbs = (p: PoseSpec) => jointsToLimbs(solveJoints(p))
export const IDLE = poseToLimbs(STAND)

export const REF_RATE = 60
/** Запас по краям, чтобы сдвигать эталон при поиске попадания в такт. */
export const REF_PAD = 1.5

export interface Reference { dance: Dance; frames: LimbFrame[]; seconds: number; rules: Rules }

export function buildReference(dance: Dance): Reference {
  const seconds = dance.beats * dance.beat
  const n = Math.ceil((seconds + 2 * REF_PAD) * REF_RATE) + 1
  const frames = Array.from({ length: n }, (_, i) => poseToLimbs(poseAt(dance, (i / REF_RATE - REF_PAD) / dance.beat)))
  return { dance, frames, seconds, rules: RULES[dance.level] }
}

export function refAt(ref: Reference, t: number): LimbFrame {
  const i = Math.round((t + REF_PAD) * REF_RATE)
  return ref.frames[Math.max(0, Math.min(ref.frames.length - 1, i))]!
}

let cached: Reference | undefined
/** Эталон считается один раз на танец. */
export const referenceOf = (dance: Dance) => (cached?.dance === dance ? cached : (cached = buildReference(dance)))
