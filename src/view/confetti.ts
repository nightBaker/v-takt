// Конфетти за точное движение. Все бумажки рисуются одним вызовом, поэтому на скорость почти не влияют.
import { Color, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, DynamicDrawUsage, Vector3 } from 'three'

const MAX = 96
const GRAVITY = -3.4
interface Bit { at: Vector3; v: Vector3; spin: Vector3; turn: Vector3; born: number; life: number }

export class Confetti {
  readonly mesh = new InstancedMesh(new PlaneGeometry(0.075, 0.045), new MeshBasicMaterial({ side: DoubleSide }), MAX)
  private bits: (Bit | null)[] = Array.from({ length: MAX }, () => null)
  private next = 0
  private last = 0
  private o = new Object3D()

  constructor() {
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.o.scale.setScalar(0)
    this.o.updateMatrix()
    for (let i = 0; i < MAX; i++) { this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.setColorAt(i, new Color('#fff')) }
    this.mesh.visible = false
  }

  /** side: -1 слева, 1 справа, 0 посередине. */
  burst(side: number, count: number, colors: readonly string[], now: number) {
    const r = Math.random
    for (let n = 0; n < count; n++) {
      const i = this.next
      this.next = (this.next + 1) % MAX
      this.bits[i] = {
        at: new Vector3(side * 1.15 + (r() - 0.5) * 0.3, 0.1 + r() * 0.3, 0.5 - r() * 0.9),
        v: new Vector3(-side * (0.2 + r() * 0.8) + (r() - 0.5) * 0.9, 3 + r() * 1.5, (r() - 0.5) * 0.7),
        spin: new Vector3(r() * 9, r() * 9, r() * 9), turn: new Vector3(r() * 6, r() * 6, r() * 6),
        born: now, life: 1500 + r() * 500,
      }
      this.mesh.setColorAt(i, new Color(colors[Math.floor(r() * colors.length)]!))
    }
    this.mesh.instanceColor!.needsUpdate = true
    this.mesh.visible = true
  }

  tick(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    if (!this.mesh.visible) return
    let alive = 0
    this.bits.forEach((b, i) => {
      if (!b) return
      const age = now - b.born
      if (age > b.life) { this.bits[i] = null; this.o.scale.setScalar(0) }
      else {
        alive++
        b.v.y += GRAVITY * dt
        b.v.multiplyScalar(1 - 0.9 * dt)
        b.at.addScaledVector(b.v, dt)
        b.turn.addScaledVector(b.spin, dt)
        this.o.position.copy(b.at)
        this.o.rotation.set(b.turn.x, b.turn.y, b.turn.z)
        this.o.scale.setScalar(Math.min(1, (b.life - age) / 300))
      }
      this.o.updateMatrix()
      this.mesh.setMatrixAt(i, this.o.matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
    if (!alive) this.mesh.visible = false
  }
}
