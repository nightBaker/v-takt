// Само распознавание одного игрока. Работает и в отдельном потоке, и прямо на странице.
import { PoseLandmarker } from '@mediapipe/tasks-vision'
import { POINT, type FromWorker, type ToWorker } from './protocol'

type Send = (m: FromWorker, transfer?: Transferable[]) => void

export class Engine {
  private marker: PoseLandmarker | null = null
  private lastTs = 0
  constructor(private send: Send, private canvas?: HTMLCanvasElement) {}

  async handle(m: ToWorker): Promise<void> {
    if (m.type === 'init') {
      try {
        this.marker = await PoseLandmarker.createFromOptions(
          { wasmLoaderPath: `${m.wasm}/vision_wasm_internal.js`, wasmBinaryPath: `${m.wasm}/vision_wasm_internal.wasm` },
          {
            baseOptions: { modelAssetPath: m.model, delegate: m.delegate },
            runningMode: 'VIDEO', numPoses: 1,
            minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
            ...(this.canvas ? { canvas: this.canvas } : {}),
          },
        )
        this.send({ type: 'ready', delegate: m.delegate })
      } catch (err) {
        this.marker = null
        this.send({ type: 'error', message: text(err) })
      }
    } else if (m.type === 'frame') {
      const t0 = performance.now()
      let points: Float32Array | null = null
      try {
        // Модель требует строго растущее время.
        this.lastTs = Math.max(this.lastTs + 1, m.ts)
        const found = this.marker?.detectForVideo(m.bitmap, this.lastTs)
        const lm = found?.landmarks[0], solid = found?.worldLandmarks[0]
        if (lm && solid) {
          points = new Float32Array(lm.length * POINT)
          lm.forEach((p, i) => points!.set([p.x, p.y, p.visibility ?? 1, solid[i]!.x, solid[i]!.y, -solid[i]!.z], i * POINT))
        }
      } catch (err) {
        this.send({ type: 'error', message: text(err) })
      }
      m.bitmap.close()
      this.send({ type: 'pose', id: m.id, ms: performance.now() - t0, points }, points ? [points.buffer as ArrayBuffer] : [])
    } else this.marker?.close()
  }
}

const text = (e: unknown) => (e instanceof Error ? e.message : String(e))
