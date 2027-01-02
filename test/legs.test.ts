import { describe, expect, it } from 'vitest'
import type { Seq } from '../src/dance/choreo'
import * as jackson from '../src/dance/jackson'
import * as lesson from '../src/dance/lesson'
import { BODY, solveJoints } from '../src/dance/rig'

const MOVES = Object.entries({ ...lesson, ...jackson }) as [string, Seq][]

describe.each(MOVES)('ноги в движении %s', (_, seq) => {
  it('достают туда, куда поставлены, и хотя бы одна стоит на полу под телом', () => {
    for (const [beat, p] of seq) {
      // Ступни заданы относительно повёрнутого тела.
      const j = solveJoints({ ...p, turn: 0 })
      for (const s of ['L', 'R'] as const) {
        const f = p[`foot${s}`], a = j[`an${s}`]
        expect(Math.hypot(a.x - f.x, a.y - BODY.ankle - f.y, a.z - f.z), `доля ${beat}, нога ${s}`).toBeLessThan(0.03)
      }
      // С пяткой до 7 см носок ещё на полу.
      const down = [p.footL, p.footR].filter((f) => f.y <= 0.07)
      expect(down.length, `доля ${beat}: нет опоры`).toBeGreaterThan(0)
      for (const [at, f] of [[p.hipX, 'x'], [p.hipZ, 'z']] as const) {
        expect(at, `доля ${beat}: падает, ось ${f}`).toBeGreaterThan(Math.min(...down.map((d) => d[f])) - 0.18)
        expect(at, `доля ${beat}: падает, ось ${f}`).toBeLessThan(Math.max(...down.map((d) => d[f])) + 0.18)
      }
    }
  })
  it('заметно работают: шаг, подъём или присед не меньше 15 см между соседними позами', () => {
    const go = seq.slice(1).map(([, p], i) => {
      const q = seq[i]![1]
      return Math.max(Math.abs(p.drop - q.drop), ...(['footL', 'footR'] as const).map((k) => Math.hypot(p[k].x - q[k].x, p[k].y - q[k].y, p[k].z - q[k].z)))
    })
    expect(Math.max(...go)).toBeGreaterThan(0.15)
  })
})
