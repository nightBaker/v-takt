// Движения из урока хип-хопа: danceclubajax.ru/hip-hopelements. Названия как на той странице.
// Шестнадцать базовых и ещё тридцать два из других её разделов. У многих там только видео, такие поставлены по другим описаниям или по названию.
// Каждое занимает такт: в одну сторону, середина, в другую, середина. Соседние позы близки,
// поэтому на сложном уровне то же движение идёт вдвое быстрее. Ноги вперёд показаны наискосок, иначе камера их не увидит.
import { mirrorPose as flip, type PoseSpec } from './rig'
import { ON_HIP, arm, feet, foot, pose, shifted, type How, type Seq } from './choreo'

const both = (...a: Parameters<typeof arm>) => ({ armL: arm(...a), armR: arm(...a) })
/** Вправо, середина, влево, середина. */
const sway = (a: PoseSpec, b: PoseSpec, howA?: How, howB?: How): Seq => [[0, a, howA], [1, b, howB], [2, flip(a), howA], [3, flip(b), howB]]

// ---------- 16 базовых ----------
/** Раскачка: пятка назад, потом другое колено вперёд. */
export const STEVE_MARTIN = sway(
  pose({ ...both(58, 44, 2, 8), footL: foot(-0.42, 0.44, -0.2, 34), footR: foot(0.08), hipX: 0.06, hipYaw: 18, spineYaw: 18, spinePitch: 14, headYaw: 24, drop: 0.14 }),
  pose({ ...both(98, 148, 2, 8), footR: foot(0.34, 0.5, 0.1, 50), footL: foot(-0.06), hipX: -0.07, hipYaw: 12, spineYaw: 12, spinePitch: -4, headYaw: 20, drop: 0.02 }),
)
/** Приземлились: кулаки вверх. Колено вверх: руки вниз, как у насоса. */
export const RUNNING_MAN = sway(
  pose({ ...both(64, 122, 8, 14), footR: foot(0.3, 0, 0.16, 34), footL: foot(-0.32, 0.03, -0.18, 30), drop: 0.24, spinePitch: 8 }),
  pose({ ...both(34, 24, 8, 14), footL: foot(-0.33, 0.52, 0.1, 50), footR: foot(0.07), hipX: 0.07, drop: 0.02 }), 'hit',
)
/** Пинок как по мячу, другая рука впереди; потом нога возвращается, а вторая уходит назад. */
export const KICK = sway(
  pose({ armR: arm(50, 62, 8, 14), armL: arm(44, 84, 8, 14), footR: foot(0.1), footL: foot(-0.4, 0.3, -0.24, 30), hipX: 0.07, drop: 0.2, spinePitch: 14 }),
  pose({ armR: arm(66, 132, 8, 14), armL: arm(40, 20, 4, 12), footL: foot(-0.62, 0.44, 0.18, 30), footR: foot(0.06), hipX: 0.09, drop: 0.03, spinePitch: -6, spineRoll: 4 }),
)
/** Нога уходит за спину, другая выбрасывается вперёд; руки закрылись и открылись. */
export const ROGER_RABBIT = sway(
  pose({ ...both(42, -52, 18, 26), footR: foot(-0.04, 0, -0.18, 14), footL: foot(-0.54, 0.26, 0.16, 32), hipX: -0.02, drop: 0.18, spinePitch: 14, spineRoll: 4 }),
  pose({ ...both(78, 50, -2, 6), footL: foot(-0.46, 0.46, -0.16, 40), footR: foot(0.05), hipX: 0.08, drop: 0.03, spinePitch: -10, headPitch: -6 }), 'hop', 'hop',
)
/** Марш: колено вверх, шаг в сторону с отскоком. */
export const ALF = sway(
  pose({ armL: arm(72, 158, 8, 12), armR: arm(34, 42, 6, 14), footR: foot(0.33, 0.54, 0.1, 50), footL: foot(-0.08), hipX: -0.08, spineRoll: 5, drop: 0.02 }),
  shifted(pose({ armL: arm(42, 70, 6, 14), armR: arm(60, 108, 8, 14), footR: foot(0.34, 0, 0, 30), footL: foot(-0.28, 0.2, -0.14, 30), hipX: 0.25, drop: 0.23 }), 0.06),
)
const APART = pose({ ...both(60, 52), footL: foot(-0.47, 0, 0, 36), footR: foot(0.47, 0, 0, 36), drop: 0.26 })
const KNOT = pose({ ...both(30, -46, 20, 24), footL: foot(0.19, 0, 0.1, 26), footR: foot(-0.19, 0, -0.08, 26), drop: 0.1 })
/** Прыжки: ноги врозь, крест-накрест. */
export const KRISS_KROSS: Seq = [[0, APART, 'hop'], [1, KNOT, 'hop'], [2, APART, 'hop'], [3, flip(KNOT), 'hop']]
/** Шаг наружу и прыжком ноги вместе. */
export const SHAMROCK = sway(
  pose({ armR: arm(80, 92), armL: arm(40, -42, 14, 24), footR: foot(0.56, 0, 0, 40), footL: foot(-0.2, 0.03, 0, 10), hipX: 0.24, hipYaw: -14, spineRoll: 6, headYaw: 24, drop: 0.27 }),
  pose({ ...both(48, 34, 4, 12), footR: foot(0.07), footL: foot(-0.3, 0.32, -0.1, 44), hipX: 0.06, drop: 0.02 }), 'swing', 'hop',
)
/** Носок впереди, ладонь замахивается широко и проходит мимо. */
export const PARTY_DUKE = sway(
  pose({ armR: arm(106, 136, 0, 6), armL: arm(40, -34, 14, 22), footR: foot(0.5, 0.05, 0.16, 36), footL: foot(-0.12), hipX: -0.1, hipYaw: -18, spineYaw: -14, spineRoll: -7, headYaw: 20, drop: 0.17 }),
  pose({ ...both(48, 30, 10, 16), footL: foot(-0.1), footR: foot(0.33, 0.38, -0.04, 46), hipX: -0.05, drop: 0.08, spinePitch: 8 }), 'hop',
)
/** Шаг, и рука тянет за ниточку колено второй ноги внутрь. */
export const MONESTARY = sway(
  pose({ armL: arm(70, 96, 6, 12), armR: arm(34, 40, 6, 14), footR: foot(0.46, 0, 0, 36), footL: foot(-0.26, 0.02, 0, 14), hipX: 0.18, spineRoll: 4, drop: 0.24 }),
  pose({ armL: arm(88, -8, 8, 16), armR: arm(42, 56, 6, 14), footR: foot(0.26, 0, 0, 24), footL: foot(-0.2, 0.26, 0.02, -64), hipX: 0.2, spineRoll: 9, shrug: 0.02, drop: 0.06 }), 'swing', 'hit',
)
/** Скольжение вбок: руки уходят в обратную сторону, голова смотрит вперёд по ходу. */
export const BART_SIMPSON = sway(
  shifted(pose({ armL: arm(64, 78, 6, 12), armR: arm(-28, -56, 30, 24), footR: foot(0.48, 0, 0, 46), footL: foot(-0.34, 0.02, 0, 4), hipX: 0.2, hipYaw: -16, spineRoll: -6, headYaw: 34, drop: 0.26 }), 0.06),
  shifted(pose({ ...both(22, 12, 8, 16), footR: foot(0.08), footL: foot(-0.13, 0.16, 0, 44), hipX: 0.05, drop: 0.04 }), 0.18), 'swing', 'flow',
)
/** Колено в сторону, локоть к нему; приземлились широко. Описания на странице нет, это наш вариант. */
export const BOBBY_BROWN = sway(
  pose({ armR: arm(66, -16, 6, 16), armL: arm(92, 152, 2, 8), footR: foot(0.4, 0.58, 0.04, 62), footL: foot(-0.08), hipX: -0.1, spineRoll: 10, headYaw: 16, drop: 0.02 }),
  pose({ ...both(56, 60, 6, 12), footL: foot(-0.42, 0, 0, 40), footR: foot(0.42, 0, 0, 40), drop: 0.3, spinePitch: 8 }), 'hop', 'hit',
)
/** Носки вправо, пятка и носок; потом влево. */
export const HAPPY_FEET = sway(
  pose({ armR: arm(58, 84, 6, 12), armL: arm(-12, -52, 28, 24), footR: foot(0.3, 0.02, 0.02, 64), footL: foot(-0.2, 0.07, -0.02, -58), hipYaw: -26, hipX: 0.1, spineRoll: -5, headYaw: 34, drop: 0.07 }),
  pose({ armR: arm(38, 48, 6, 12), armL: arm(16, -14, 18, 22), footR: foot(0.3, 0, 0.02, 56), footL: foot(-0.2, 0.03, -0.02, -48), hipYaw: -16, hipX: 0.06, headYaw: 20, drop: 0.25 }), 'hop',
)
/** Прыжок вбок с прямой ногой на весу, в середине эта нога прячется назад. */
export const SPONGE_BOB = sway(
  pose({ ...both(76, 80), footR: foot(0.68, 0.34, 0.04, 36), footL: foot(-0.14), hipX: -0.14, spineRoll: -6, drop: 0.05 }),
  pose({ ...both(48, -16, 10, 20), footR: foot(0.26, 0.44, -0.2, 40), footL: foot(-0.03), hipX: -0.03, drop: 0.18 }), 'hop', 'hop',
)
/** Мах ногой и удар противоположной рукой, отскок. */
export const PARTY_MACHINE = sway(
  pose({ armL: arm(100, 104), armR: arm(44, -42, 12, 22), footR: foot(0.6, 0.45, 0.14, 34), footL: foot(-0.06), hipX: -0.1, spineYaw: 14, spineRoll: -6, drop: 0.03 }),
  pose({ ...both(52, 14, 8, 16), footL: foot(-0.12, 0, 0, 34), footR: foot(0.14, 0, 0, 34), drop: 0.25, spinePitch: 12 }), 'hit', 'hop',
)
/** Два пинка наискосок и прыжок в ту же сторону на обе ноги: «раз-и-два». */
export const ATL_STOMP: Seq = (() => {
  const kick = pose({ armL: arm(64, 128, 8, 12), armR: arm(38, 26, 4, 12), footR: foot(0.6, 0.4, 0.16, 34), footL: foot(-0.06), hipX: -0.09, spineRoll: -4, drop: 0.05 })
  const again = { ...kick, armL: arm(50, 80, 8, 14), footR: foot(0.32, 0.36, 0.12, 44), drop: 0.1 }
  const land = shifted(pose({ ...both(58, 24, 8, 14), footL: foot(-0.38, 0, 0, 38), footR: foot(0.38, 0, 0, 38), drop: 0.3, spinePitch: 14 }), 0.1)
  return [[0, kick], [0.5, again], [1, land, 'hop'], [2, flip(kick)], [2.5, flip(again)], [3, flip(land), 'hop']]
})()
/** Плечо и кулак тянут вверх, как будто за одежду; потом вниз. */
export const REEBOK = sway(
  pose({ armR: arm(90, -98, 12, 24), armL: arm(36, 44, 6, 14), footR: foot(0.16), footL: foot(-0.4, 0.28, -0.14, 36), hipX: 0.13, spineRoll: -7, shrug: 0.03, headYaw: 16, drop: 0.02 }),
  pose({ ...both(44, -26, 12, 20), footL: foot(-0.3, 0.05, -0.14, 20), footR: foot(0.22, 0, 0.16, 40), hipX: 0.06, drop: 0.24, spinePitch: 14 }), 'hit',
)

