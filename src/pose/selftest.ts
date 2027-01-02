import { POINT } from './protocol'

// Где на картинке models/selftest.jpg находятся точки тела: [номер точки, x, y].
const EXPECTED: readonly (readonly [number, number, number])[] = [
  [0, 0.447, 0.275], [11, 0.532, 0.338], [12, 0.345, 0.338], [13, 0.641, 0.409], [14, 0.26, 0.278], [15, 0.565, 0.48], [16, 0.19, 0.197],
  [23, 0.524, 0.551], [24, 0.416, 0.558], [25, 0.6, 0.7], [26, 0.36, 0.696], [27, 0.625, 0.853], [28, 0.384, 0.852],
]

/** points: 33 точки по POINT чисел, первые два x и y. Допуск широкий: нужна не точность, а здравый смысл. */
export function passesSelfTest(points: Float32Array | null): boolean {
  if (!points) return false
  const errors = EXPECTED.map(([i, x, y]) => Math.hypot(points[i * POINT]! - x, points[i * POINT + 1]! - y))
  return errors.every((e) => e < 0.12) && errors.reduce((a, e) => a + e, 0) / errors.length < 0.05
}
