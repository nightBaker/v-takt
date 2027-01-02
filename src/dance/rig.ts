// Скелет танцора: из компактного описания позы (PoseSpec) считаются мировые
// положения суставов и направления костей.
//
// Система координат: x вправо по экрану, y вверх, z к зрителю. Танцор стоит
// лицом к зрителю. Стороны везде называются ПО ЭКРАНУ: R = справа на экране.
// Игрок видит себя как в зеркале, поэтому его правая рука повторяет правую на экране.
import { Quaternion, Vector3, Euler } from 'three'

/** Направление кости в градусах: a = угол во фронтальной плоскости
 *  (0 вниз, 90 в сторону, 180 вверх, отрицательный: через тело), f = наклон к зрителю. */
export type Dir = readonly [a: number, f: number]
export interface ArmPose { ua: Dir; fa: Dir }
/** Положение щиколотки: x, подъём над полом y, z, разворот носка наружу в градусах. */
export interface FootPose { x: number; y: number; z: number; yaw: number }

export interface PoseSpec {
  hipX: number
  /** Всё тело ближе к зрителю (плюс) или дальше, метры. Ступни при этом стоят там, где сказано в footL и footR. */
  hipZ: number
  /** Разворот всего тела вокруг таза в градусах: плюс вправо по экрану. Руки и ступни заданы относительно повёрнутого тела, голова остаётся к зрителю. */
  turn: number
  /** На сколько метров опущен таз. */
  drop: number
  hipRoll: number
  hipYaw: number
  spineRoll: number
  spinePitch: number
  spineYaw: number
  /** Плечи подняты, метры. */
  shrug: number
  headRoll: number
  headPitch: number
  headYaw: number
  armL: ArmPose
  armR: ArmPose
  footL: FootPose
  footR: FootPose
}

export const BODY = {
  hipHeight: 0.96,
  hipHalf: 0.095,
  spine: 0.5,
  shoulderHalf: 0.175,
  shoulderDrop: 0.045,
  neck: 0.1,
  head: 0.13,
  upperArm: 0.27,
  foreArm: 0.25,
  hand: 0.09,
  thigh: 0.43,
  shin: 0.42,
  ankle: 0.085,
} as const

export interface Joints {
  pelvis: Vector3; chest: Vector3; neck: Vector3; head: Vector3
  shL: Vector3; elL: Vector3; wrL: Vector3; haL: Vector3
  shR: Vector3; elR: Vector3; wrR: Vector3; haR: Vector3
  hiL: Vector3; knL: Vector3; anL: Vector3
  hiR: Vector3; knR: Vector3; anR: Vector3
  qPelvis: Quaternion; qChest: Quaternion; qHead: Quaternion
}

const D = Math.PI / 180

export function dirVector([a, f]: Dir, side: 1 | -1): Vector3 {
  const c = Math.cos(f * D)
  return new Vector3(side * Math.sin(a * D) * c, -Math.cos(a * D) * c, Math.sin(f * D))
}

/** Колено между бедром и щиколоткой: два звена, сгиб вперёд и немного наружу. */
function solveKnee(hip: Vector3, ankle: Vector3, side: 1 | -1, out: number): { knee: Vector3; ankle: Vector3 } {
  const { thigh, shin } = BODY
  const d = ankle.clone().sub(hip)
  const max = (thigh + shin) * 0.9985
  let len = d.length()
  const end = ankle.clone()
  if (len > max) {
    end.copy(hip).addScaledVector(d, max / len)
    d.copy(end).sub(hip)
    len = max
  }
  const n = d.clone().normalize()
  const along = (thigh * thigh - shin * shin + len * len) / (2 * len)
  const h = Math.sqrt(Math.max(0, thigh * thigh - along * along))
  const pole = new Vector3(side * out, 0, 1)
  pole.addScaledVector(n, -pole.dot(n)).normalize()
  return { knee: hip.clone().addScaledVector(n, along).addScaledVector(pole, h), ankle: end }
}

const UP = new Vector3(0, 1, 0)
/** Повернуть готовое тело вокруг вертикали через таз. */
function spin(j: Joints, axis: Vector3, q: Quaternion) {
  for (const v of Object.values(j) as (Vector3 | Quaternion)[]) {
    if (v instanceof Quaternion) v.premultiply(q)
    else v.sub(axis).applyQuaternion(q).add(axis)
  }
}

