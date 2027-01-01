// Зеркальный вид с камеры и скелет игрока поверх него.
import { P, type Body } from '../pose/landmarks'
import type { PoseSource } from '../pose/source'

const BONES: [number, number][] = [
  [P.shL, P.shR], [P.shL, P.elL], [P.elL, P.wrL], [P.shR, P.elR], [P.elR, P.wrR], [P.shL, P.hiL], [P.shR, P.hiR],
  [P.hiL, P.hiR], [P.hiL, P.knL], [P.knL, P.anL], [P.hiR, P.knR], [P.knR, P.anR],
]
export const PLAYER_COLOR = ['#1f45e6', '#ffc91a'] as const

/** Показать часть зеркального кадра [u0, u1] по ширине. fit: целиком, иначе с обрезкой. */
export function drawMirror(
  canvas: HTMLCanvasElement, source: PoseSource, u0: number, u1: number,
  bodies: { body: Body | null; color: string }[], fit: boolean,
) {
  const g = canvas.getContext('2d')!
  const ratio = Math.min(devicePixelRatio || 1, 1.5)
  const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.fillStyle = '#2b0d12'
  g.fillRect(0, 0, w, h)
  const a = source.aspect
  const zw = (u1 - u0) * a
  const whole = Math.min(w / zw, h)
  // Обрезаем лишь немного: игроку важно видеть себя целиком.
  const s = fit ? whole : Math.min(Math.max(w / zw, h), whole * 1.12)
  // Координаты дальше: метки в долях высоты кадра, как у Body.
  const ox = (w - zw * s) / 2 - u0 * a * s, oy = (h - s) / 2
  const v = source.video
  if (v && v.videoWidth) {
    g.save()
    g.translate(ox + a * s, oy)
    g.scale(-1, 1)
    g.drawImage(v, 0, 0, a * s, s)
    g.restore()
  }
  g.lineCap = 'round'
  const line = Math.max(4, s * 0.013)
  for (const { body, color } of bodies) {
    if (!body) continue
    if (!v) {
      // У нарисованных игроков нет изображения, поэтому голова рисуется отдельно.
      g.fillStyle = color
      g.beginPath()
      g.arc(ox + body[P.nose]!.x * s, oy + body[P.nose]!.y * s, s * 0.045, 0, 7)
      g.fill()
    }
    for (const pass of [0, 1]) {
      g.strokeStyle = pass ? color : '#fff'
      g.lineWidth = pass ? line : line * 1.9
      for (const [p, q] of BONES) {
        const x = body[p]!, y = body[q]!
        if (x.v < 0.5 || y.v < 0.5) continue
        g.beginPath()
        g.moveTo(ox + x.x * s, oy + x.y * s)
        g.lineTo(ox + y.x * s, oy + y.y * s)
        g.stroke()
      }
    }
  }
}