// ---------- old school ----------
export const TWO_STEP = sway(
  pose({ armR: arm(66, 94, 6, 12), armL: arm(36, -46, 16, 24), footR: foot(0.48, 0, 0, 34), footL: foot(-0.24, 0.02, 0, 12), hipX: 0.2, spineRoll: 5, headYaw: 14, drop: 0.16 }),
  shifted(pose({ ...both(40, 4, 10, 18), footR: foot(0.12, 0, 0, 24), footL: foot(-0.12, 0.2, 0, 50), hipX: 0.08, drop: 0.18, spinePitch: 5 }), 0.1),
)
/** Руки плывут: одна поднимается у плеча, другая уходит вниз; колени с акцентом вниз. */
export const SMURF = sway(
  pose({ armR: arm(92, 156, 4, 10), armL: arm(32, 54, 6, 14), footR: foot(0.22, 0, 0, 24), footL: foot(-0.34, 0.24, -0.04, 46), hipX: 0.15, hipRoll: -6, spineRoll: -6, spinePitch: 8, drop: 0.08 }),
  pose({ armR: arm(66, 86, 14, 20), armL: arm(56, 92, 8, 14), footL: foot(-0.22, 0, 0, 52), footR: foot(0.22, 0, 0, 52), spinePitch: 15, headPitch: 8, drop: 0.27 }),
)
/** Кулаки вместе чертят круг параллельно полу. */
export const CABBAGE_PATCH: Seq = (() => {
  const side = pose({ armR: arm(74, 62, 8, 14), armL: arm(-26, -66, 32, 24), hipX: 0.19, hipRoll: -9, spineRoll: 8, spineYaw: -10, footR: foot(0.3, 0, 0, 36), footL: foot(-0.36, 0.18, 0, 30), drop: 0.17 })
  const near = pose({ ...both(54, -44, 18, 28), ...feet(0.3), shrug: 0.03, drop: 0.07, spinePitch: -4 })
  const far = pose({ ...both(24, -34, 26, 26), footL: foot(-0.34, 0, 0, 42), footR: foot(0.34, 0, 0, 42), drop: 0.3, spinePitch: 12 })
  return [[0, side, 'flow'], [1, near, 'flow'], [2, flip(side), 'flow'], [3, far, 'flow']]
})()
/** Вполоборота, переднее колено щёлкает, руки меняются: верхняя ладонь и нижняя. */
export const PREP: Seq = (() => {
  const a = pose({ armR: arm(84, 170, 4, 8), armL: arm(44, 76, 6, 14), footR: foot(0.36, 0.34, 0.12, 48), footL: foot(-0.14), hipX: -0.11, hipYaw: -20, spineYaw: -18, spineRoll: -7, headYaw: 24, drop: 0.1 })
  const b = { ...a, armL: arm(84, 170, 4, 8), armR: arm(44, 76, 6, 14), footR: foot(0.34, 0, 0.14, 40), hipX: 0.06, spineRoll: 5, drop: 0.2 }
  return [[0, a, 'hit'], [1, b, 'hit'], [2, flip(b), 'hit'], [3, flip(a), 'hit']]
})()
/** Качнулись, плечо вниз: одна ладонь у уха, другая у противоположного плеча. */
export const WOP = sway(
  pose({ armR: arm(104, 196, 4, 10), armL: arm(56, -112, 16, 26), footR: foot(0.22, 0, 0, 34), footL: foot(-0.52, 0.03, 0.04, 30), hipX: 0.16, hipRoll: -8, spineRoll: 13, headRoll: 8, drop: 0.27 }),
  pose({ ...both(74, -146, 10, 18), ...feet(0.16), drop: 0.02, headPitch: -4 }),
)
/** Конькобежец: нога толкается в сторону, руки машут навстречу. */
export const SKATE = sway(
  pose({ armR: arm(-30, -54, 30, 24), armL: arm(66, 60, 4, 10), footL: foot(-0.64, 0.14, -0.06, 24), footR: foot(0.16, 0, 0, 34), hipX: 0.17, spineRoll: 12, spinePitch: 12, headYaw: 20, drop: 0.24 }),
  pose({ ...both(34, 18, 8, 14), footR: foot(0.07), footL: foot(-0.2, 0.18, -0.08, 40), hipX: 0.06, drop: 0.08, spinePitch: 8 }), 'flow', 'flow',
)
/** Ноги вместе, твист в стороны. */
export const EGYPTIAN_TWIST = sway(
  pose({ armR: arm(88, 158, 2, 6), armL: arm(64, 50, 4, 10), footL: foot(-0.13, 0.05, 0, -62), footR: foot(0.13, 0, 0, 62), hipX: 0.02, hipYaw: -32, hipRoll: -5, spineYaw: 12, spineRoll: -6, headYaw: 18, drop: 0.28 }),
  pose({ ...both(76, 104, 4, 8), ...feet(0.09), drop: 0.03 }),
)
/** Крест-накрест прыжком, затем таз назад и руки за ним. */
export const HUMPTY: Seq = (() => {
  const back = pose({ ...both(70, 46, -6, 4), footL: foot(-0.45, 0, 0, 44), footR: foot(0.45, 0, 0, 44), drop: 0.34, spinePitch: 22, headPitch: -10, hipX: 0.05 })
  return [[0, KNOT, 'hop'], [1, back, 'hop'], [2, flip(KNOT), 'hop'], [3, flip(back), 'hop']]
})()

