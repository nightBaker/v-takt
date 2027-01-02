// Насколько строго судить на каждом уровне.
import type { Level } from '../dance/choreo'

export interface Rules {
  /** Сходство направлений по косинусу угла между ними, 2001 ступень от -1 до 1. */
  table: Float32Array
  /** То же для частей тела, которые смотрят к зрителю или от него: их камера видит хуже. */
  deep: Float32Array
  /** Опоздание в секундах: до perfect точное попадание, от zero очков за такт нет. */
  perfect: number
  zero: number
}

/** Ошибка до free градусов не считается (примерно столько теряет распознавание), от none очков нет. */
function similarity(free: number, none: number): Float32Array {
  const table = new Float32Array(2001)
  for (let i = 0; i <= 2000; i++) {
    const deg = (Math.acos(i / 1000 - 1) * 180) / Math.PI
    table[i] = Math.max(0, Math.min(1, 1 - (deg - free) / (none - free)))
  }
  return table
}
/** На столько градусов распознавание теряет больше, когда рука или нога направлена к камере. */
const DEEPER = 9
const rules = (free: number, none: number, perfect: number, zero: number): Rules =>
  ({ table: similarity(free, none), deep: similarity(free + DEEPER, none + DEEPER / 2), perfect, zero })

export const RULES: Record<Level, Rules> = {
  easy: rules(21, 95, 0.1, 0.42),
  medium: rules(15, 80, 0.07, 0.35),
  hard: rules(13, 72, 0.055, 0.28),
}
