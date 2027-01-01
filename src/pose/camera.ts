// Камера и распознавание: по одному рабочему потоку на игрока.
import type { FromWorker, ToWorker } from './protocol'
import { hipX, type Body } from './landmarks'
import type { PoseSource } from './source'
import { PagePort, workersCanDraw, type Port } from './port'
import { passesSelfTest } from './selftest'
import { ownsBody, zoneOf } from './zones'

export type CameraProblem = 'denied' | 'missing' | 'busy' | 'unsupported'
export class CameraError extends Error {
  constructor(readonly problem: CameraProblem) { super(problem) }
}

interface Level { model: 'full' | 'lite'; delegate: 'GPU' | 'CPU'; place: 'worker' | 'page' }
/** От точного к лёгкому: если устройство не успевает или ошибается, берётся следующий. */
const LADDER: Level[] = [
  { model: 'full', delegate: 'GPU', place: 'worker' },
  { model: 'lite', delegate: 'GPU', place: 'worker' },
  { model: 'lite', delegate: 'CPU', place: 'worker' },
  { model: 'lite', delegate: 'GPU', place: 'page' },
  { model: 'lite', delegate: 'CPU', place: 'page' },
]
const FIRST_ON_PAGE = 3
/** Сверхширокая камера телефона; названия зависят от языка системы. */
const ULTRA_WIDE = /ultra[\s-]?wide|ultraweit|ultra[\s-]?gran|ультрашир|сверхшир|超广角|超廣角|超広角|초광각|0[.,]5\s*[x×]/i
const NOT_REAR = /front|передн|фронт|true\s?depth|selfie|desk/i
const SIZE: MediaTrackConstraints = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }
type Zoomed<T> = T & { zoom?: number }
/** Ради скорости есть смысл спускаться только в пределах одного места работы. */
const canGoFaster = (level: number) => LADDER[level + 1]?.place === LADDER[level]!.place
const TOO_SLOW_MS = 38
export type Facing = 'user' | 'environment'
const INPUT_HEIGHT = 480

const base = new URL('.', document.baseURI).href
const url = (path: string) => new URL(path, base).href

class Eye {
  private worker: Port | null = null
  private busy = false
  private sent = 0
  private times: number[] = []
  onResult: (ts: number, points: Float32Array | null) => void = () => {}
  private pendingTs = 0

  async open(level: Level, sample: Blob | null): Promise<void> {
    const w: Port = level.place === 'worker' ? (new Worker(url('pose-worker.js')) as unknown as Port) : new PagePort()
    await new Promise<void>((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('распознавание не запустилось')), 60_000)
      w.onerror = (e) => { clearTimeout(timer); fail(new Error(e.message || 'распознавание не загрузилось')) }
      w.onmessage = (e: { data: FromWorker }) => {
        clearTimeout(timer)
        if (e.data.type === 'ready') ok()
        else fail(new Error(e.data.type === 'error' ? e.data.message : 'сбой'))
      }
      const init: ToWorker = { type: 'init', wasm: url('wasm'), model: url(`models/pose_landmarker_${level.model}.task`), delegate: level.delegate }
      w.postMessage(init)
    }).then(async () => {
      // На некоторых телефонах видеоускоритель считает неверно и молчит об этом.
      if (sample && !passesSelfTest(await this.probe(w, sample))) throw new Error('распознавание ошибается на этом устройстве')
    }).catch((e) => { w.terminate(); throw e })
    this.close()
    this.worker = w
    this.busy = false
    this.times = []
    w.onerror = null
    w.onmessage = (e: { data: FromWorker }) => {
      const m = e.data
      if (m.type !== 'pose') return
      this.busy = false
      this.times.push(m.ms)
      if (this.times.length > 40) this.times.shift()
      this.onResult(this.pendingTs, m.points)
    }
  }

  /** Прогнать известную картинку через новый поток. */
  private async probe(w: Port, sample: Blob): Promise<Float32Array | null> {
    const bitmap = await createImageBitmap(sample)
    return new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('распознавание не отвечает')), 20_000)
      w.onmessage = (e: { data: FromWorker }) => {
        clearTimeout(timer)
        if (e.data.type === 'pose') ok(e.data.points)
        else fail(new Error(e.data.type === 'error' ? e.data.message : 'сбой'))
      }
      const m: ToWorker = { type: 'frame', id: -1, ts: 1, bitmap }
      w.postMessage(m, [bitmap])
    })
  }

  get ready() { return this.worker !== null && !this.busy }
  /** Обычное время на кадр; первые кадры не в счёт, там идёт разогрев. */
  get typicalMs(): number | null {
    if (this.sent < 25 || this.times.length < 15) return null
    const s = this.times.slice(-15).sort((a, b) => a - b)
    return s[7]!
  }
  resetTiming() { this.sent = 0; this.times = [] }

  send(bitmap: ImageBitmap, ts: number) {
    if (!this.worker) { bitmap.close(); return }
    this.pendingTs = ts
    const m: ToWorker = { type: 'frame', id: this.sent++, ts, bitmap }
    this.worker.postMessage(m, [bitmap])
  }
  reserve() { this.busy = true }
  release() { this.busy = false }
  close() {
    this.worker?.terminate()
    this.worker = null
  }
}

