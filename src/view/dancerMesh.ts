// Тело танцора строится из формул (расстояний до поверхности) и превращается в сетку
// при запуске, поэтому игре не нужны чужие 3D-модели.
import {
  BufferAttribute, BufferGeometry, Bone, DataTexture, Group, Matrix4, MeshToonMaterial, NearestFilter,
  Quaternion, RedFormat, Skeleton, SkinnedMesh, Vector3,
} from 'three'
import { BODY, dirVector, solveJoints, type Joints, type PoseSpec } from '../dance/rig'
import { STAND } from '../dance/choreo'
import type { Outfit } from '../dance/songs'

type V = Vector3
type Sdf = (x: number, y: number, z: number) => number

// ---------- формулы ----------
const cone = (a: V, b: V, ra: number, rb: number): Sdf => {
  const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z
  const l2 = bx * bx + by * by + bz * bz
  return (x, y, z) => {
    const px = x - a.x, py = y - a.y, pz = z - a.z
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2))
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h)
  }
}
const blob = (c: V, rx: number, ry: number, rz: number): Sdf => (x, y, z) => {
  const px = (x - c.x) / rx, py = (y - c.y) / ry, pz = (z - c.z) / rz
  const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz)
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1
}
const slab = (c: V, hx: number, hy: number, hz: number, r: number): Sdf => (x, y, z) => {
  const qx = Math.abs(x - c.x) - hx + r, qy = Math.abs(y - c.y) - hy + r, qz = Math.abs(z - c.z) - hz + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r
}
const join = (k: number, ...s: Sdf[]): Sdf => (x, y, z) => {
  let d = s[0]!(x, y, z)
  for (let i = 1; i < s.length; i++) {
    const e = s[i]!(x, y, z)
    const h = Math.max(k - Math.abs(d - e), 0) / k
    d = Math.min(d, e) - h * h * k * 0.25
  }
  return d
}
const cut = (a: Sdf, b: Sdf): Sdf => (x, y, z) => Math.max(a(x, y, z), -b(x, y, z))
const above = (y0: number, slope = 0): Sdf => (_x, y, z) => y - y0 - slope * z

// ---------- сетка: surface nets ----------
interface Box { min: V; max: V }
function mesh(sdf: Sdf, box: Box, step: number) {
  const nx = Math.ceil((box.max.x - box.min.x) / step) + 1
  const ny = Math.ceil((box.max.y - box.min.y) / step) + 1
  const nz = Math.ceil((box.max.z - box.min.z) / step) + 1
  const grid = new Float32Array(nx * ny * nz)
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        grid[id(i, j, k)] = sdf(box.min.x + i * step, box.min.y + j * step, box.min.z + k * step)
  const vert = new Int32Array(nx * ny * nz).fill(-1)
  const pos: number[] = []
  const idx: number[] = []
  const corner = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]] as const
  const edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]] as const
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const v = corner.map(([a, b, c]) => grid[id(i + a, j + b, k + c)]!)
        const inside = v.reduce((n, d) => n + (d < 0 ? 1 : 0), 0)
        if (inside === 0 || inside === 8) continue
        let x = 0, y = 0, z = 0, n = 0
        for (const [a, b] of edges) {
          const da = v[a]!, db = v[b]!
          if (da < 0 === db < 0) continue
          const t = da / (da - db)
          const ca = corner[a]!, cb = corner[b]!
          x += ca[0] + (cb[0] - ca[0]) * t
          y += ca[1] + (cb[1] - ca[1]) * t
          z += ca[2] + (cb[2] - ca[2]) * t
          n++
        }
        vert[id(i, j, k)] = pos.length / 3
        pos.push(box.min.x + (i + x / n) * step, box.min.y + (j + y / n) * step, box.min.z + (k + z / n) * step)
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d)
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = grid[id(i, j, k)]! < 0
        if (s !== grid[id(i + 1, j, k)]! < 0)
          quad(vert[id(i, j - 1, k - 1)]!, vert[id(i, j, k - 1)]!, vert[id(i, j, k)]!, vert[id(i, j - 1, k)]!, !s)
        if (s !== grid[id(i, j + 1, k)]! < 0)
          quad(vert[id(i - 1, j, k - 1)]!, vert[id(i - 1, j, k)]!, vert[id(i, j, k)]!, vert[id(i, j, k - 1)]!, !s)
        if (s !== grid[id(i, j, k + 1)]! < 0)
          quad(vert[id(i - 1, j - 1, k)]!, vert[id(i, j - 1, k)]!, vert[id(i, j, k)]!, vert[id(i - 1, j, k)]!, !s)
      }
  const e = step * 0.5
  const normal = new Float32Array(pos.length)
  for (let p = 0; p < pos.length; p += 3) {
    const x = pos[p]!, y = pos[p + 1]!, z = pos[p + 2]!
    const gx = sdf(x + e, y, z) - sdf(x - e, y, z)
    const gy = sdf(x, y + e, z) - sdf(x, y - e, z)
    const gz = sdf(x, y, z + e) - sdf(x, y, z - e)
    const l = Math.hypot(gx, gy, gz) || 1
    normal[p] = gx / l
    normal[p + 1] = gy / l
    normal[p + 2] = gz / l
  }
  return { pos: new Float32Array(pos), normal, idx }
}

