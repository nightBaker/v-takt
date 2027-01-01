// Одинаковый разговор с распознаванием, где бы оно ни работало.
import type { Engine } from './engine'
import type { FromWorker, ToWorker } from './protocol'

export interface Port {
  onmessage: ((e: { data: FromWorker }) => void) | null
  onerror: ((e: { message?: string }) => void) | null
  postMessage(m: ToWorker, transfer?: Transferable[]): void
  terminate(): void
}

/** Запасной вариант для браузеров, где в отдельном потоке нет WebGL (старый Safari). */
export class PagePort implements Port {
  onmessage: Port['onmessage'] = null
  onerror: Port['onerror'] = null
  private engine: Promise<Engine> | null = null
  private dead = false

  postMessage(m: ToWorker) {
    this.engine ??= import('./engine').then(({ Engine }) =>
      new Engine((data) => { if (!this.dead) this.onmessage?.({ data }) }, document.createElement('canvas')))
    // Короткая пауза между кадрами, чтобы страница успевала рисовать.
    this.engine.then((e) => setTimeout(() => { if (!this.dead) void e.handle(m) }, 0), (e: unknown) => this.onerror?.({ message: String(e) }))
  }
  terminate() {
    this.dead = true
    void this.engine?.then((e) => e.handle({ type: 'close' }))
  }
}

/** Может ли отдельный поток пользоваться видеоускорителем. */
export const workersCanDraw = () => {
  try { return typeof OffscreenCanvas !== 'undefined' && new OffscreenCanvas(1, 1).getContext('webgl2') !== null } catch { return false }
}