export class CameraSource implements PoseSource {
  onBody: PoseSource['onBody'] = () => {}
  private eyes: Eye[] = []
  private level = 0
  private switching = false
  private stopped = false
  private seen: number[] = []

  /** Пока игроки выбирают танец, распознавание отдыхает. */
  paused = false
  private loaded = false
  /** Камера пропала: звонок, другая программа, выдернутый провод. */
  onLost: () => void = () => {}
  private sample: Blob | null = null
  private canvas: HTMLCanvasElement | null = null
  /** Как вернуться от широкого угла к обычному; null, если угол и так обычный. */
  private narrow: { deviceId: string | undefined; zoom: number | undefined } | null = null
  private turning = false

  private constructor(readonly players: number, readonly video: HTMLVideoElement, private stream: MediaStream, start: number) {
    this.level = start
    this.watch()
  }

  private watch() {
    const { stream } = this
    stream.getVideoTracks()[0]?.addEventListener('ended', () => { if (!this.stopped && this.stream === stream) this.onLost() })
  }

  get aspect() { return (this.video.videoWidth || 16) / (this.video.videoHeight || 9) }
  get fps() {
    const now = performance.now()
    return this.seen.filter((t) => now - t < 2000).length / 2 / Math.max(1, this.players)
  }
  get levelIndex() { return this.level }
  get levelName() { return `${LADDER[this.level]!.model}, ${LADDER[this.level]!.delegate}${this.level >= FIRST_ON_PAGE ? ', на странице' : ''}` }

  /** Разрешение на камеру спрашивается первым, чтобы вопрос появился сразу после нажатия кнопки. */
  static async open(players: number, facing: Facing, start = 0): Promise<CameraSource> {
    if (!navigator.mediaDevices?.getUserMedia || typeof createImageBitmap !== 'function') throw new CameraError('unsupported')
    const stream = await capture({ facingMode: { ideal: facing } })
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.disableRemotePlayback = true
    // Safari перестаёт обновлять видео, которого нет на странице, поэтому оно есть, но почти невидимо.
    video.className = 'feed'
    document.body.append(video)
    video.srcObject = stream
    await video.play().catch(() => {})
    return new CameraSource(players, video, stream, Math.min(start, LADDER.length - 1))
  }

  private get track() { return this.stream.getVideoTracks()[0]! }
  get cameraName() { return this.track.label }
  get wide() { return this.narrow !== null }
  /** Имя камеры вместе с углом: у разных камер разная задержка. */
  get lens() { return `${this.cameraName}${this.wide ? ', широкий угол' : ''}` }

  private async others(): Promise<MediaDeviceInfo[]> {
    const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput' && d.deviceId)
    return all.length > 1 ? all : []
  }
  async canSwitch() { return (await this.others().catch(() => [])).length > 1 }

  /** Телефон не держит две камеры сразу, поэтому прежняя сначала отпускается. */
  private async swap(deviceId: string): Promise<boolean> {
    this.stream.getTracks().forEach((t) => t.stop())
    try {
      const stream = await capture({ deviceId: { exact: deviceId } })
      if (this.stopped) { stream.getTracks().forEach((t) => t.stop()); return true }
      this.stream = stream
      this.watch()
      this.video.srcObject = stream
      await this.video.play().catch(() => {})
      this.loop()
      return true
    } catch { return false }
  }