// ---------- скелет ----------
const BIND: PoseSpec = {
  ...STAND, drop: 0.002, spinePitch: 0,
  armL: { ua: [78, 0], fa: [78, 0] }, armR: { ua: [78, 0], fa: [78, 0] },
  footL: { x: -0.14, y: 0, z: 0, yaw: 0 }, footR: { x: 0.14, y: 0, z: 0, yaw: 0 },
}
const J = solveJoints(BIND)
const BONES = ['pelvis', 'chest', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'] as const
type BoneName = (typeof BONES)[number]

const toe = (an: V) => an.clone().add(new Vector3(0, -0.05, 0.13))
/** Отрезок, вокруг которого кость тянет за собой кожу. */
const SEGMENT: Record<BoneName, [V, V]> = {
  pelvis: [J.pelvis.clone().add(new Vector3(-0.05, -0.02, 0)), J.pelvis.clone().add(new Vector3(0.05, 0.02, 0))],
  chest: [J.pelvis.clone().add(new Vector3(0, 0.2, 0)), J.neck.clone().add(new Vector3(0, -0.03, 0))],
  head: [J.neck.clone().add(new Vector3(0, 0.09, 0)), J.head.clone().add(new Vector3(0, 0.08, 0))],
  uaL: [J.shL, J.elL], faL: [J.elL, J.wrL], haL: [J.wrL, J.haL],
  uaR: [J.shR, J.elR], faR: [J.elR, J.wrR], haR: [J.wrR, J.haR],
  thL: [J.hiL, J.knL], shL: [J.knL, J.anL], ftL: [J.anL, toe(J.anL)],
  thR: [J.hiR, J.knR], shR: [J.knR, J.anR], ftR: [J.anR, toe(J.anR)],
}
/** Кости, которым разрешено влиять на часть одежды или тела. */
type Zone = readonly BoneName[]
const ALL_ARM = (s: 'L' | 'R') => [`ua${s}`, `fa${s}`, `ha${s}`] as BoneName[]

function skin(pos: Float32Array, zone: Zone) {
  const n = pos.length / 3
  const index = new Uint16Array(n * 4), weight = new Float32Array(n * 4)
  const ids = zone.map((b) => BONES.indexOf(b))
  for (let v = 0; v < n; v++) {
    const x = pos[v * 3]!, y = pos[v * 3 + 1]!, z = pos[v * 3 + 2]!
    const w: [number, number][] = []
    zone.forEach((name, q) => {
      const side = name.at(-1)
      // Левая и правая половины не должны тянуть друг друга.
      if ((side === 'L' && x > 0.015) || (side === 'R' && x < -0.015)) return
      const [a, b] = SEGMENT[name]
      const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z
      const h = Math.max(0, Math.min(1, ((x - a.x) * bx + (y - a.y) * by + (z - a.z) * bz) / (bx * bx + by * by + bz * bz)))
      const d = Math.hypot(x - a.x - bx * h, y - a.y - by * h, z - a.z - bz * h)
      w.push([ids[q]!, 1 / Math.pow(d + 0.012, 5)])
    })
    w.sort((a, b) => b[1] - a[1])
    const top = w.slice(0, 4)
    const sum = top.reduce((s, e) => s + e[1], 0)
    top.forEach(([bone, val], i) => {
      index[v * 4 + i] = bone
      weight[v * 4 + i] = val / sum
    })
  }
  return { index, weight }
}


interface Part { color: keyof Outfit; geometry: BufferGeometry }
let parts: Part[] | undefined

function buildParts(): Part[] {
  const out: Part[] = []
  const add = (color: keyof Outfit, sdf: Sdf, min: V, max: V, step: number, zone: Zone) => {
    const m = mesh(sdf, { min, max }, step)
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(m.pos, 3))
    g.setAttribute('normal', new BufferAttribute(m.normal, 3))
    const s = skin(m.pos, zone)
    g.setAttribute('skinIndex', new BufferAttribute(s.index, 4))
    g.setAttribute('skinWeight', new BufferAttribute(s.weight, 4))
    g.setIndex(m.idx)
    out.push({ color, geometry: g })
  }
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const box = (pts: V[], pad: number): [V, V] => {
    const lo = v(9, 9, 9), hi = v(-9, -9, -9)
    pts.forEach((p) => { lo.min(p); hi.max(p) })
    return [lo.subScalar(pad), hi.addScalar(pad)]
  }
  const H = J.head, N = J.neck, P = J.pelvis

  // Голова и шея
  const face = join(0.05,
    blob(H.clone().add(v(0, 0.02, -0.004)), 0.083, 0.108, 0.095),
    blob(H.clone().add(v(0, -0.055, 0.022)), 0.056, 0.058, 0.062))
  const ears = join(0.01, blob(H.clone().add(v(-0.083, -0.005, -0.005)), 0.014, 0.026, 0.018), blob(H.clone().add(v(0.083, -0.005, -0.005)), 0.014, 0.026, 0.018))
  const nose = cone(H.clone().add(v(0, 0.01, 0.088)), H.clone().add(v(0, -0.02, 0.1)), 0.009, 0.014)
  const headSkin = join(0.03, face, cone(N.clone().add(v(0, -0.05, -0.012)), N.clone().add(v(0, 0.07, -0.004)), 0.056, 0.048))
  add('skin', join(0.012, headSkin, ears, nose), ...box([N.clone().add(v(0, -0.1, 0)), H], 0.16), 0.009, ['chest', 'head'])

  // Волосы: шапка с чёлкой и пучок
  const cap = cut(blob(H.clone().add(v(0, 0.04, -0.012)), 0.1, 0.112, 0.112), (x, y, z) => {
    // вырез под лицо
    const px = (x - H.x) / 0.085, py = (y - (H.y - 0.055)) / 0.115, pz = (z - (H.z + 0.12)) / 0.11
    return (Math.hypot(px, py, pz) - 1) * 0.085
  })
  const low = cut(cap, (_x, y, z) => y - (H.y - 0.05) + Math.max(0, z - H.z) * 0.6)
  const bun = blob(H.clone().add(v(0, 0.165, -0.035)), 0.058, 0.052, 0.056)
  add('hair', join(0.025, low, bun), ...box([H.clone().add(v(0, 0.05, 0))], 0.19), 0.009, ['head'])

  // Руки
  for (const s of ['L', 'R'] as const) {
    const k = s === 'L' ? -1 : 1
    const sh = J[`sh${s}`], el = J[`el${s}`], wr = J[`wr${s}`], ha = J[`ha${s}`]
    add('skin', join(0.03, cone(sh, el, 0.05, 0.039), cone(el, wr, 0.041, 0.029)), ...box([sh, el, wr], 0.09), 0.0095, ['chest', ...ALL_ARM(s)])
    // Перчатка с большим пальцем: кисть хорошо видно издалека.
    const along = dirVector([78, 0], k as 1 | -1)
    const palm = wr.clone().addScaledVector(along, 0.055)
    const tip = wr.clone().addScaledVector(along, 0.135)
    const thumb = wr.clone().addScaledVector(along, 0.06).add(v(0, 0.012, 0.05))
    add('glove', join(0.022,
      cone(wr.clone().addScaledVector(along, -0.045), wr, 0.04, 0.034),
      cone(palm, tip, 0.038, 0.024),
      cone(wr.clone().addScaledVector(along, 0.025), thumb, 0.019, 0.015),
    ), ...box([wr, ha, tip], 0.09), 0.0085, [`fa${s}`, `ha${s}`] as BoneName[])
  }

  // Футболка оверсайз
  const chestC = v(0, N.y - 0.14, 0.002)
  const sleeve = (s: 'L' | 'R') => {
    const sh = J[`sh${s}`], el = J[`el${s}`]
    return cone(sh, sh.clone().lerp(el, 0.56), 0.068, 0.078)
  }
  const torso = join(0.09,
    blob(chestC, 0.163, 0.17, 0.112),
    blob(v(0, P.y + 0.2, 0.0), 0.138, 0.17, 0.1),
    blob(v(0, P.y + 0.1, 0.0), 0.145, 0.1, 0.105),
    cone(v(-0.1, N.y - 0.035, -0.008), v(0.1, N.y - 0.035, -0.008), 0.056, 0.056))
  const shirt = join(0.05, torso, sleeve('L'), sleeve('R'))
  const hem = above(P.y + 0.055)
  const collar = blob(N.clone().add(v(0, 0.045, 0.02)), 0.074, 0.062, 0.08)
  const sleeveCut = (s: 'L' | 'R'): Sdf => {
    const sh = J[`sh${s}`], el = J[`el${s}`]
    const c = sh.clone().lerp(el, 0.6), n = el.clone().sub(sh).normalize()
    return (x, y, z) => -((x - c.x) * n.x + (y - c.y) * n.y + (z - c.z) * n.z)
  }
  const top: Sdf = cut(cut(cut((x, y, z) => Math.max(shirt(x, y, z), -hem(x, y, z)), collar), sleeveCut('L')), sleeveCut('R'))
  add('top', top, ...box([v(-0.4, P.y, 0), v(0.4, N.y + 0.05, 0)], 0.14), 0.0105, ['pelvis', 'chest', 'uaL', 'uaR'])

  // Широкие штаны
  const leg = (s: 'L' | 'R') => {
    const hi = J[`hi${s}`], kn = J[`kn${s}`], an = J[`an${s}`]
    return join(0.05, cone(hi, kn, 0.093, 0.073), cone(kn, an.clone().add(v(0, 0.045, 0)), 0.074, 0.076))
  }
  const seat = join(0.06, blob(P.clone().add(v(0, 0.02, -0.004)), 0.148, 0.115, 0.112), blob(P.clone().add(v(0, -0.05, -0.012)), 0.14, 0.09, 0.108))
  // Ноги не сливаются между собой ниже пояса.
  const legL = leg('L'), legR = leg('R')
  const pants: Sdf = (x, y, z) => {
    const a = seat(x, y, z), b = x < 0 ? legL(x, y, z) : legR(x, y, z)
    const h = Math.max(0.05 - Math.abs(a - b), 0) / 0.05
    return Math.max(Math.min(a, b) - h * h * 0.0125, J.anL.y + 0.035 - y)
  }
  add('pants', pants, ...box([J.anL, J.anR, J.knL, J.knR, v(0, P.y + 0.1, 0)], 0.12), 0.011, ['pelvis', 'thL', 'shL', 'thR', 'shR'])

  // Кроссовки
  for (const s of ['L', 'R'] as const) {
    const an = J[`an${s}`]
    const upper = join(0.05,
      cone(an.clone().add(v(0, 0.02, -0.012)), an.clone().add(v(0, -0.03, 0)), 0.05, 0.05),
      blob(an.clone().add(v(0, -0.045, 0.075)), 0.05, 0.043, 0.105))
    add('shoes', (x, y, z) => Math.max(upper(x, y, z), 0.02 - y), ...box([an, toe(an)], 0.1), 0.0095, [`ft${s}`] as BoneName[])
    add('sole', slab(an.clone().add(v(0, -0.068, 0.052)), 0.056, 0.018, 0.142, 0.017), ...box([an, toe(an)], 0.11), 0.0095, [`ft${s}`] as BoneName[])
  }

  // Очки: лицу хватает одной яркой детали
  const lens = (k: number) => slab(H.clone().add(v(k * 0.037, 0.018, 0.092)), 0.032, 0.021, 0.012, 0.011)
  const frame = join(0.008, lens(-1), lens(1), cone(H.clone().add(v(-0.02, 0.024, 0.1)), H.clone().add(v(0.02, 0.024, 0.1)), 0.005, 0.005),
    cone(H.clone().add(v(-0.066, 0.022, 0.088)), H.clone().add(v(-0.088, 0.016, 0.01)), 0.005, 0.005),
    cone(H.clone().add(v(0.066, 0.022, 0.088)), H.clone().add(v(0.088, 0.016, 0.01)), 0.005, 0.005))
  add('shades', frame, ...box([H.clone().add(v(0, 0.02, 0.05))], 0.115), 0.0055, ['head'])
  return out
}

