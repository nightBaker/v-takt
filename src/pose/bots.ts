// Демонстрация без камеры: два нарисованных игрока с разными слабостями.
import { solveJoints, type PoseSpec } from '../dance/rig'
import { P, type Body } from './landmarks'
import type { PoseSource } from './source'

interface Habit { late: number; sloppy: number; scale: number }
/** Первый точен, но опаздывает. Второй попадает в такт, но небрежен. */
const HABITS: Habit[] = [{ late: 0.17, sloppy: 5, scale: 0.43 }, { late: 0.02, sloppy: 15, scale: 0.4 }]

export function jointsToBody(p: PoseSpec, cx: number, scale: number): Body {
  const j = solveJoints(p)
  const body: Body = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0, solid: [0, 0, 0] }))
  const put = (id: number, v: { x: number; y: number; z: number }) => { body[id] = { x: cx + v.x * scale, y: 0.93 - v.y * scale, v: 1, solid: [v.x, -v.y, v.z] } }
  put(P.nose, j.head)
  put(P.shL, j.shL); put(P.elL, j.elL); put(P.wrL, j.wrL)
  put(P.shR, j.shR); put(P.elR, j.elR); put(P.wrR, j.wrR)
  put(P.hiL, j.hiL); put(P.knL, j.knL); put(P.anL, j.anL)
  put(P.hiR, j.hiR); put(P.knR, j.knR); put(P.anR, j.anR)
  return body
}

const STEP = 33

export class BotSource implements PoseSource {
  readonly players = 2
  readonly aspect = 16 / 9
  readonly video = null
  readonly fps = 30
  onBody: PoseSource['onBody'] = () => {}
  private timer: ReturnType<typeof setInterval>

  /** poseNow: что танцор показывал в момент perfMs. */
  constructor(poseNow: (perfMs: number) => PoseSpec) {
    let last = performance.now()
    // Если страница задумалась, пропущенные кадры досчитываются.
    this.timer = setInterval(() => {
      for (const to = performance.now(); last + STEP <= to;) this.emit((last += STEP), poseNow)
    }, STEP)
  }

  private emit(now: number, poseNow: (perfMs: number) => PoseSpec) {
      HABITS.forEach((h, i) => {
        const p = poseNow(now - h.late * 1000)
        const err = (k: number) => h.sloppy * Math.sin(now / 700 + k * 2.1 + i)
        const arm = (a: PoseSpec['armL'], k: number) => ({
          ua: [a.ua[0] + err(k), a.ua[1]] as const, fa: [a.fa[0] + 1.6 * err(k + 1), a.fa[1]] as const,
        })
        this.onBody(i, now, jointsToBody({ ...p, armL: arm(p.armL, 0), armR: arm(p.armR, 2) }, this.aspect * (i ? 0.75 : 0.25), h.scale))
      })
  }
  stop() { clearInterval(this.timer) }
}