// ---------- middle school ----------
/** Колени наружу и внутрь. */
export const BUTTERFLY: Seq = (() => {
  const open = (hipX: number) => pose({ ...both(70, 78, 4, 10), footL: foot(-0.33, 0, 0, 66), footR: foot(0.33, 0, 0, 66), hipX, drop: 0.36 })
  const shut = pose({ ...both(40, -30, 16, 22), footL: foot(-0.33, 0.03, 0, -64), footR: foot(0.33, 0.03, 0, -64), drop: 0.17, spinePitch: 8 })
  return [[0, open(0.1)], [1, shut], [2, open(-0.1)], [3, shut]]
})()
/** Шаг крест-накрест вперёд, руки скрещены; отшаг, и руки раскрылись наискосок. */
export const INDIAN_STEP = sway(
  pose({ ...both(34, -64, 22, 26), footR: foot(-0.26, 0, 0.18, 20), footL: foot(0.02, 0.03, -0.1, 34), hipX: -0.11, hipYaw: 14, spineYaw: 12, spinePitch: 10, drop: 0.2 }),
  pose({ armR: arm(116, 128, 0, 6), armL: arm(56, 46, 2, 8), footL: foot(-0.14, 0, 0, 20), footR: foot(0.5, 0.26, 0.06, 36), hipX: -0.1, spineRoll: -6, spinePitch: -4, headYaw: 16, drop: 0.06 }), 'swing', 'hop',
)
/** Одна рука наискосок вверх, другая, скрестить перед собой. */
export const WU_CHUNG: Seq = (() => {
  const up = pose({ armR: arm(132, 134, 2, 4), armL: arm(40, -34, 12, 22), hipX: 0.2, hipRoll: -8, spineRoll: -5, headYaw: 22, footR: foot(0.32, 0, 0, 36), footL: foot(-0.42, 0.04, 0, 20), drop: 0.18 })
  const two = { ...pose({}), ...flip(up), armR: arm(118, 128, 2, 4) }
  const block = pose({ ...both(54, -126, 22, 26), footL: foot(-0.44, 0, 0, 44), footR: foot(0.44, 0, 0, 44), drop: 0.34, spinePitch: 8 })
  return [[0, up, 'hit'], [1, two, 'hit'], [2, block, 'hit']]
})()
/** Пинок, носок назад, переступить. */
export const KICK_BALL_CHANGE = sway(
  pose({ armL: arm(70, 134, 6, 12), armR: arm(40, 30, 4, 12), footR: foot(0.6, 0.42, 0.16, 34), footL: foot(-0.06), hipX: -0.1, spinePitch: -6, drop: 0.05 }),
  pose({ armL: arm(42, 42, 4, 12), armR: arm(60, 110, 8, 14), footR: foot(0.34, 0.06, -0.24, 30), footL: foot(-0.24, 0, 0.1, 30), hipX: -0.03, hipYaw: 14, spinePitch: 12, drop: 0.27 }),
)
/** Ведём мяч, ведём, бросок в прыжке. */
export const BASKETBALL: Seq = (() => {
  const low = pose({ armR: arm(54, 14, 10, 20), armL: arm(56, 78, 6, 12), footL: foot(-0.44, 0, 0, 38), footR: foot(0.36, 0, 0, 40), hipX: 0.1, spineRoll: 7, spinePitch: 12, headYaw: 12, drop: 0.32 })
  const high = { ...low, armR: arm(70, 58, 10, 18), footL: foot(-0.32, 0.2, 0, 40), hipX: 0.27, drop: 0.14, spineRoll: 3 }
  const shot = pose({ armR: arm(156, 176, 4, 8), armL: arm(118, 168, 4, 8), footL: foot(-0.1), footR: foot(0.34, 0.5, 0.06, 50), hipX: -0.07, headPitch: -10, drop: 0.02 })
  return [[0, low, 'hit'], [1, high], [2, low, 'hit'], [3, shot, 'hop']]
})()
export const GUITAR: Seq = (() => {
  const base = { footL: foot(-0.34, 0.46, 0.06, 52), footR: foot(0.1), drop: 0.04, spineRoll: -5, headYaw: -14, hipX: 0.1 }
  const high = pose({ ...base, armL: arm(112, 134, 4, 6), armR: arm(44, -58, 8, 22) })
  const low = pose({ ...base, armL: arm(98, 112, 4, 6), armR: arm(26, 6, 12, 16), footL: foot(-0.46, 0, 0, 40), footR: foot(0.38, 0, 0, 36), drop: 0.28, hipX: -0.06, spineRoll: 2 })
  return [[0, high], [1, low, 'hit'], [2, high], [3, low, 'hit']]
})()

