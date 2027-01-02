// Сцена: эстрадная раковина из арок, которые вспыхивают в такт, и трио танцоров.
import {
  AmbientLight, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PerspectiveCamera, PCFSoftShadowMap, Scene, Shape, ShapeGeometry, WebGLRenderer, SRGBColorSpace, NoToneMapping,
} from 'three'
import type { PoseSpec } from '../dance/rig'
import { SONGS, type Theme } from '../dance/songs'
import { Confetti } from './confetti'
import { Dancer } from './dancerMesh'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

export class Stage {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 60)
  private theme: Theme = SONGS[0]!.theme
  private lead = new Dancer(this.theme.lead)
  private crew = [new Dancer(this.theme.crew), new Dancer(this.theme.crew)]
  private arches: Mesh<ShapeGeometry, MeshBasicMaterial>[] = []
  private base: Color[] = []
  private flash = new Color()
  private floor = new MeshLambertMaterial()
  private podium = [new MeshLambertMaterial(), new MeshLambertMaterial()] as const
  private confetti = new Confetti()
  private shell = new Group()
  private dist = 5
  private side = NaN

  constructor(canvas: HTMLCanvasElement) {
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }))
    r.outputColorSpace = SRGBColorSpace
    r.toneMapping = NoToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = PCFSoftShadowMap
    const { scene } = this
    scene.background = new Color()

    // Раковина: вложенные арки
    const { shell } = this
    this.theme.arches.forEach((_, i) => {
      const R = 4.3 - i * 0.46
      const s = new Shape()
      s.moveTo(-R, 0)
      s.lineTo(-R, 1.0)
      s.absarc(0, 1.0, R, Math.PI, 0, true)
      s.lineTo(R, 0)
      s.closePath()
      const m = new Mesh(new ShapeGeometry(s, 64), new MeshBasicMaterial())
      m.position.z = -3.2 + i * 0.03
      this.arches.push(m)
      shell.add(m)
    })
    scene.add(shell)

    // Пол и круглый помост
    const floor = new Mesh(new CircleGeometry(12, 64), this.floor)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.3
    scene.add(floor)
    const podium = new Mesh(new CylinderGeometry(2.35, 2.45, 0.3, 72), [this.podium[0], this.podium[1], this.podium[0]])
    podium.position.y = -0.15
    podium.receiveShadow = true
    scene.add(podium)

    scene.add(new AmbientLight('#ffe3d6', 1.5))
    const key = new DirectionalLight('#fff4e6', 2.4)
    key.position.set(-2.4, 5, 4.5)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 })
    key.shadow.bias = -0.0015
    key.shadow.normalBias = 0.02
    scene.add(key)

    this.crew.forEach((d, i) => {
      d.group.position.set(i ? 1.42 : -1.42, 0, -1.15)
      d.group.scale.setScalar(0.92)
      scene.add(d.group)
    })
    scene.add(this.lead.group)
    scene.add(this.confetti.mesh)
    this.dress(this.theme)
  }

  /** Переодеть сцену и танцоров под песню. */
  dress(theme: Theme) {
    this.theme = theme
    ;(this.scene.background as Color).set(theme.back)
    this.base = theme.arches.map((c) => new Color(c))
    this.flash.set(theme.flash)
    this.floor.color.set(theme.floor)
    this.podium[0].color.set(theme.podium[0])
    this.podium[1].color.set(theme.podium[1])
    this.lead.dress(theme.lead)
    this.crew.forEach((d) => d.dress(theme.crew))
  }

  /** Конфетти за точное движение. На слабом устройстве не рисуется. */
  cheer(side: number, count: number, color: string) {
    if (this.quality > 0 && !calm.matches) this.confetti.burst(side, count, [color, color, this.theme.flash, this.theme.podium[1]], performance.now())
  }

  private quality = 2
  /** Упростить картинку на шаг. false, если проще уже некуда. */
  lighten(): boolean {
    if (this.quality === 0) return false
    this.quality--
    if (this.quality === 0) {
      this.renderer.shadowMap.enabled = false
      this.scene.traverse((o) => { if (o instanceof Mesh) for (const m of [o.material].flat()) m.needsUpdate = true })
    }
    return true
  }

  showCrew(on: boolean) { this.crew.forEach((d) => (d.group.visible = on)) }

  resize(w: number, h: number) {
    const ratio = Math.min(globalThis.devicePixelRatio || 1, this.quality === 2 ? 1.5 : 1)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    const aspect = w / h
    this.camera.aspect = aspect
    // Танцор с поднятыми руками и широким выпадом всегда целиком в кадре.
    const half = Math.tan((this.camera.fov * Math.PI) / 360)
    this.dist = Math.max(1.28 / half, 1.0 / (half * aspect))
    this.side = NaN
    this.camera.updateProjectionMatrix()
  }

  /** Обойти танцора: угол в градусах, плюс вправо. Сбоку камера ещё и приподнимается, чтобы шаги по полу были видны. */
  private walk(side: number) {
    if (side === this.side) return
    this.side = side
    const a = (side * Math.PI) / 180, up = Math.min(1, Math.abs(side) / 30)
    this.camera.position.set(Math.sin(a) * this.dist, 1.45 + 0.35 * up, Math.cos(a) * this.dist)
    this.camera.lookAt(0, 1.0, 0.08 * up)
    // Раковина поворачивается следом, иначе сбоку видно её край.
    this.shell.rotation.y = a * 0.75
  }

  /** beat: положение в песне в долях, energy: насколько ярко мигает фон, side: с какой стороны смотрит камера, градусы. */
  draw(pose: PoseSpec, beat: number, energy: number, side = 0) {
    this.walk(calm.matches ? 0 : side)
    this.lead.pose(pose)
    if (this.crew[0]!.group.visible) this.crew.forEach((d) => d.pose(pose))
    const phase = beat - Math.floor(beat)
    const count = this.arches.length
    const lit = ((Math.floor(beat) % count) + count) % count
    this.arches.forEach((m, i) => {
      const glow = i === count - 1 - lit ? energy * 0.6 * (1 - phase) ** 2 : 0
      m.material.color.copy(this.base[i]!).lerp(this.flash, glow)
      m.scale.setScalar(1 + 0.012 * energy * (1 - phase) ** 3)
    })
    this.confetti.tick(performance.now())
    this.renderer.render(this.scene, this.camera)
  }
}
