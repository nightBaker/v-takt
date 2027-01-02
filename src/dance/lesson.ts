// Движения из урока хип-хопа: danceclubajax.ru/hip-hopelements. Названия как на той странице.
// Шестнадцать базовых и ещё тридцать два из других её разделов. У многих там только видео, такие поставлены по другим описаниям или по названию.
// Каждое занимает такт: в одну сторону, середина, в другую, середина. Соседние позы близки,
// поэтому на сложном уровне то же движение идёт вдвое быстрее. Шаги, пинки и удары идут туда же, куда в танце:
// вперёд и назад (z ступни, наклон руки f, hipZ) или вбок. Рук за спиной нет: камера принимает их за руки впереди.
import { mirrorPose as flip, type PoseSpec } from './rig'
import { ON_HIP, arm, feet, foot, pose, shifted, type How, type Seq } from './choreo'

const both = (...a: Parameters<typeof arm>) => ({ armL: arm(...a), armR: arm(...a) })
/** Рука ходит вперёд и назад, как при ходьбе: 0 вниз, 90 прямо вперёд, больше 90 вперёд и вверх, меньше нуля назад. */
const fore = (ua: number, fa: number, out = 10) => arm(out, out, ua, fa)
const bothFore = (...a: Parameters<typeof fore>) => ({ armL: fore(...a), armR: fore(...a) })
/** Вправо, середина, влево, середина. */
const sway = (a: PoseSpec, b: PoseSpec, howA?: How, howB?: How): Seq => [[0, a, howA], [1, b, howB], [2, flip(a), howA], [3, flip(b), howB]]