const gradient = (() => {
  const t = new DataTexture(new Uint8Array([105, 190, 255]), 3, 1, RedFormat)
  t.minFilter = t.magFilter = NearestFilter
  t.needsUpdate = true
  return t
})()

export class Dancer {
  readonly group = new Group()
  private bones: Record<BoneName, Bone>
  private bindQ = new Map<BoneName, Quaternion>()

  private cloth = new Map<keyof Outfit, MeshToonMaterial>()

  constructor(look: Outfit) {
    parts ??= buildParts()
    const list = BONES.map(() => new Bone())
    this.bones = Object.fromEntries(BONES.map((n, i) => [n, list[i]!])) as Record<BoneName, Bone>
    list.forEach((b) => this.group.add(b))
    this.place(J, BIND)
    this.group.updateMatrixWorld(true)
    const skeleton = new Skeleton(list)
    for (const p of parts) {
      let m = this.cloth.get(p.color)
      if (!m) this.cloth.set(p.color, (m = new MeshToonMaterial({ gradientMap: gradient })))
      const mesh = new SkinnedMesh(p.geometry, m)
      mesh.castShadow = true
      mesh.frustumCulled = false
      this.group.add(mesh)
      mesh.bind(skeleton, new Matrix4())
    }
    this.dress(look)
  }

