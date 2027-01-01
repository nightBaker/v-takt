// Насколько строго судить на каждом уровне.
import type { Level } from '../dance/choreo'

export interface Rules {
  /** Сходство направлений по косинусу угла между ними, 2001 ступень от -1 до 1. */
  table: Float32Array
  /** Опоздание в секундах: до perfect точное попадание, от zero очков за такт нет. */
  perfect: number
  zero: number
}

/** Ошибка до free градусов не считается (примерно столько теряет распознавание), от none очков нет. */
function rules(free: number, none: number, perfect: number, zero: number): Rules {
  const table = new Float32Array(2001)
  for (let i = 0; i <= 2000; i++) {
    const deg = (Math.acos(i / 1000 - 1) * 180) / Math.PI
    table[i] = Math.max(0, Math.min(1, 1 - (deg - free) / (none - free)))
  }
  return { table, perfect, zero }
}

export const RULES: Record<Level, Rules> = {
  easy: rules(20, 95, 0.1, 0.42),
  medium: rules(14, 80, 0.07, 0.35),
  hard: rules(13, 72, 0.055, 0.28),
}
