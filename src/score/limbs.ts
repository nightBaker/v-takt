// Общий язык танцора и игрока: девять направлений частей тела на плоскости экрана.
// Углы не зависят от роста, места в кадре и расстояния до камеры.
import { STAND, poseAt, type Dance } from '../dance/choreo'
import { solveJoints, type Joints, type PoseSpec } from '../dance/rig'
import { RULES, type Rules } from './rules'

export const LIMBS = ['torso', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'thR', 'shR'] as const
export type Limb = (typeof LIMBS)[number]
export const LIMB_COUNT = LIMBS.length
/** Насколько часть тела важна сама по себе. */
export const LIMB_WEIGHT = [0.6, 1.1, 1.2, 1.1, 1.2, 0.8, 0.6, 0.8, 0.6] as const
/** Если ноги не помещаются в кадр, у всех игроков оцениваются только руки. */
export const inMode = (k: number, mode: 'full' | 'upper') => mode === 'full' || (k >= 1 && k <= 4)

/** Кадр: для каждой части тела единичный вектор (x вправо, y вниз) и доверие 0..1. */
export interface LimbFrame {
  x: Float32Array
  y: Float32Array
  c: Float32Array
}

export const newFrame = (): LimbFrame => ({
  x: new Float32Array(LIMB_COUNT),
  y: new Float32Array(LIMB_COUNT),
  c: new Float32Array(LIMB_COUNT),
})

export function jointsToLimbs(j: Joints): LimbFrame {
  const f = newFrame()
  const mid = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => ({
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2,
  })
  const pairs = [
    [mid(j.hiL, j.hiR), mid(j.shL, j.shR)],
    [j.shL, j.elL], [j.elL, j.wrL], [j.shR, j.elR], [j.elR, j.wrR],
    [j.hiL, j.knL], [j.knL, j.anL], [j.hiR, j.knR], [j.knR, j.anR],
  ] as const
  pairs.forEach(([a, b], k) => {
    const dx = b.x - a.x, dy = -(b.y - a.y), dz = b.z - a.z
    const flat = Math.hypot(dx, dy)
    f.x[k] = dx / (flat || 1)
    f.y[k] = dy / (flat || 1)
    // Часть тела, направленная на зрителя, почти не видна как направление: доверяем ей меньше.
    const seen = flat / Math.hypot(flat, dz)
    f.c[k] = Math.max(0, Math.min(1, (seen - 0.35) / 0.4))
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
