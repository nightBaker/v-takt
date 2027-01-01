import type { Body } from './landmarks'

/** Откуда приходят движения: камера или демонстрационные боты. */
export interface PoseSource {
  readonly players: number
  readonly aspect: number
  /** Кадр камеры для показа; у ботов его нет. */
  readonly video: HTMLVideoElement | null
  /** Сколько кадров в секунду реально распознаётся. */
  readonly fps: number
  onBody: (player: number, perfMs: number, body: Body | null) => void
  stop(): void
}