// ---------- new school ----------
/** Рука выстреливает в сторону, колени и бёдра поворачиваются за ней. */
export const WALK_IT_OUT = sway(
  pose({ armR: arm(90, 92), armL: arm(54, -62, 12, 24), footR: foot(0.42, 0, 0, 58), footL: foot(-0.3, 0.06, 0, -56), hipX: 0.17, hipYaw: -22, spineRoll: 5, headYaw: 30, drop: 0.26 }),
  pose({ ...both(58, 2, 10, 18), footR: foot(0.14), footL: foot(-0.28, 0.24, 0, 46), hipX: 0.09, drop: 0.04 }), 'hit',
)
/** Линия перед грудью на шаг в сторону, приставили: локти вверх, кисти вниз. */
export const ROBOCOP = sway(
  pose({ armR: arm(86, -90, 10, 16), armL: arm(86, 88, 2, 4), footR: foot(0.46, 0, 0, 30), footL: foot(-0.3, 0, 0, 20), hipX: 0.16, headYaw: 30, drop: 0.2 }),
  pose({ ...both(90, 0, 2, 4), footR: foot(0.08), footL: foot(-0.3, 0.44, 0.06, 48), hipX: 0.07, headYaw: 0, drop: 0.03 }), 'hit', 'hit',
)
const ripple = (l: readonly [number, number], r: readonly [number, number], lean: number, drop: number) =>
  pose({ armL: arm(l[0], l[1], 2, 4), armR: arm(r[0], r[1], 2, 4), spineRoll: lean, hipX: -lean / 38, footL: foot(-0.3, Math.max(0, -lean - 3) * 0.08, 0, 36), footR: foot(0.3, Math.max(0, lean - 3) * 0.08, 0, 36), drop: drop + 0.08 })