  dress(look: Outfit) { this.cloth.forEach((m, part) => m.color.set(look[part])) }

  pose(p: PoseSpec) { this.place(solveJoints(p), p) }

  private place(j: Joints, p: PoseSpec) {
    const set = (n: BoneName, at: V, q: Quaternion) => {
      this.bones[n].position.copy(at)
      this.bones[n].quaternion.copy(q)
    }
    set('pelvis', j.pelvis, j.qPelvis)
    set('chest', j.pelvis, j.qChest)
    set('head', j.neck, j.qHead)
    const swing = (n: BoneName, at: V, dir: V, bind: V) => {
      let q = this.bindQ.get(n)
      if (!q) this.bindQ.set(n, (q = new Quaternion()))
      q.setFromUnitVectors(bind, dir)
      set(n, at, q)
    }
    for (const s of ['L', 'R'] as const) {
      const k = s === 'L' ? -1 : 1
      const f = s === 'L' ? p.footL : p.footR
      const bind = dirVector([78, 0], k)
      const sh = j[`sh${s}`], el = j[`el${s}`], wr = j[`wr${s}`]
      const fore = wr.clone().sub(el).normalize()
      swing(`ua${s}`, sh, el.clone().sub(sh).normalize(), bind)
      swing(`fa${s}`, el, fore, bind)
      swing(`ha${s}`, wr, fore, bind)
      const hi = j[`hi${s}`], kn = j[`kn${s}`], an = j[`an${s}`]
      swing(`th${s}`, hi, kn.clone().sub(hi).normalize(), J[`kn${s}`].clone().sub(J[`hi${s}`]).normalize())
      swing(`sh${s}`, kn, an.clone().sub(kn).normalize(), J[`an${s}`].clone().sub(J[`kn${s}`]).normalize())
      // Носок в воздухе опускается и держится голени: при пинке вперёд он смотрит вверх, при захлёсте назад вниз.
      const up = Math.max(0, an.y - BODY.ankle), yaw = ((k * f.yaw + p.turn) * Math.PI) / 180
      const ahead = (an.x - kn.x) * Math.sin(yaw) + (an.z - kn.z) * Math.cos(yaw)
      const droop = Math.max(-0.6, Math.min(1.5, Math.min(0.7, up * 2.2) - Math.min(1, up / 0.15) * Math.atan2(ahead, Math.max(0.05, kn.y - an.y))))
      const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw)
      q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), droop))
      set(`ft${s}`, an, q)
    }
  }
}
