import { describe, expect, it } from 'vitest'
import type { Seq } from '../src/dance/choreo'
import * as lesson from '../src/dance/lesson'
import { BODY, solveJoints } from '../src/dance/rig'

const MOVES = Object.entries(lesson) as [string, Seq][]

describe.each(MOVES)('ноги в движении %s', (_, seq) => {
  it('достают туда, куда поставлены, и хотя бы одна стоит на полу под телом', () => {
    for (const [beat, p] of seq) {
      const j = solveJoints(p)
      for (const s of ['L', 'R'] as const) {
        const f = p[`foot${s}`], a = j[`an${s}`]
        expect(Math.hypot(a.x - f.x, a.y - BODY.ankle - f.y, a.z - f.z), `доля ${beat}, нога ${s}`).toBeLessThan(0.03)
      }
      // С пяткой до 7 см носок ещё на полу.
      const down = [p.footL, p.footR].filter((f) => f.y <= 0.07).map((f) => f.x)
      expect(down.length, `доля ${beat}: нет опоры`).toBeGreaterThan(0)
      expect(p.hipX, `доля ${beat}: падает влево`).toBeGreaterThan(Math.min(...down) - 0.15)
      expect(p.hipX, `доля ${beat}: падает вправо`).toBeLessThan(Math.max(...down) + 0.15)
    }
  })
  it('заметно работают: шаг, подъём или присед не меньше 15 см между соседними позами', () => {
    const go = seq.slice(1).map(([, p], i) => {
      const q = seq[i]![1]
      return Math.max(Math.abs(p.drop - q.drop), ...(['footL', 'footR'] as const).map((k) => Math.hypot(p[k].x - q[k].x, p[k].y - q[k].y)))
    })
    expect(Math.max(...go)).toBeGreaterThan(0.15)
  })
})
