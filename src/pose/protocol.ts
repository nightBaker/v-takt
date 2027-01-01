export interface InitMsg { type: 'init'; wasm: string; model: string; delegate: 'GPU' | 'CPU' }
export interface FrameMsg { type: 'frame'; id: number; ts: number; bitmap: ImageBitmap }
export type ToWorker = InitMsg | FrameMsg | { type: 'close' }
export type FromWorker =
  | { type: 'ready'; delegate: 'GPU' | 'CPU' }
  | { type: 'error'; message: string }
  /** Точки: x, y (0..1 внутри зоны), видимость; null, если никого нет. */
  | { type: 'pose'; id: number; ms: number; points: Float32Array | null }