// ---------- 16 базовых ----------
/** Раскачка: пятка назад, потом другое колено вперёд. */
export const STEVE_MARTIN = sway(
  pose({ ...bothFore(-24, 26, 16), footL: foot(-0.13, 0.4, -0.44), footR: foot(0.1), hipX: 0.05, turn: 10, spinePitch: 16, headPitch: -6, drop: 0.14 }),
  pose({ ...bothFore(62, 104, 14), footR: foot(0.15, 0.52, 0.3), footL: foot(-0.08), hipX: -0.06, turn: 10, spinePitch: -6, drop: 0.02 }),
)
/** Колено вверх: кулаки к плечам. Приземлились в широкий шаг вполоборота: руки внизу. Сверено с видео. */
export const RUNNING_MAN = sway(
  pose({ ...bothFore(26, 116, 12), footL: foot(-0.2, 0.46, 0.24, 24), footR: foot(0.08), hipX: 0.04, turn: -6, spineRoll: 4, drop: 0.03 }),
  pose({ ...bothFore(16, 32, 18), footL: foot(-0.1, 0, 0.3), footR: foot(0.16, 0.06, -0.5), hipX: -0.04, turn: -32, drop: 0.24, spinePitch: 8 }), 'hop', 'hop',
)
/** Пинок как по мячу, другая рука впереди; потом нога возвращается, а вторая уходит назад. */
export const KICK = sway(
  pose({ armR: fore(-16, 30, 18), armL: fore(64, 92, 14), footR: foot(0.1), footL: foot(-0.14, 0.34, -0.46), hipX: 0.05, turn: -12, drop: 0.16, spinePitch: 16, headPitch: -8 }),
  pose({ armR: fore(88, 102, 14), armL: fore(-20, 26, 18), footL: foot(-0.1, 0.48, 0.68), footR: foot(0.07), hipX: 0.05, turn: 14, drop: 0.03, spinePitch: -10 }), 'swing', 'hit',
)
/** Нога уходит за спину, другая выбрасывается вперёд; руки закрылись и открылись. */
export const ROGER_RABBIT = sway(
  pose({ ...both(18, -34, 42, 62), footR: foot(0, 0, -0.26), footL: foot(-0.16, 0.24, 0.46), hipX: -0.02, hipZ: -0.16, drop: 0.16, spinePitch: 14 }),
  pose({ ...both(74, 62, -14, 8), footL: foot(-0.17, 0.5, 0.26), footR: foot(0.06), hipX: 0.04, drop: 0.03, spinePitch: -10, headPitch: -6 }), 'hop', 'hop',
)
/** Марш: колено вверх, шаг в сторону с отскоком. */
export const ALF = sway(
  pose({ armL: fore(66, 122, 14), armR: fore(-28, 40, 16), footR: foot(0.15, 0.55, 0.28), footL: foot(-0.08), hipX: -0.05, drop: 0.02 }),
  pose({ armL: fore(-20, 46, 16), armR: fore(44, 108, 14), footR: foot(0.16, 0, 0.44), footL: foot(-0.14, 0.05, -0.2), hipX: 0.03, hipZ: 0.18, drop: 0.2, spinePitch: 6 }),
)
const APART = pose({ ...both(60, 52), footL: foot(-0.47, 0, 0, 36), footR: foot(0.47, 0, 0, 36), drop: 0.26 })
const KNOT = pose({ ...both(38, -34, 56, 62), footL: foot(0.17, 0, 0.16, 26), footR: foot(-0.17, 0, -0.14, 26), drop: 0.1 })
/** Прыжки: ноги врозь, крест-накрест. */
export const KRISS_KROSS: Seq = [[0, APART, 'hop'], [1, KNOT, 'hop'], [2, APART, 'hop'], [3, flip(KNOT), 'hop']]
/** Шаг наружу и прыжком ноги вместе. */
export const SHAMROCK = sway(
  pose({ armR: arm(80, 92), armL: arm(26, -30, 34, 46), footR: foot(0.56, 0, 0, 40), footL: foot(-0.2, 0.03, 0, 10), hipX: 0.24, hipYaw: -14, spineRoll: 6, headYaw: 24, drop: 0.27 }),
  pose({ ...bothFore(-14, 48, 18), footR: foot(0.07), footL: foot(-0.14, 0.34, 0.5, 10), hipX: 0.05, drop: 0.05, spinePitch: -4 }), 'swing', 'hop',
)
/** Носок впереди, ладонь замахивается широко и проходит мимо. */
export const PARTY_DUKE = sway(
  pose({ armR: arm(96, 112, 10, 18), armL: fore(-16, 44, 18), footR: foot(0.16, 0.04, 0.46, 12), footL: foot(-0.1), hipX: -0.07, turn: -12, spineRoll: -6, drop: 0.16 }),
  pose({ armR: arm(34, 16, 54, 64), armL: fore(16, 62, 16), footL: foot(-0.09), footR: foot(0.16, 0.44, 0.24), hipX: -0.05, turn: 10, drop: 0.07, spinePitch: 8 }), 'hop',
)
/** Шаг, и рука тянет за ниточку колено второй ноги внутрь. */
export const MONESTARY = sway(
  pose({ armL: fore(70, 84, 12), armR: arm(34, 40, 6, 14), footR: foot(0.46, 0, 0, 36), footL: foot(-0.26, 0.02, 0, 14), hipX: 0.18, spineRoll: 4, drop: 0.24 }),
  pose({ armL: arm(52, 12, 20, 66), armR: arm(42, 56, 6, 14), footR: foot(0.26, 0, 0, 24), footL: foot(-0.14, 0.34, 0.2, -50), hipX: 0.2, spineRoll: 9, shrug: 0.02, drop: 0.06 }), 'swing', 'hit',
)
/** Скольжение вбок: руки уходят в обратную сторону, голова смотрит вперёд по ходу. */
export const BART_SIMPSON = sway(
  shifted(pose({ armL: arm(64, 78, 6, 12), armR: arm(-28, -56, 30, 24), footR: foot(0.48, 0, 0, 46), footL: foot(-0.34, 0.02, 0, 4), hipX: 0.2, hipYaw: -16, spineRoll: -6, headYaw: 34, drop: 0.26 }), 0.06),
  shifted(pose({ ...both(22, 12, 8, 16), footR: foot(0.08), footL: foot(-0.13, 0.16, 0, 44), hipX: 0.05, drop: 0.04 }), 0.18), 'swing', 'flow',
)
/** Колено в сторону, локоть к нему; приземлились широко. Описания на странице нет, это наш вариант. */
export const BOBBY_BROWN = sway(
  pose({ armR: arm(66, 30, 10, 44), armL: fore(70, 112, 10), footR: foot(0.16, 0.6, 0.28, 26), footL: foot(-0.08), hipX: -0.06, turn: 22, spinePitch: 10, drop: 0.02 }),
  pose({ ...both(56, 60, 16, 34), footL: foot(-0.42, 0, 0, 40), footR: foot(0.42, 0, 0, 40), drop: 0.3, spinePitch: 10 }), 'hop', 'hit',
)
/** Носки вправо, пятка и носок; потом влево. */
export const HAPPY_FEET = sway(
  pose({ armR: arm(58, 84, 6, 12), armL: arm(-12, -52, 28, 24), footR: foot(0.3, 0.02, 0.02, 64), footL: foot(-0.2, 0.07, -0.02, -58), hipYaw: -26, hipX: 0.1, spineRoll: -5, headYaw: 34, drop: 0.07 }),
  pose({ armR: arm(38, 48, 6, 12), armL: arm(16, -14, 18, 22), footR: foot(0.3, 0, 0.02, 56), footL: foot(-0.2, 0.03, -0.02, -48), hipYaw: -16, hipX: 0.06, headYaw: 20, drop: 0.25 }), 'hop',
)
/** Прыжок вбок с прямой ногой на весу, в середине эта нога прячется назад. */
export const SPONGE_BOB = sway(
  pose({ ...both(76, 80), footR: foot(0.68, 0.34, 0.04, 36), footL: foot(-0.14), hipX: -0.14, spineRoll: -6, drop: 0.05 }),
  pose({ ...both(26, -14, 40, 58), footR: foot(0.13, 0.42, -0.38, 16), footL: foot(-0.05), hipX: -0.03, spinePitch: 12, drop: 0.16 }), 'hop', 'hop',
)
/** Мах ногой и удар противоположной рукой, отскок. */
export const PARTY_MACHINE = sway(
  pose({ armL: arm(70, 78, 66, 76), armR: fore(-26, 24, 18), footR: foot(0.12, 0.46, 0.7), footL: foot(-0.06), hipX: -0.05, turn: 6, spinePitch: -6, drop: 0.03 }),
  pose({ ...bothFore(-16, 58, 20), footL: foot(-0.15, 0, 0, 24), footR: foot(0.15, 0, 0, 24), drop: 0.27, spinePitch: 14, headPitch: -6 }), 'hit', 'hop',
)
/** Два пинка наискосок и прыжок в ту же сторону на обе ноги: «раз-и-два». */
export const ATL_STOMP: Seq = (() => {
  const kick = pose({ armL: fore(66, 116, 12), armR: fore(-22, 24, 18), footR: foot(0.12, 0.42, 0.62), footL: foot(-0.06), hipX: -0.05, turn: 12, drop: 0.05, spinePitch: -4 })
  const again = { ...kick, armL: fore(36, 72, 12), footR: foot(0.13, 0.36, 0.3), drop: 0.1 }
  const land = shifted(pose({ ...bothFore(-12, 50, 24), footL: foot(-0.36, 0, 0, 38), footR: foot(0.36, 0, 0, 38), drop: 0.3, spinePitch: 14, headPitch: -6 }), 0.08, 0.16)
  return [[0, kick], [0.5, again], [1, land, 'hop'], [2, flip(kick)], [2.5, flip(again)], [3, flip(land), 'hop']]
})()
/** Плечо и кулак тянут вверх, как будто за одежду; потом вниз. */
export const REEBOK = sway(
  pose({ armR: arm(84, -88, 14, 30), armL: fore(-16, 46, 18), footR: foot(0.14), footL: foot(-0.16, 0.34, -0.38, 18), hipX: 0.1, turn: 8, spineRoll: -7, shrug: 0.03, drop: 0.02 }),
  pose({ ...both(24, 4, 52, 66), footL: foot(-0.14, 0.05, -0.3), footR: foot(0.14, 0, 0.34), hipX: 0.03, turn: 8, drop: 0.2, spinePitch: 14, headPitch: -6 }), 'hit',
)
// ---------- old school ----------
export const TWO_STEP = sway(
  pose({ armR: fore(-30, 24, 24), armL: fore(68, 100, 10), footR: foot(0.48, 0, 0, 34), footL: foot(-0.24, 0.02, 0, 12), hipX: 0.2, turn: 18, spineRoll: 5, drop: 0.16 }),
  shifted(pose({ ...bothFore(14, 54, 18), footR: foot(0.12, 0, 0, 24), footL: foot(-0.12, 0.2, 0.1, 34), hipX: 0.08, drop: 0.18, spinePitch: 5 }), 0.1),
)
/** Руки плывут: одна поднимается у плеча, другая уходит вниз; колени с акцентом вниз. */
export const SMURF = sway(
  pose({ armR: fore(74, 122, 12), armL: fore(-18, 30, 18), footR: foot(0.2, 0, 0, 24), footL: foot(-0.2, 0.3, -0.34, 24), hipX: 0.13, hipRoll: -6, spineRoll: -4, spinePitch: -4, drop: 0.06 }),
  pose({ armR: fore(40, 62, 14), armL: fore(34, 70, 14), footL: foot(-0.22, 0, 0, 52), footR: foot(0.22, 0, 0, 52), spinePitch: 18, headPitch: 6, drop: 0.27 }),
)
const CIRCLE = {
  out: pose({ armR: arm(65, 87, 38, 50), armL: arm(-44, -89, 54, 26), ...feet(0.2), hipX: 0.07, spineRoll: 6, turn: -14, drop: 0.28 }),
  back: pose({ armR: arm(36, 72, 39, 44), armL: arm(2, -92, 38, 30), ...feet(0.2), hipX: 0.03, spineRoll: 2, turn: -8, drop: 0.12 }),
  near: pose({ armR: arm(12, -20, 41, 70), armL: arm(56, -66, 32, 58), footL: foot(-0.2), footR: foot(0.2, 0.06), hipX: -0.07, spineRoll: -6, turn: 6, drop: 0.05 }),
  over: pose({ armR: arm(46, -58, 52, 66), armL: arm(36, -106, 62, 50), ...feet(0.2), hipX: -0.02, spineRoll: -2, drop: 0.11 }),
}
/** Кулаки вместе чертят круг перед грудью: вперёд вправо, к себе влево и снова вперёд. Ноги на месте, колени пружинят.
 *  Живой танцор делает круг за две доли, поэтому в такте два круга. Сверено с видео. */
