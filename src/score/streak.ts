// Серии точных движений: за постоянство даются добавочные очки.
import type { MoveScore } from './score'

/** С этой оценки («Отлично») движение продолжает серию. */
export const GROWS = 72
/** «Хорошо» серию не рвёт, но и не продолжает. Поэтому случайный промах распознавания её не губит. */
export const HOLDS = 50
const STEPS = [[10, 30], [6, 20], [3, 10]] as const
/** Добавка к очкам за движение, которое стало n-м в серии. */
export const bonusFor = (n: number) => STEPS.find(([from]) => n >= from)?.[1] ?? 0

export interface Tally {
  /** Очки вместе с добавками за серии. */
  points: number
  bonus: number
  /** Текущая и самая длинная серии. */
  streak: number
  longest: number
  /** Добавка за последнее движение. */
  last: number
}

export function tally(scores: readonly MoveScore[]): Tally {
  const t: Tally = { points: 0, bonus: 0, streak: 0, longest: 0, last: 0 }
  for (const s of scores) {
    const value = Math.round(s.total)
    if (value >= GROWS) t.streak++
    else if (value < HOLDS) t.streak = 0
    t.last = value >= GROWS ? bonusFor(t.streak) : 0
    t.bonus += t.last
    t.points += value + t.last
    t.longest = Math.max(t.longest, t.streak)
  }
  return t
}

/** Больше этого за танец не набрать. */
export const ceiling = (moves: number) => tally(Array.from({ length: moves }, () => ({ accuracy: 1, timing: 1, lag: 0, total: 100 }))).points
