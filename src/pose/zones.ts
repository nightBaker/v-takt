// Каждому игроку своя половина кадра с небольшим нахлёстом. Поэтому игроков нельзя перепутать.
export interface Zone { x0: number; x1: number }
const OVERLAP = 0.07

/** Доли ширины исходного (не зеркального) кадра. Игрок 0 стоит слева на экране, то есть справа в исходном кадре. */
export function zoneOf(player: number, players: number): Zone {
  if (players === 1) return { x0: 0, x1: 1 }
  return player === 0 ? { x0: 0.5 - OVERLAP, x1: 1 } : { x0: 0, x1: 0.5 + OVERLAP }
}

/** Таз должен быть в своей половине, иначе это сосед. u: доля ширины в зеркальном кадре. */
export const ownsBody = (player: number, players: number, u: number) =>
  players === 1 || (player === 0 ? u < 0.5 : u > 0.5)
