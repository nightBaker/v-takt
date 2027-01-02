// Синтетические игроки: танцуют по эталону с заданной задержкой, шумом и другим телом.
import { poseAt, type Dance } from '../src/dance/choreo'
import { mirrorPose, type PoseSpec } from '../src/dance/rig'
import { LIMB_COUNT, newFrame, poseToLimbs, setLimb, type LimbFrame } from '../src/score/limbs'
import { LimbSeries } from '../src/score/series'

export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())

export interface Bot {
  delay?: number
  /** Угловой шум распознавания, градусы. */
  noise?: number
  /** Постоянная ошибка исполнения каждой части тела, градусы. */
  sloppy?: number
  fps?: number
  drop?: number
  mirrored?: boolean
  pose?: (beat: number) => PoseSpec
  hide?: number[]
  /** Человеческая неровность: разброс попадания от доли к доле, секунды. */
  wobble?: number
  seed?: number
}

export function play(dance: Dance, bot: Bot = {}): LimbSeries {
  const { delay = 0, noise = 3, sloppy = 0, fps = 30, drop = 0, mirrored, hide = [], wobble = 0, seed = 1 } = bot
  const r = rng(seed)
  const bias = Array.from({ length: LIMB_COUNT }, () => gauss(r) * sloppy)
  const wob = Array.from({ length: dance.beats + 8 }, () => gauss(r) * wobble)
  const s = new LimbSeries()
  for (let t = -1.5; t < dance.beats * dance.beat + 1.5 + delay; t += 1 / fps) {
    if (r() < drop) continue
    const b0 = (t - delay) / dance.beat
    const i = Math.max(0, Math.floor(b0) + 3), u = b0 - Math.floor(b0)
    const w = (wob[i] ?? 0) * (1 - u) + (wob[i + 1] ?? 0) * u
    const beat = b0 - w / dance.beat
    let p = bot.pose ? bot.pose(beat) : poseAt(dance, beat)
    if (mirrored) p = mirrorPose(p)
    s.push(t + r() * 0.004, jitter(poseToLimbs(p), r, noise, bias, hide))
  }
  return s
}

function jitter(f: LimbFrame, r: () => number, noise: number, bias: number[], hide: number[]): LimbFrame {
  const o = newFrame()
  for (let k = 0; k < LIMB_COUNT; k++) {
    const a = Math.atan2(f.y[k]!, f.x[k]!) + ((gauss(r) * noise + bias[k]!) * Math.PI) / 180
    // Глубину камера видит втрое хуже, чем направление на экране.
    const tilt = Math.asin(Math.max(-1, Math.min(1, f.z[k]!))) + (gauss(r) * 3 * noise * Math.PI) / 180
    setLimb(o, k, Math.cos(a), Math.sin(a), Math.sin(tilt), hide.includes(k) ? 0 : 1)
  }
  return o
}