const CREST = ripple([88, 138], [90, 88], -6, 0.05), ELBOW = ripple([128, 62], [86, 84], -3, 0.08)
/** Волна от одной кисти к другой. */
export const ARM_WAVE: Seq = [[0, CREST, 'flow'], [1, ELBOW, 'flow'], [2, flip(ELBOW), 'flow'], [3, flip(CREST), 'flow']]
const SWUNG = pose({ armR: arm(44, 42, 10, 12), armL: arm(-36, -40, 20, 18), hipX: -0.17, hipRoll: 12, spineRoll: 3, footL: foot(-0.2, 0, 0, 34), footR: foot(0.3, 0.2, 0, 42), drop: 0.13 })
/** Руки в одну сторону, бёдра в другую. */
export const FLOSS: Seq = [[0, SWUNG], [1, flip(SWUNG)], [2, SWUNG], [3, flip(SWUNG)]]
/** Рука над головой качнулась и ударила в сторону. */
export const WHIP: Seq = (() => {
  const a = pose({ armR: arm(166, 176, 2, 6), armL: arm(34, 22, 6, 14), hipX: 0.2, hipRoll: -9, spineRoll: -7, footR: foot(0.28, 0, 0, 34), footL: foot(-0.38, 0.1, 0, 36), drop: 0.16 })
  const b = pose({ armR: arm(150, 158, 2, 6), armL: arm(44, 34, 6, 14), hipX: -0.2, hipRoll: 9, spineRoll: 8, footL: foot(-0.28, 0, 0, 34), footR: foot(0.38, 0.1, 0, 36), drop: 0.16 })
  const hit = pose({ armR: arm(90, 92), armL: arm(50, -60, 8, 22), hipX: 0.12, spineRoll: 7, headYaw: 30, footL: foot(-0.5, 0, 0, 36), footR: foot(0.46, 0, 0, 50), drop: 0.36 })
  return [[0, a], [1, b], [2, hit, 'hit']]
})()
/** Ладонь по волосам и назад. */
export const DOUGIE = sway(
  pose({ armR: arm(116, 222, 2, 8), armL: arm(32, 68, 6, 14), hipX: -0.16, hipRoll: 9, spineRoll: -9, headRoll: -10, footL: foot(-0.18, 0, 0, 30), footR: foot(0.46, 0.03, 0.04, 34), drop: 0.16 }),
  pose({ armR: arm(70, 126, 8, 14), armL: arm(48, 18, 6, 14), hipX: 0.19, hipRoll: -8, spineRoll: 8, headRoll: 6, footR: foot(0.26, 0, 0, 38), footL: foot(-0.2, 0.22, 0, 46), drop: 0.2 }), 'flow', 'flow',
)