  /** Следующая камера по кругу. */
  async nextCamera(): Promise<void> {
    const list = await this.others()
    if (!list.length || this.stopped || this.turning) return
    this.turning = true
    this.narrow = null
    const from = Math.max(0, list.findIndex((d) => d.deviceId === this.track.getSettings().deviceId))
    let ok = false
    for (let i = 1; i <= list.length && !ok; i++) ok = await this.swap(list[(from + i) % list.length]!.deviceId)
    this.turning = false
    if (!ok) this.onLost()
  }

  /** Самый широкий масштаб текущей камеры, если он шире нынешнего. */
  private get widerZoom(): number | null {
    const range = (this.track.getCapabilities?.() as { zoom?: { min?: number } } | undefined)?.zoom
    const now = (this.track.getSettings() as Zoomed<MediaTrackSettings>).zoom ?? 1
    return range?.min !== undefined && range.min < now - 0.05 ? range.min : null
  }
  private async zoomTo(zoom: number): Promise<boolean> {
    try {
      await this.track.applyConstraints({ ...SIZE, advanced: [{ zoom } as Zoomed<MediaTrackConstraintSet>] })
      return Math.abs(((this.track.getSettings() as Zoomed<MediaTrackSettings>).zoom ?? NaN) - zoom) < 0.06
    } catch { return false }
  }

  /** Есть ли смысл предлагать широкий угол. */
  async canWiden(): Promise<boolean> {
    return this.wide || this.widerZoom !== null || (await this.others().catch(() => [])).filter((d) => !NOT_REAR.test(d.label)).length > 1
  }

  /** Включить или выключить широкий угол. false, если браузер такой камеры не даёт. */
  async setWide(on: boolean): Promise<boolean> {
    if (this.turning || this.stopped || on === this.wide) return on === this.wide
    this.turning = true
    try {
      const { deviceId, zoom } = this.track.getSettings() as Zoomed<MediaTrackSettings>
      if (!on) {
        const back = this.narrow!
        this.narrow = null
        if (back.deviceId && back.deviceId !== deviceId && !(await this.swap(back.deviceId))) this.onLost()
        else if (back.zoom !== undefined) await this.zoomTo(back.zoom)
        return true
      }
      const home = { deviceId, zoom }
      const here = this.widerZoom
      if (here !== null && (await this.zoomTo(here))) { this.narrow = home; return true }
      const rear = (await this.others()).filter((d) => d.deviceId !== deviceId && !NOT_REAR.test(d.label))
      const named = rear.filter((d) => ULTRA_WIDE.test(d.label))
      // Названия может не быть: тогда ищем камеру, которая умеет отдаляться дальше обычного.
      for (const d of named.length ? named : rear) {
        if (!(await this.swap(d.deviceId))) continue
        const wider = named.length ? null : this.widerZoom
        if (named.length || (wider !== null && (await this.zoomTo(wider)))) { this.narrow = home; return true }
      }
      if (rear.length && (!deviceId || !(await this.swap(deviceId)))) this.onLost()
      return false
    } finally { this.turning = false }
  }

