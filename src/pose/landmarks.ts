// Перевод точек тела из MediaPipe в общий язык направлений (score/limbs).
import { LIMB_COUNT, newFrame, type LimbFrame } from '../score/limbs'

export interface Point { x: number; y: number; v: number }
/** 33 точки в координатах полного кадра камеры, уже отзеркаленного: x от 0 до aspect, y от 0 до 1. */
export type Body = Point[]

export const P = {
  nose: 0, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16,
  hiL: 23, hiR: 24, knL: 25, knR: 26, anL: 27, anR: 28,
} as const

/** Ниже этой уверенности точка считается невидимой. */
const SEEN = 0.5

// В зеркале левая рука игрока слева на экране, поэтому anatomical left = L.
const PAIRS: readonly (readonly [readonly number[], readonly number[]])[] = [
  [[P.hiL, P.hiR], [P.shL, P.shR]],
  [[P.shL], [P.elL]], [[P.elL], [P.wrL]], [[P.shR], [P.elR]], [[P.elR], [P.wrR]],
  [[P.hiL], [P.knL]], [[P.knL], [P.anL]], [[P.hiR], [P.knR]], [[P.knR], [P.anR]],
]

const mid = (b: Body, ids: readonly number[]): Point => {
  let x = 0, y = 0, v = 1
  for (const i of ids) {
    const p = b[i]!
    x += p.x / ids.length
    y += p.y / ids.length
    v = Math.min(v, p.v)
  }
  return { x, y, v }
}

export function bodyToLimbs(b: Body): LimbFrame {
  const f = newFrame()
  for (let k = 0; k < LIMB_COUNT; k++) {
    const [from, to] = PAIRS[k]!
    const a = mid(b, from), c = mid(b, to)
    const dx = c.x - a.x, dy = c.y - a.y
    const len = Math.hypot(dx, dy)
    if (len < 1e-5 || Math.min(a.v, c.v) < SEEN) continue
    f.x[k] = dx / len
    f.y[k] = dy / len
    f.c[k] = 1
  }
  return f
}

const inFrame = (p: Point, aspect: number) => p.v >= SEEN && p.x > 0.005 * aspect && p.x < 0.995 * aspect && p.y > 0.005 && p.y < 0.995
const allIn = (b: Body, ids: number[], aspect: number) => ids.every((i) => inFrame(b[i]!, aspect))

export type Placement = 'missing' | 'upper' | 'legs-hidden' | 'full'

/** Что видно камере: нужно, чтобы подсказать игроку, куда встать. */
export function placement(b: Body | null, aspect: number): Placement {
  if (!b || !allIn(b, [P.nose, P.shL, P.shR], aspect)) return 'missing'
  if (!allIn(b, [P.hiL, P.hiR], aspect)) return 'upper'
  return allIn(b, [P.knL, P.knR, P.anL, P.anR], aspect) ? 'full' : 'legs-hidden'
}

export const hipX = (b: Body) => (b[P.hiL]!.x + b[P.hiR]!.x) / 2

/** Обе кисти заметно выше головы: жест «ещё раз». */
export const handsUp = (b: Body) => {
  const top = b[P.nose]!.y - 0.4 * Math.abs(mid(b, [P.shL, P.shR]).y - b[P.nose]!.y)
  return b[P.wrL]!.v > SEEN && b[P.wrR]!.v > SEEN && b[P.wrL]!.y < top && b[P.wrR]!.y < top
}

/** Руки прямо в стороны: жест «следующий танец». */
export const armsWide = (b: Body) => {
  const torso = Math.abs(mid(b, [P.hiL, P.hiR]).y - mid(b, [P.shL, P.shR]).y)
  return ([[P.shL, P.elL, P.wrL], [P.shR, P.elR, P.wrR]] as const).every(([sh, el, wr]) =>
    b[wr]!.v > SEEN && Math.abs(b[wr]!.y - b[sh]!.y) < 0.35 * torso && Math.abs(b[el]!.y - b[sh]!.y) < 0.3 * torso && Math.abs(b[wr]!.x - b[sh]!.x) > 0.75 * torso)
}
