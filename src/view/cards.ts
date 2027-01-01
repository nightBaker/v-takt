// Лента будущих движений: силуэты едут к отметке и приходят на неё ровно в свою долю.
import type { Dance } from '../dance/choreo'
import { solveJoints, type PoseSpec } from '../dance/rig'

const INK = [43, 13, 18], PAPER = [255, 240, 220]
/** Смешанный цвет вместо прозрачности: иначе на стыках линий видны наложения. */
const ink = (a: number) => `rgb(${INK.map((v, i) => Math.round(PAPER[i]! + (v - PAPER[i]!) * a)).join()})`
const cache = new Map<PoseSpec, Path2D>()

/** Силуэт в метрах: x вправо, y вниз, ноль у пола. */
function silhouette(p: PoseSpec): Path2D {
  let path = cache.get(p)
  if (path) return path
  const j = solveJoints(p)
  path = new Path2D()
  const line = (...pts: { x: number; y: number }[]) => pts.forEach((q, i) => (i ? path!.lineTo(q.x, -q.y) : path!.moveTo(q.x, -q.y)))
  line(j.haL, j.elL, j.shL, j.shR, j.elR, j.haR)
  line(j.anL, j.knL, j.hiL, j.hiR, j.knR, j.anR)
  cache.set(p, path)
  return path
}

export function drawFigure(g: CanvasRenderingContext2D, p: PoseSpec, cx: number, floor: number, scale: number, color: string) {
  const j = solveJoints(p)
  g.save()
  g.translate(cx, floor)
  g.scale(scale, scale)
  g.lineCap = g.lineJoin = 'round'
  g.lineWidth = 0.135
  g.strokeStyle = g.fillStyle = color
  g.stroke(silhouette(p))
  g.beginPath()
  for (const q of [j.shL, j.shR, j.hiR, j.hiL]) g.lineTo(q.x, -q.y)
  g.closePath()
  g.fill()
  g.stroke()
  // Рука перед грудью обводится светлым, иначе она сливается с телом.
  for (const [el, ha, near, far] of [[j.elL, j.haL, j.shL, j.shR], [j.elR, j.haR, j.shR, j.shL]] as const) {
    const across = (ha.x - near.x) / (far.x - near.x)
    if (across < 0.1 || across > 1.15 || ha.y > near.y + 0.05 || ha.y < j.hiL.y) continue
    const seg = () => { g.beginPath(); g.moveTo(el.x, -el.y); g.lineTo(ha.x, -ha.y); g.stroke() }
    g.strokeStyle = '#fff0dc'
    g.lineWidth = 0.17
    seg()
    g.strokeStyle = color
    g.lineWidth = 0.1
    seg()
  }
  g.beginPath()
  g.arc(j.head.x, -j.head.y - 0.03, 0.125, 0, 7)
  g.fill()
  g.restore()
}

export class Cards {
  private g: CanvasRenderingContext2D
  constructor(private canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')! }

  draw(beat: number, dance: Dance) {
    const { canvas, g } = this
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    g.fillStyle = '#fff0dc'
    g.fillRect(0, 0, w, h)
    const figure = Math.max(h * 0.86, w / 8.5)
    // Чем чаще позы, тем шире лента: силуэты не должны налезать друг на друга.
    const step = figure * (dance.tightest < 1 ? 1.55 : dance.tightest > 1 ? 0.62 : 1)
    const hit = Math.max(figure * 0.62, w * 0.17)
    // Отметка «сейчас»
    const pulse = Math.max(0, 1 - (beat - Math.floor(beat)) * 2.5)
    g.fillStyle = '#ffb3c1'
    g.fillRect(hit - figure * 0.5, 0, figure, h)
    g.fillStyle = '#ef4a2f'
    g.fillRect(hit - figure * 0.5, h - 8, figure, 8)
    g.fillRect(hit - figure * 0.5, 0, figure, 4 + 6 * pulse)
    // Доли
    g.fillStyle = '#e3c9ac'
    for (let b = Math.ceil(beat); b < beat + w / step + 1; b++) g.fillRect(hit + (b - beat) * step - 1.5, h - 8, 3, 8)
    const scale = (h * 0.8) / 2.02
    for (const k of dance.keys) {
      const d = k.beat - beat
      if (d < -0.9 || d > w / step) continue
      const x = d < 0 ? hit : hit + d * step
      if (d < -0.45) continue
      const strength = Math.max(0.15, Math.min(1, 1.1 - (0.85 * d * step) / w))
      const on = Math.abs(d) < 0.22
      drawFigure(g, k.pose, x, h * 0.93, scale * (on ? 1.06 : k.beat % 1 ? 0.8 : 1), on || d < 0 ? '#c9321c' : ink(strength))
    }
  }
}