// ---------- ещё двенадцать с той же страницы: для рока, латино, диско и электро ----------
/** Обе руки машут в сторону, нога выбрасывается в другую; в середине колени внутрь. */
export const CHARLESTON = sway(
  pose({ armR: arm(84, 98, 4, 10), armL: arm(-26, -56, 32, 24), footL: foot(-0.58, 0.36, 0.12, 34), footR: foot(0.07), hipX: 0.1, spineRoll: 5, headYaw: 14, drop: 0.05 }),
  pose({ ...both(46, 10, 10, 18), footL: foot(-0.24, 0.03, 0, -62), footR: foot(0.24, 0.03, 0, -62), drop: 0.24, spinePitch: 10 }), 'swing', 'hop',
)
/** Голова и корпус вниз, рука с «козой» остаётся вверху; потом откинуться назад. */
export const HEAD_BANG = sway(
  pose({ armR: arm(122, 146, 8, 12), armL: arm(58, -34, 8, 18), footL: foot(-0.46, 0, 0, 40), footR: foot(0.46, 0, 0, 40), drop: 0.32, spinePitch: 26, headPitch: 24 }),
  pose({ armR: arm(150, 170, 2, 6), armL: arm(46, 30, 4, 12), footR: foot(0.12), footL: foot(-0.4, 0.38, 0.06, 48), hipX: 0.1, drop: 0.02, spinePitch: -8, headPitch: -14 }), 'hit',
)
/** Ап-рок: шаг накрест, руки распахнулись; присели, кулаки к животу. */
export const BROOKLYN_ROCK = sway(
  pose({ armR: arm(100, 104, 2, 6), armL: arm(84, 78, 2, 6), footR: foot(-0.24, 0, 0.18, 22), footL: foot(0.02, 0.03, -0.1, 34), hipX: -0.1, hipYaw: 16, spineRoll: -5, headYaw: 16, drop: 0.08 }),
  pose({ ...both(44, -52, 18, 26), footL: foot(-0.44, 0, 0, 42), footR: foot(0.44, 0, 0, 42), drop: 0.34, spinePitch: 16 }), 'hop', 'hit',
)
/** Ладонь тянется к стопе, поднятой перед собой, потом та же нога выбрасывается наружу. */
export const KID_N_PLAY = sway(
  pose({ armL: arm(24, -40, 26, 26), armR: arm(98, 146, 2, 8), footR: foot(0.1, 0.46, 0.18, 66), footL: foot(-0.1), hipX: -0.08, spinePitch: 14, spineRoll: -4, drop: 0.12 }),
  pose({ armL: arm(74, 106, 4, 10), armR: arm(60, 70, 4, 10), footR: foot(0.6, 0.32, -0.04, 40), footL: foot(-0.08), hipX: -0.11, spineRoll: -6, drop: 0.03 }), 'hop', 'hop',
)
/** Нога накрест с поворотом пятки, сцепленные руки уходят в обратную сторону. */
export const SUSIE_Q = sway(
  pose({ armR: arm(68, 54, 6, 12), armL: arm(-28, -62, 34, 26), footR: foot(-0.24, 0, 0.16, 18), footL: foot(0.03, 0.04, -0.08, -46), hipX: -0.11, hipYaw: 22, spineRoll: 6, headYaw: -14, drop: 0.2 }),
  pose({ ...both(30, -18, 22, 24), footL: foot(-0.36, 0, 0, 52), footR: foot(0.02, 0.05, 0, 24), hipX: -0.17, drop: 0.05 }), 'swing', 'flow',
)
/** Ноги чертят букву V: наружу по одной, внутрь по одной, руки за ними. */
export const V_STEP: Seq = (() => {
  const UP = arm(128, 136, 2, 6), LOW = arm(46, 74, 6, 14)
  return [
    [0, pose({ armR: UP, armL: LOW, footR: foot(0.46, 0, 0.1, 40), footL: foot(-0.14, 0.03), hipX: 0.16, spineRoll: 4, headYaw: 14, drop: 0.14 })],
    [1, pose({ armR: UP, armL: UP, footR: foot(0.46, 0, 0.1, 40), footL: foot(-0.46, 0, 0.1, 40), drop: 0.26 })],
    [2, pose({ armR: LOW, armL: UP, footR: foot(0.12, 0.2, 0, 44), footL: foot(-0.44, 0, 0.1, 40), hipX: -0.32, spineRoll: -4, headYaw: -14, drop: 0.14 })],
    [3, pose({ armR: LOW, armL: LOW, footR: foot(0.12), footL: foot(-0.12), drop: 0.04 })],
  ]
})()
/** Низкая стойка, бёдра в сторону, локти ходят вверх и вниз. */
export const PEPPER_SEED = sway(
  pose({ armR: arm(100, 64, 4, 10), armL: arm(56, -12, 8, 16), hipX: 0.19, hipRoll: -11, spineRoll: 9, footR: foot(0.36, 0, 0, 48), footL: foot(-0.42, 0.06, 0, 44), headYaw: 12, drop: 0.34 }),
  pose({ ...both(64, 46, 6, 12), footL: foot(-0.3, 0, 0, 36), footR: foot(0.32, 0, 0, 40), drop: 0.1 }), 'hit',
)
/** Хлопок над головой с поднятым коленом, потом топнуть широко. */
export const THUNDER_CLAP = sway(
  pose({ ...both(152, 190, 2, 6), footR: foot(0.36, 0.52, 0.08, 52), footL: foot(-0.08), hipX: -0.09, headPitch: -6, drop: 0.02 }),
  pose({ ...both(88, 96, 2, 6), footL: foot(-0.44, 0, 0, 40), footR: foot(0.44, 0, 0, 40), drop: 0.3, spinePitch: 8 }), 'hop', 'hit',
)
/** Выпад, палец вперёд и в сторону, как на плакате; потом кулак к плечу. */
export const UNCLE_SAM = sway(
  pose({ armR: arm(92, 92, 4, 6), armL: arm(50, -34, -2, 14), footR: foot(0.56, 0, 0.06, 44), footL: foot(-0.32, 0, 0, 22), hipX: 0.16, spineRoll: 4, headYaw: 28, drop: 0.28 }),
  pose({ armR: arm(66, 150, 6, 12), armL: arm(50, 20, 4, 12), footR: foot(0.3, 0.46, 0.08, 50), footL: foot(-0.08), hipX: -0.08, headYaw: 14, drop: 0.03 }), 'hit',
)
/** Присядка: нога вперёд и в сторону, руки раскрыты; в середине руки сложены. */
export const KAZOTSKY = sway(
  pose({ ...both(90, 84, 2, 6), footR: foot(0.62, 0.22, 0.14, 34), footL: foot(-0.1, 0, 0, 34), hipX: -0.1, spinePitch: -4, drop: 0.24 }),
  pose({ ...both(62, -72, 18, 26), footL: foot(-0.2, 0, 0, 50), footR: foot(0.2, 0, 0, 50), drop: 0.36, spinePitch: 8 }), 'hop', 'hop',
)
/** «Дождь» сверху вниз, скрестить и расчистить место вокруг. */
export const CHICKEN_NOODLE: Seq = [
  [0, pose({ ...both(138, 150, 2, 6), footL: foot(-0.34, 0.46, 0.06, 50), footR: foot(0.08), hipX: 0.09, headPitch: -6, drop: 0.02 })],
  [1, pose({ ...both(56, 50, 8, 14), footL: foot(-0.4, 0, 0, 40), footR: foot(0.4, 0, 0, 40), drop: 0.3, spinePitch: 12 }), 'hit'],
  [2, pose({ ...both(32, -50, 22, 26), footL: foot(-0.1), footR: foot(0.12, 0.05), drop: 0.1 })],
  [3, pose({ ...both(84, 92, 2, 6), footR: foot(0.54, 0.1, 0, 40), footL: foot(-0.12), hipX: -0.06, spineRoll: -4, drop: 0.16 })],
]
/** Наклон вправо, влево и встать. */
export const WOBBLE: Seq = (() => {
  const side = pose({ armR: arm(96, 148, 4, 10), armL: arm(40, 24, 6, 14), hipX: 0.21, hipRoll: -9, spineRoll: 11, spinePitch: 10, footR: foot(0.38, 0, 0, 46), footL: foot(-0.42, 0.06, 0, 36), drop: 0.3 })
  return [[0, side], [1, flip(side)], [2, pose({ ...both(70, 76, 4, 10), ...feet(0.42), drop: 0.34, spinePitch: 20 }), 'hop'], [3, pose({ ...both(112, 168, 2, 6), ...feet(0.1), drop: 0.02 }), 'hop']]
})()