  /** Загрузка модели; progress от 0 до 1. */
  async load(progress: (share: number) => void): Promise<void> {
    this.sample = await fetch(url('models/selftest.jpg')).then((r) => (r.ok ? r.blob() : null)).catch(() => null)
    const force = new URLSearchParams(location.search).get('pose')
    if (force === 'cpu') this.level = 2
    if (force === 'lite') this.level = Math.max(1, this.level)
    if (!workersCanDraw()) this.level = Math.max(FIRST_ON_PAGE, this.level)
    const files = ['wasm/vision_wasm_internal.wasm', `models/pose_landmarker_${LADDER[this.level]!.model}.task`]
    // Объёмы известны заранее, потому что сервер не всегда сообщает размер.
    const total = 9_574_032 + (LADDER[this.level]!.model === 'full' ? 9_398_198 : 5_777_746)
    let got = 0
    await Promise.all(files.map(async (f) => {
      const r = await fetch(url(f))
      if (!r.ok) throw new Error(`не загрузился файл ${f}`)
      const reader = r.body?.getReader()
      if (!reader) return
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        got += value.length
        progress(Math.min(0.92, (0.92 * got) / total))
      }
    }))
    const eyes = Array.from({ length: this.players }, () => new Eye())
    for (;;) {
      try {
        await Promise.all(eyes.map((e) => e.open(LADDER[this.level]!, this.sample)))
        break
      } catch (e) {
        eyes.forEach((x) => x.close())
        if (this.level >= LADDER.length - 1) throw e
        this.level++
      }
    }
    if (this.stopped) { eyes.forEach((e) => e.close()); return }
    this.eyes = eyes
    eyes.forEach((eye, i) => { eye.onResult = (ts, pts) => this.accept(i, ts, pts) })
    progress(1)
    this.loaded = true
    this.loop()
  }

  private loop() {
    if (!this.loaded) return
    const { video, stream } = this
    const next = (now: number, meta?: VideoFrameCallbackMetadata) => {
      if (this.stopped || this.stream !== stream) return
      // Время съёмки точнее времени показа, если браузер его сообщает.
      const shot = meta?.captureTime
      const ts = shot !== undefined && now - shot >= 0 && now - shot < 1000 ? shot : now
      if (!this.paused) this.eyes.forEach((eye, i) => { if (eye.ready) void this.feed(eye, i, ts) })
      wait()
    }
    const wait = () => {
      if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(next)
      else requestAnimationFrame((t) => next(t))
    }
    wait()
  }

  private async feed(eye: Eye, player: number, ts: number) {
    const { videoWidth: w, videoHeight: h } = this.video
    if (!w || !h) return
    eye.reserve()
    const z = zoneOf(player, this.players)
    const sx = Math.round(z.x0 * w), sw = Math.round((z.x1 - z.x0) * w)
    const k = Math.min(1, INPUT_HEIGHT / h)
    const dw = Math.round(sw * k), dh = Math.round(h * k)
    try {
      if (!this.canvas) {
        try {
          eye.send(await createImageBitmap(this.video, sx, 0, sw, h, { resizeWidth: dw, resizeHeight: dh, resizeQuality: 'low' }), ts)
          return
        } catch { this.canvas = document.createElement('canvas') }
      }
      // Запасной путь для браузеров, которые не вырезают кадр прямо из видео.
      this.canvas.width = dw
      this.canvas.height = dh
      this.canvas.getContext('2d')!.drawImage(this.video, sx, 0, sw, h, 0, 0, dw, dh)
      eye.send(await createImageBitmap(this.canvas), ts)
    } catch { eye.release() }
  }

  private accept(player: number, ts: number, pts: Float32Array | null) {
    if (this.stopped) return
    this.seen.push(performance.now())
    if (this.seen.length > 300) this.seen.splice(0, 150)
    let body: Body | null = null
    if (pts) {
      const z = zoneOf(player, this.players), a = this.aspect
      body = Array.from({ length: pts.length / 3 }, (_, i) => ({
        x: (1 - (z.x0 + pts[i * 3]! * (z.x1 - z.x0))) * a, y: pts[i * 3 + 1]!, v: pts[i * 3 + 2]!,
      }))
      if (!ownsBody(player, this.players, hipX(body) / a)) body = null
    }
    this.onBody(player, ts, body)
  }

  /** Во время расстановки: если устройство не успевает, перейти на модель полегче. */
  async tune(): Promise<void> {
    if (this.switching || !canGoFaster(this.level)) return
    const ms = this.eyes.map((e) => e.typicalMs)
    if (ms.some((m) => m === null) || Math.max(...ms.map((m) => m!)) < TOO_SLOW_MS) return
    this.switching = true
    const next = LADDER[this.level + 1]!
    try {
      await Promise.all(this.eyes.map((e) => e.open(next, this.sample)))
      this.level++
    } catch { /* остаёмся на том, что работает */ }
    this.eyes.forEach((e) => e.resetTiming())
    this.switching = false
  }

  /** Скорость уже измерена, и смена модели не идёт. */
  get settled() {
    return !this.switching && this.eyes.every((e) => {
      const ms = e.typicalMs
      return ms !== null && (ms < TOO_SLOW_MS || !canGoFaster(this.level))
    })
  }

  stop() {
    this.stopped = true
    this.eyes.forEach((e) => e.close())
    this.stream.getTracks().forEach((t) => t.stop())
    this.video.srcObject = null
    this.video.remove()
  }
}

async function capture(which: MediaTrackConstraints): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false, video: { ...SIZE, ...which },
    })
  } catch (e) {
    const name = e instanceof DOMException ? e.name : ''
    throw new CameraError(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'missing' : name === 'NotReadableError' || name === 'AbortError' ? 'busy' : 'denied')
  }
}