export const CABBAGE_PATCH: Seq = [
  [0, CIRCLE.out, 'flow'], [0.5, CIRCLE.back, 'flow'], [1, CIRCLE.near, 'flow'], [1.5, CIRCLE.over, 'flow'],
  [2, CIRCLE.out, 'flow'], [2.5, CIRCLE.back, 'flow'], [3, CIRCLE.near, 'flow'],
]
/** Один круг: его берёт быстрый повтор, и темп рук там тот же. */
export const CABBAGE_ROUND: Seq = [[0, CIRCLE.out, 'flow'], [1, CIRCLE.back, 'flow'], [2, CIRCLE.near, 'flow']]
/** Вполоборота, переднее колено щёлкает, руки меняются: верхняя ладонь и нижняя. */
export const PREP: Seq = (() => {
  const a = pose({ armR: fore(76, 132, 10), armL: fore(20, 66, 14), footR: foot(0.14, 0.38, 0.3), footL: foot(-0.12), hipX: -0.06, turn: 30, spinePitch: -4, drop: 0.08 })
  const b = { ...a, armL: fore(76, 132, 10), armR: fore(20, 66, 14), footR: foot(0.15, 0, 0.34), hipX: 0, hipZ: 0.1, spinePitch: 6, drop: 0.18 }
  return [[0, a, 'hit'], [1, b, 'hit'], [2, flip(b), 'hit'], [3, flip(a), 'hit']]
})()
/** Качнулись, плечо вниз: одна ладонь у уха, другая у противоположного плеча. */
export const WOP = sway(
  pose({ armR: arm(104, 196, 4, 10), armL: arm(56, -112, 16, 26), footR: foot(0.22, 0, 0, 34), footL: foot(-0.52, 0.03, 0.04, 30), hipX: 0.16, hipRoll: -8, spineRoll: 13, headRoll: 8, drop: 0.27 }),
  pose({ ...both(74, -146, 10, 18), ...feet(0.16), drop: 0.02, headPitch: -4 }),
)
/** Конькобежец: нога толкается в сторону, руки машут навстречу. */
export const SKATE = sway(
  pose({ armR: arm(12, -10, 68, 82), armL: arm(56, 48, -24, -6), footL: foot(-0.4, 0.16, -0.42, 30), footR: foot(0.12, 0, 0.06, 24), hipX: 0.1, spineRoll: 8, spinePitch: 22, headPitch: -12, drop: 0.24 }),
  pose({ ...bothFore(10, 46, 20), footR: foot(0.07), footL: foot(-0.16, 0.2, -0.06, 24), hipX: 0.05, drop: 0.08, spinePitch: 12, headPitch: -6 }), 'flow', 'flow',
)
/** Ноги вместе, твист в стороны. */
export const EGYPTIAN_TWIST = sway(
  pose({ armR: arm(88, 158, 2, 6), armL: arm(64, 50, 4, 10), footL: foot(-0.13, 0.05, 0, -50), footR: foot(0.13, 0, 0, 50), hipX: 0.02, turn: 34, hipRoll: -5, spineYaw: -10, spineRoll: -6, drop: 0.28 }),
  pose({ ...both(70, 84, 6, 12), ...feet(0.09), drop: 0.03 }),
)
/** Ноги широко и на месте, бёдра качаются, рука машет над головой; руки меняются через низ. Сверено с видео. */
export const HUMPTY = sway(
  pose({ armR: arm(106, 170, 26, 28), armL: arm(6, -14, 8, 22), footL: foot(-0.2, 0, 0, 24), footR: foot(0.2, 0.06, 0, 30), hipX: -0.11, hipRoll: 8, spineRoll: -9, headYaw: 14, drop: 0.05 }),
  pose({ armR: arm(28, 72, 23, 48), armL: arm(22, -94, 52, 38), footL: foot(-0.2, 0, 0, 30), footR: foot(0.2, 0, 0, 30), hipX: 0, turn: -10, drop: 0.24, spinePitch: 8 }),
)
// ---------- middle school ----------
/** Колени наружу и внутрь. */
export const BUTTERFLY: Seq = (() => {
  const open = (hipX: number) => pose({ ...both(70, 78, 4, 10), footL: foot(-0.33, 0, 0, 66), footR: foot(0.33, 0, 0, 66), hipX, drop: 0.36 })
  const shut = pose({ ...both(32, 2, 44, 54), footL: foot(-0.33, 0.03, 0, -64), footR: foot(0.33, 0.03, 0, -64), drop: 0.17, spinePitch: 10 })
  return [[0, open(0.1)], [1, shut], [2, open(-0.1)], [3, shut]]
})()
/** Шаг крест-накрест вперёд, руки скрещены; отшаг, и руки раскрылись наискосок. */
export const INDIAN_STEP = sway(
  pose({ ...both(22, -44, 44, 56), footR: foot(-0.08, 0, 0.38, 16), footL: foot(-0.04, 0.05, -0.18, 20), hipX: -0.06, hipZ: 0.16, turn: -16, spinePitch: 10, drop: 0.17 }),
  pose({ armR: arm(116, 128, 0, 6), armL: arm(56, 46, 2, 8), footL: foot(-0.14, 0, -0.1, 20), footR: foot(0.34, 0.24, 0.3, 30), hipX: -0.1, hipZ: -0.08, spineRoll: -6, spinePitch: -8, headYaw: 16, drop: 0.06 }), 'swing', 'hop',
)
/** Одна рука наискосок вверх, другая, скрестить перед собой. */
export const WU_CHUNG: Seq = (() => {
  const up = pose({ armR: arm(132, 134, 2, 4), armL: arm(28, -24, 30, 44), hipX: 0.2, hipRoll: -8, spineRoll: -5, headYaw: 22, footR: foot(0.32, 0, 0, 36), footL: foot(-0.42, 0.04, 0, 20), drop: 0.18 })
  const two = { ...pose({}), ...flip(up), armR: arm(118, 128, 2, 4) }
  const block = pose({ ...both(40, -70, 56, 44), footL: foot(-0.3, 0, 0.22, 30), footR: foot(0.3, 0, -0.16, 40), drop: 0.28, hipZ: 0.04, spinePitch: 12 })
  return [[0, up, 'hit'], [1, two, 'hit'], [2, block, 'hit']]
})()
/** Пинок, носок назад, переступить. */
export const KICK_BALL_CHANGE = sway(
  pose({ armL: fore(84, 102, 12), armR: fore(-18, 28, 18), footR: foot(0.12, 0.44, 0.7), footL: foot(-0.06), hipX: -0.05, spinePitch: -8, drop: 0.04 }),
  pose({ armL: fore(-18, 36, 18), armR: fore(50, 104, 14), footR: foot(0.15, 0.06, -0.36), footL: foot(-0.14, 0, 0.16), hipX: -0.02, hipZ: -0.05, spinePitch: 14, headPitch: -6, drop: 0.2 }), 'hit',
)
/** Ведём мяч, ведём, бросок в прыжке. */
export const BASKETBALL: Seq = (() => {
  const low = pose({ armR: fore(22, 46, 24), armL: fore(20, 78, 16), footL: foot(-0.26, 0, 0.24, 24), footR: foot(0.28, 0.02, -0.22, 34), hipX: 0.03, turn: 14, spinePitch: 18, headPitch: -12, drop: 0.28 })
  const high = { ...low, armR: fore(44, 84, 24), hipZ: 0.1, drop: 0.16, spinePitch: 10 }
  const shot = pose({ armR: fore(132, 156, 12), armL: fore(112, 148, 12), footL: foot(-0.1), footR: foot(0.16, 0.5, 0.28), hipX: -0.05, headPitch: -12, spinePitch: -4, drop: 0.02 })
  return [[0, low, 'hit'], [1, high], [2, low, 'hit'], [3, shot, 'hop']]
})()
/** Гриф у плеча, другая рука бьёт по струнам; ноги по очереди поднимаются в сторону, корпус уходит от них. Сверено с видео. */
export const GUITAR: Seq = (() => {
  const neck = arm(36, -160, 20, 36), up = arm(14, -96, 24, 56), hit = arm(18, -24, 24, 60)
  const right = pose({ armL: neck, armR: up, footR: foot(0.36, 0.34, 0.3, 30), footL: foot(-0.1), hipX: -0.06, spineRoll: -7, drop: 0.05 })
  const left = pose({ armL: arm(50, -158, 17, 24), armR: up, footL: foot(-0.34, 0.34, 0.34, 30), footR: foot(0.1), hipX: 0.07, spineRoll: 15, drop: 0.05 })
  const down = (hipX: number) => pose({ armL: neck, armR: hit, footL: foot(-0.22, 0, 0, 28), footR: foot(0.22, 0, 0, 28), hipX, spineRoll: hipX * 40, drop: 0.16, spinePitch: 6 })
  return [[0, right], [1, down(0.05), 'hit'], [2, left], [3, down(-0.05), 'hit']]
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
  pose({ ...both(12, 0, 4, 72), footR: foot(0.08), footL: foot(-0.14, 0.5, 0.28), hipX: 0.05, drop: 0.03 }), 'hit', 'hit',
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
  const hit = pose({ armR: arm(84, 88, 60, 72), armL: fore(-22, 34, 22), hipX: 0.02, hipZ: 0.08, turn: -16, spinePitch: 10, headPitch: -6, footL: foot(-0.3, 0, -0.22, 36), footR: foot(0.26, 0, 0.32, 24), drop: 0.28 })
  return [[0, a], [1, b], [2, hit, 'hit']]
})()
/** Ладонь по волосам и назад. */
export const DOUGIE = sway(
  pose({ armR: arm(116, 222, 2, 8), armL: arm(32, 68, 6, 14), hipX: -0.16, hipRoll: 9, spineRoll: -9, headRoll: -10, footL: foot(-0.18, 0, 0, 30), footR: foot(0.46, 0.03, 0.04, 34), drop: 0.16 }),
  pose({ armR: arm(70, 126, 8, 14), armL: arm(48, 18, 6, 14), hipX: 0.19, hipRoll: -8, spineRoll: 8, headRoll: 6, footR: foot(0.26, 0, 0, 38), footL: foot(-0.2, 0.22, 0, 46), drop: 0.2 }), 'flow', 'flow',
)