// ---------- финалы ----------
/** Прыжок, замок, руки крест-накрест на груди. */
export const BBOY: Seq = [
  [0, pose({ ...both(140, 152, 2, 4), footL: foot(-0.46, 0, 0, 36), footR: foot(0.46, 0, 0, 36), drop: 0.2 }), 'hop'],
  [1, pose({ ...both(64, -18, 12, 22), footL: foot(-0.38, 0, 0, 44), footR: foot(0.38, 0, 0, 44), drop: 0.34, spinePitch: 18, headPitch: -4 }), 'hit'],
  [2, pose({ armR: arm(30, -116, 28, 26), armL: arm(30, -106, 20, 22), spinePitch: -10, spineRoll: -5, spineYaw: 14, headYaw: 16, headPitch: -8, footR: foot(0.52, 0, 0.06, 40), footL: foot(-0.26), hipX: -0.08, drop: 0.18 }), 'hit'],
]
/** Сжаться и указать в небо. */
export const FINALE: Seq = [
  [0, pose({ ...both(34, -84, 26, 26), footL: foot(-0.32, 0, 0, 44), footR: foot(0.32, 0, 0, 44), drop: 0.32, spinePitch: 12, headPitch: 10 })],
  [2, pose({ armR: arm(158, 158, 2, 2), armL: ON_HIP, hipX: 0.1, hipRoll: -8, spineRoll: 6, headYaw: 18, headPitch: -6, footR: foot(0.48, 0, 0, 44), footL: foot(-0.42, 0.02, 0, 20), drop: 0.2 }), 'hit'],
]
