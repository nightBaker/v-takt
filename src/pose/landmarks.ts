// Перевод точек тела из MediaPipe в общий язык направлений (score/limbs).
import { LIMB_COUNT, newFrame, setLimb, type LimbFrame } from '../score/limbs'
import { POINT } from './protocol'

/** v: видимость, solid: та же точка в метрах, Z к камере. */
export interface Point { x: number; y: number; v: number; solid: readonly [number, number, number] }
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
  [[P.shL], [P.shR]],
]

const mid = (b: Body, ids: readonly number[]): Point => {
  let x = 0, y = 0, v = 1
  const solid: [number, number, number] = [0, 0, 0]
  for (const i of ids) {
    const p = b[i]!
    x += p.x / ids.length
    y += p.y / ids.length
    p.solid.forEach((q, n) => (solid[n]! += q / ids.length))
    v = Math.min(v, p.v)
  }
  return { x, y, v, solid }
}

/** Длина частей тела в долях корпуса, если они видны во всю длину: плечо, предплечье, бедро, голень. */
const USUAL = [0.58, 0.51, 0.82, 0.81] as const
const SIZE_OF = [-1, 0, 1, 0, 1, 2, 3, 2, 3, -1] as const
/** У людей пропорции отличаются примерно настолько, остальное уже ошибка или одежда. */
const SPREAD = 0.14
/** Сколько в глубине от объёмной модели распознавания; остальное от того, насколько часть тела укоротилась на картинке. */
const MODEL_SHARE = 0.3

/** Переводит точки одного игрока в направления и по ходу дела уточняет его пропорции. */
export class Reader {
  private full: number[] = [...USUAL]

  limbs(b: Body): LimbFrame {
    const f = newFrame()
    const hips = mid(b, [P.hiL, P.hiR]), chest = mid(b, [P.shL, P.shR])
    const torso = Math.hypot(chest.x - hips.x, chest.y - hips.y)
    for (let k = 0; k < LIMB_COUNT; k++) {
      const [from, to] = PAIRS[k]!
      const a = mid(b, from), c = mid(b, to)
      const dx = c.x - a.x, dy = c.y - a.y, len = Math.hypot(dx, dy)
      if (Math.min(a.v, c.v) < SEEN || torso < 1e-5) continue
      const [X, Y, Z] = [0, 1, 2].map((n) => c.solid[n]! - a.solid[n]!) as [number, number, number]
      let z = Z / (Math.hypot(X, Y, Z) || 1)
      const size = SIZE_OF[k]!
      if (size >= 0) {
        const part = len / torso
        this.learn(size, part)
        // Знак глубины знает только модель, а величину точнее показывает укорочение.
        const flat = Math.min(1, part / this.full[size]!)
        z = Math.sign(z) * (MODEL_SHARE * Math.abs(z) + (1 - MODEL_SHARE) * Math.sqrt(1 - flat * flat))
      }
      setLimb(f, k, dx, dy, z, 1)
    }
    return f
  }

  /** Полная длина: её превышает один кадр из десяти. Так случайные выбросы на неё не влияют. */
  private learn(size: number, part: number) {
    const usual = USUAL[size]!
    if (part > usual * 1.5) return
    const next = this.full[size]! + usual * 0.0015 * (part > this.full[size]! ? 9 : -1)
    this.full[size] = Math.max(usual * (1 - SPREAD), Math.min(usual * (1 + SPREAD), next))
  }
}

/** Точки из распознавания в координаты кадра. x0, x1: какую часть ширины кадра видело распознавание. Картинка зеркальная. */
export const unpack = (pts: Float32Array, { x0, x1 }: { x0: number; x1: number }, aspect: number): Body =>
  Array.from({ length: pts.length / POINT }, (_, i) => {
    const at = (n: number) => pts[i * POINT + n]!
    return { x: (1 - (x0 + at(0) * (x1 - x0))) * aspect, y: at(1), v: at(2), solid: [-at(3), at(4), at(5)] }
  })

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