export function solveJoints(p: PoseSpec): Joints {
  const B = BODY
  const qPelvis = new Quaternion().setFromEuler(new Euler(0, p.hipYaw * D, -p.hipRoll * D, 'YXZ'))
  const qChest = new Quaternion().setFromEuler(new Euler(p.spinePitch * D, p.spineYaw * D, -p.spineRoll * D, 'YXZ'))
  // Голова поворачивается за телом лишь немного: танцор смотрит на зрителя.
  const qHead = new Quaternion().setFromEuler(new Euler(p.headPitch * D, (p.headYaw - p.turn * 0.75) * D, -p.headRoll * D, 'YXZ'))
  const pelvis = new Vector3(p.hipX, B.hipHeight - p.drop, p.hipZ)
  const at = (o: Vector3, q: Quaternion, x: number, y: number, z = 0) => new Vector3(x, y, z).applyQuaternion(q).add(o)

  const chest = at(pelvis, qChest, 0, B.spine * 0.55)
  const neck = at(pelvis, qChest, 0, B.spine)
  const head = at(neck, qHead, 0, B.neck + B.head * 0.5)

  const arm = (side: 1 | -1, a: ArmPose) => {
    const sh = at(neck, qChest, side * B.shoulderHalf, p.shrug - B.shoulderDrop)
    const el = sh.clone().addScaledVector(dirVector(a.ua, side), B.upperArm)
    const fd = dirVector(a.fa, side)
    const wr = el.clone().addScaledVector(fd, B.foreArm)
    return { sh, el, wr, ha: wr.clone().addScaledVector(fd, B.hand) }
  }
  const leg = (side: 1 | -1, f: FootPose) => {
    const hi = at(pelvis, qPelvis, side * B.hipHalf, -0.03)
    const target = new Vector3(f.x, B.ankle + f.y, f.z)
    const r = solveKnee(hi, target, side, 0.12 + f.yaw / 90)
    return { hi, kn: r.knee, an: r.ankle }
  }
  const aL = arm(-1, p.armL), aR = arm(1, p.armR)
  const lL = leg(-1, p.footL), lR = leg(1, p.footR)
  const j: Joints = {
    pelvis, chest, neck, head,
    shL: aL.sh, elL: aL.el, wrL: aL.wr, haL: aL.ha,
    shR: aR.sh, elR: aR.el, wrR: aR.wr, haR: aR.ha,
    hiL: lL.hi, knL: lL.kn, anL: lL.an,
    hiR: lR.hi, knR: lR.kn, anR: lR.an,
    qPelvis, qChest, qHead,
  }
  if (p.turn) spin(j, pelvis.clone(), new Quaternion().setFromAxisAngle(UP, p.turn * D))
  return j
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerpDir = (a: Dir, b: Dir, t: number): Dir => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const lerpArm = (a: ArmPose, b: ArmPose, tUpper: number, tFore: number): ArmPose => ({ ua: lerpDir(a.ua, b.ua, tUpper), fa: lerpDir(a.fa, b.fa, tFore) })

/** Ступня переставляется по дуге над полом. Если она уже в воздухе, как при махе сзади вперёд, то проходит внизу, как маятник. */
function lerpFoot(a: FootPose, b: FootPose, t: number): FootPose {
  const dist = Math.hypot(b.x - a.x, b.z - a.z), air = Math.min(a.y, b.y)
  const flying = Math.min(1, Math.max(0, air / 0.2)) * Math.min(1, dist / 0.5)
  const arc = (dist > 0.03 ? Math.min(0.14, dist * 0.36) : 0) * (1 - flying) - 0.75 * air * flying
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) + Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * arc, z: lerp(a.z, b.z, t), yaw: lerp(a.yaw, b.yaw, t) }
}

/** Плечо и предплечье могут идти по своему времени: так рука движется хлёстко, а не как палка. */
export function lerpPose(a: PoseSpec, b: PoseSpec, t: number, tUpper = t, tFore = t): PoseSpec {
  return {
    hipX: lerp(a.hipX, b.hipX, t),
    hipZ: lerp(a.hipZ, b.hipZ, t),
    turn: lerp(a.turn, b.turn, t),
    drop: lerp(a.drop, b.drop, t),
    hipRoll: lerp(a.hipRoll, b.hipRoll, t),
    hipYaw: lerp(a.hipYaw, b.hipYaw, t),
    spineRoll: lerp(a.spineRoll, b.spineRoll, t),
    spinePitch: lerp(a.spinePitch, b.spinePitch, t),
    spineYaw: lerp(a.spineYaw, b.spineYaw, t),
    shrug: lerp(a.shrug, b.shrug, t),
    headRoll: lerp(a.headRoll, b.headRoll, t),
    headPitch: lerp(a.headPitch, b.headPitch, t),
    headYaw: lerp(a.headYaw, b.headYaw, t),
    armL: lerpArm(a.armL, b.armL, tUpper, tFore),
    armR: lerpArm(a.armR, b.armR, tUpper, tFore),
    footL: lerpFoot(a.footL, b.footL, t),
    footR: lerpFoot(a.footR, b.footR, t),
  }
}

export function mirrorPose(p: PoseSpec): PoseSpec {
  const foot = (f: FootPose): FootPose => ({ ...f, x: -f.x })
  return {
    ...p,
    hipX: -p.hipX, turn: -p.turn, hipRoll: -p.hipRoll, hipYaw: -p.hipYaw,
    spineRoll: -p.spineRoll, spineYaw: -p.spineYaw,
    headRoll: -p.headRoll, headYaw: -p.headYaw,
    armL: p.armR, armR: p.armL,
    footL: foot(p.footR), footR: foot(p.footL),
  }
}