// ---------- ещё двенадцать с той же страницы: для рока, латино, диско и электро ----------
/** Обе руки машут в сторону, нога выбрасывается в другую; в середине колени внутрь. */
export const CHARLESTON: Seq = [
  [0, pose({ armR: fore(88, 104, 14), armL: fore(-24, 20, 20), footL: foot(-0.1, 0.42, 0.66), footR: foot(0.07), hipX: 0.05, spinePitch: -8, drop: 0.03 })],
  [1, pose({ ...bothFore(8, 50, 20), footL: foot(-0.12, 0, -0.2), footR: foot(0.12, 0, 0.14), drop: 0.12 })],
  [2, pose({ armR: fore(-24, 20, 20), armL: fore(88, 104, 14), footL: foot(-0.09), footR: foot(0.13, 0.26, -0.5), hipX: -0.04, spinePitch: 20, headPitch: -14, drop: 0.16 })],
  [3, pose({ ...bothFore(8, 50, 20), footL: foot(-0.12, 0.02, -0.14), footR: foot(0.12, 0, 0.2), hipZ: 0.05, drop: 0.12 })],
]
/** Голова и корпус вниз, рука с «козой» остаётся вверху; потом откинуться назад. */
export const HEAD_BANG = sway(
  pose({ armR: arm(122, 146, 8, 12), armL: fore(20, 66, 18), footL: foot(-0.3, 0, -0.2, 36), footR: foot(0.3, 0, 0.24, 24), hipZ: -0.06, drop: 0.28, spinePitch: 34, headPitch: 26 }),
  pose({ armR: arm(150, 170, 2, 6), armL: fore(-14, 40, 18), footR: foot(0.12), footL: foot(-0.16, 0.46, 0.28), hipX: 0.07, drop: 0.02, spinePitch: -10, headPitch: -14 }), 'hit',
)
/** Ап-рок: шаг накрест, руки распахнулись; присели, кулаки к животу. */
export const BROOKLYN_ROCK = sway(
  pose({ armR: arm(100, 104, 2, 6), armL: arm(84, 78, 2, 6), footR: foot(-0.06, 0, 0.42, 16), footL: foot(-0.03, 0.05, -0.14, 24), hipX: -0.05, hipZ: 0.18, turn: -14, spinePitch: -4, drop: 0.12 }),
  pose({ ...both(30, -40, 36, 48), footL: foot(-0.36, 0, 0.06, 42), footR: foot(0.36, 0, -0.06, 42), hipZ: -0.08, drop: 0.32, spinePitch: 20, headPitch: -8 }), 'hop', 'hit',
)
/** Ладонь тянется к стопе, поднятой перед собой, потом та же нога выбрасывается наружу. */
export const KID_N_PLAY = sway(
  pose({ armL: arm(4, -18, 48, 56), armR: arm(98, 146, 2, 8), footR: foot(0.02, 0.5, 0.42, 20), footL: foot(-0.07), hipX: -0.05, spinePitch: 16, headPitch: -6, drop: 0.08 }),
  pose({ armL: fore(66, 92, 14), armR: fore(-24, 20, 20), footR: foot(0.15, 0.42, -0.42), footL: foot(-0.07), hipX: -0.05, spinePitch: 12, headPitch: -8, drop: 0.06 }), 'hop', 'hop',
)
/** Нога накрест с поворотом пятки, сцепленные руки уходят в обратную сторону. */
export const SUSIE_Q = sway(
  pose({ armR: arm(64, 50, 14, 26), armL: arm(-22, -56, 36, 32), footR: foot(-0.22, 0, 0.26, 18), footL: foot(0.03, 0.04, -0.1, -40), hipX: -0.1, hipZ: 0.06, turn: -24, spineRoll: 6, drop: 0.2 }),
  pose({ ...both(18, -8, 24, 44), footL: foot(-0.36, 0, 0, 52), footR: foot(0.02, 0.05, 0, 24), hipX: -0.17, drop: 0.05 }), 'swing', 'flow',
)
/** Ноги чертят букву V: наружу по одной, внутрь по одной, руки за ними. */
export const V_STEP: Seq = (() => {
  const UP = arm(128, 136, 2, 6), LOW = fore(-8, 62, 20)
  return [
    [0, pose({ armR: UP, armL: LOW, footR: foot(0.38, 0, 0.4, 30), footL: foot(-0.12, 0.05, -0.04), hipX: 0.14, hipZ: 0.2, spineRoll: 4, drop: 0.17 })],
    [1, pose({ armR: UP, armL: UP, footR: foot(0.38, 0, 0.4, 30), footL: foot(-0.38, 0, 0.4, 30), hipZ: 0.36, drop: 0.24 })],
    [2, pose({ armR: LOW, armL: UP, footR: foot(0.12, 0.05, 0), footL: foot(-0.38, 0, 0.4, 30), hipX: -0.16, hipZ: 0.2, spineRoll: -4, drop: 0.17 })],
    [3, pose({ armR: LOW, armL: LOW, footR: foot(0.12), footL: foot(-0.12), hipZ: -0.03, spinePitch: 6, drop: 0.08 })],
  ]
})()
/** Низкая стойка, бёдра в сторону, локти ходят вверх и вниз. */
export const PEPPER_SEED = sway(
  pose({ armR: arm(100, 64, 4, 10), armL: arm(56, -12, 8, 16), hipX: 0.19, hipRoll: -11, spineRoll: 9, footR: foot(0.36, 0, 0, 48), footL: foot(-0.42, 0.06, 0, 44), headYaw: 12, drop: 0.34 }),
  pose({ ...both(64, 46, 6, 12), footL: foot(-0.3, 0, 0, 36), footR: foot(0.32, 0, 0, 40), drop: 0.1 }), 'hit',
)
/** Хлопок над головой с поднятым коленом, потом топнуть широко. */
export const THUNDER_CLAP = sway(
  pose({ ...both(152, 190, 2, 6), footR: foot(0.16, 0.56, 0.3, 20), footL: foot(-0.08), hipX: -0.06, headPitch: -6, drop: 0.02 }),
  pose({ ...both(64, 20, 62, 70), footL: foot(-0.4, 0, 0, 40), footR: foot(0.4, 0, 0, 40), drop: 0.28, spinePitch: 14, headPitch: -8 }), 'hop', 'hit',
)
/** Выпад, палец вперёд и в сторону, как на плакате; потом кулак к плечу. */
export const UNCLE_SAM = sway(
  pose({ armR: arm(86, 90, 70, 80), armL: fore(-22, 50, 24), footR: foot(0.18, 0, 0.44), footL: foot(-0.18, 0.05, -0.28, 24), hipX: 0.02, hipZ: 0.12, turn: -10, spinePitch: 8, headPitch: -4, drop: 0.2 }),
  pose({ armR: arm(50, 136, 10, 24), armL: fore(30, 72, 16), footR: foot(0.16, 0.5, 0.28), footL: foot(-0.08), hipX: -0.06, turn: 10, spinePitch: -6, drop: 0.03 }), 'hit',
)
/** Присядка: почти на корточках, нога вперёд и в сторону, руки раскрыты и подняты; в середине руки сложены. Глубина и руки сверены с видео. */
export const KAZOTSKY = sway(
  pose({ ...both(88, 128, 6, 14), footR: foot(0.2, 0.22, 0.6, 16), footL: foot(-0.09, 0.02, 0, 40), hipX: -0.07, spinePitch: -4, drop: 0.38 }),
  pose({ ...both(46, -56, 46, 44), footL: foot(-0.2, 0.04, 0, 54), footR: foot(0.2, 0.04, 0, 54), drop: 0.46, spinePitch: 10 }), 'hop', 'hop',
)
/** «Дождь» сверху вниз, скрестить и расчистить место вокруг. */
export const CHICKEN_NOODLE: Seq = [
  [0, pose({ ...both(138, 150, 2, 6), footL: foot(-0.16, 0.52, 0.28, 20), footR: foot(0.08), hipX: 0.06, headPitch: -6, drop: 0.02 })],
  [1, pose({ ...bothFore(48, 58, 16), footL: foot(-0.36, 0, 0.06, 36), footR: foot(0.36, 0, 0.06, 36), drop: 0.3, spinePitch: 22, headPitch: -10 }), 'hit'],
  [2, pose({ ...both(18, -34, 46, 60), footL: foot(-0.1), footR: foot(0.12, 0.05, 0.1), drop: 0.1 })],
  [3, pose({ ...both(84, 92, 2, 6), footR: foot(0.54, 0.1, 0, 40), footL: foot(-0.12), hipX: -0.06, spineRoll: -4, drop: 0.16 })],
]
/** Наклон вправо, влево и встать. */
export const WOBBLE: Seq = (() => {
  const side = pose({ armR: arm(96, 148, 4, 10), armL: arm(40, 24, 6, 14), hipX: 0.21, hipRoll: -9, spineRoll: 11, spinePitch: 10, footR: foot(0.38, 0, 0, 46), footL: foot(-0.42, 0.06, 0, 36), drop: 0.3 })
  const go = shifted(pose({ ...bothFore(70, 88, 14), ...feet(0.2), drop: 0.26, hipZ: -0.06, spinePitch: 16, headPitch: -8 }), 0, 0.3)
  const back = shifted(pose({ ...bothFore(-18, 52, 20), ...feet(0.16), drop: 0.1, spinePitch: -6 }), 0, -0.14)
  return [[0, go, 'hop'], [1, back, 'hop'], [2, side], [3, flip(side)]]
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
