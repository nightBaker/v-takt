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
/** Колено вверх: локти вниз, кулаки перед грудью. Приземлились в широкий шаг вполоборота: локти взлетают до плеч. Сверено с видео. */
export const RUNNING_MAN: Seq = sway(
  pose({ ...both(14, -60, 24, 60), footL: foot(-0.2, 0.46, 0.24, 24), footR: foot(0.08), hipX: 0.04, turn: -6, spineRoll: 4, drop: 0.03 }),
  pose({ ...both(66, -72, 34, 46), footL: foot(-0.1, 0, 0.3), footR: foot(0.16, 0.06, -0.5), hipX: -0.04, turn: -24, drop: 0.24, spinePitch: 8 }), 'hop', 'hop',
)
/** Нога согнута назад, рука у плеча; та же нога пинает вперёд, рука падает вниз. Сверено с видео. */
export const KICK: Seq = sway(
  pose({ armR: arm(10, 9, 12, 26), armL: arm(47, -141, 30, 44), footR: foot(0.08, 0.38, -0.34), footL: foot(-0.08), hipX: -0.03, turn: -9, drop: 0.03 }),
  pose({ armR: arm(12, 20, 12, 34), armL: arm(4, -30, 26, 46), footR: foot(0.08, 0.3, 0.58), footL: foot(-0.08), hipX: -0.04, drop: 0.08, spinePitch: -6 }), 'swing', 'hit',
)
/** Нога поднята назад, руки раскрыты внизу; потом она встаёт накрест за другую, руки к груди. Сверено с видео. */
export const ROGER_RABBIT: Seq = sway(
  pose({ ...both(22, 28, 6, 26), footR: foot(0.06, 0.24, -0.46), footL: foot(-0.05), hipX: -0.01, spinePitch: 14, headPitch: -6, drop: 0.05 }),
  pose({ ...both(39, -66, 14, 62), footR: foot(-0.05, 0, -0.2), footL: foot(-0.02, 0.05, 0.16), hipX: -0.02, turn: 4, spinePitch: 15, headPitch: -6, drop: 0.16 }), 'hop', 'hop',
)
/** Локти в стороны, кулаки к груди; потом колено наружу, корпус от него, обе руки показывают в сторону колена. Сверено с видео. */
export const ALF: Seq = sway(
  pose({ armR: arm(62, 74, 34, 42), armL: arm(-36, -82, 42, 46), footR: foot(0.3, 0.42, 0.2, 30), footL: foot(-0.07), hipX: -0.06, turn: 15, spineRoll: -14, drop: 0.05 }),
  pose({ ...both(80, -40, 14, 44), ...feet(0.08), spinePitch: 8, drop: 0.14 }),
)
const APART = pose({ armR: arm(71, 75, 12, 30), armL: arm(-8, 14, 20, 36), footR: foot(0.52, 0, 0, 38), footL: foot(-0.28, 0.04, 0, 28), hipX: -0.04, spineRoll: -10, spinePitch: 6, drop: 0.28 })
const KNOT = pose({ armR: arm(21, 17, 14, 24), armL: arm(8, 128, 18, 54), footR: foot(-0.1, 0, 0.1, 20), footL: foot(0.08, 0.03, -0.12, 20), hipX: -0.01, spinePitch: 8, drop: 0.12 })
/** Прыжки: широкий выпад с рукой в сторону, потом ноги накрест, другая ладонь вверх. Сверено с видео. */
export const KRISS_KROSS: Seq = sway(APART, KNOT, 'hop', 'hop')
/** Вполоборота: нога приподнята, кулак к груди; шаг на обе ноги с приседом. Сверено с видео. */
export const SHAMROCK: Seq = sway(
  pose({ armR: arm(15, -94, 30, 50), armL: arm(5, 21, 22, 42), footR: foot(0.14, 0, -0.1), footL: foot(-0.16, 0.18, 0.26, 20), hipX: 0.06, turn: -21, spineRoll: 4, drop: 0.07 }),
  pose({ armR: arm(19, -5, 26, 54), armL: arm(5, -15, 18, 45), footR: foot(0.26, 0, 0, 26), footL: foot(-0.24, 0, 0, 26), hipX: 0.03, turn: -9, spinePitch: 6, drop: 0.22 }),
)
/** Длинный выпад, руки летят в стороны; подскок, кулаки к плечам. Сверено с видео. */
export const PARTY_DUKE: Seq = sway(
  pose({ armR: arm(75, 44, 14, 42), armL: arm(58, 42, 6, 40), footL: foot(-0.48, 0, -0.1, 34), footR: foot(0.18, 0.05, 0, 22), hipX: 0, turn: -28, spineRoll: -9, spinePitch: 8, drop: 0.24 }),
  pose({ ...both(26, 146, 24, 50), footL: foot(-0.16), footR: foot(0.16, 0.05), drop: 0.05 }), 'swing', 'hop',
)
/** Колено внутрь, локоть в сторону, другая рука поперёк живота; руки падают вниз. Сверено с видео. */
export const MONESTARY: Seq = sway(
  pose({ armR: arm(44, 41, 14, 50), armL: arm(2, -84, 12, 30), footR: foot(0.24, 0, 0, 26), footL: foot(-0.22, 0.08, 0.06, -44), hipX: 0.08, turn: -16, spineRoll: 3, drop: 0.22 }),
  pose({ ...both(7, 0, 14, 22), footR: foot(0.22), footL: foot(-0.22), hipX: 0.02, spinePitch: 8, drop: 0.03 }), 'hit',
)
/** Выпад: одна рука поперёк груди, другая согнута вверх; в середине локти в стороны, кисти вниз. Сверено с видео. */
export const BART_SIMPSON: Seq = sway(
  pose({ armR: arm(96, -100, 34, 24), armL: arm(80, 138, 14, 28), footR: foot(0.24, 0.03, 0.04, 30), footL: foot(-0.56, 0, -0.04, 40), hipX: 0.1, turn: 8, spineRoll: -4, drop: 0.25 }),
  pose({ ...both(84, -4, 26, 44), footR: foot(0.16), footL: foot(-0.16, 0.04), spinePitch: 6, drop: 0.12 }),
)
/** Колени вместе, присели и повернулись в сторону, руки вдоль тела; встали. Сверено с видео. */
export const BOBBY_BROWN: Seq = sway(
  pose({ armR: arm(-46, -62, 30, 34), armL: arm(66, 60, 8, 18), ...feet(0.08), turn: 32, spineRoll: 8, spinePitch: 18, headPitch: -6, drop: 0.42 }),
  pose({ ...both(14, -18, 12, 44), ...feet(0.09), drop: 0.03 }), 'hit',
)
/** Ступни разъезжаются носками наружу и съезжаются носками внутрь, кулаки у пояса. Сверено с видео. */
export const HAPPY_FEET: Seq = sway(
  pose({ armR: arm(36, 66, 20, 46), armL: arm(40, 62, 20, 40), footR: foot(0.44, 0, 0, 52), footL: foot(-0.36, 0.05, 0, 52), hipX: 0.1, turn: 8, drop: 0.2 }),
  pose({ armR: arm(16, -56, 30, 54), armL: arm(12, -30, 30, 56), footR: foot(0.13, 0, 0, -26), footL: foot(-0.07, 0.05, 0, -26), hipX: 0.06, drop: 0.16 }), 'hop',
)
/** Выпад на прямую ногу, руки в сторону; потом ноги вместе, другая рука раскрывается. Сверено с видео. */
export const SPONGE_BOB: Seq = sway(
  pose({ armR: arm(-34, -88, 38, 32), armL: arm(69, 104, 28, 40), footR: foot(0.58, 0.16, 0.03, 36), footL: foot(-0.16), hipX: -0.1, spineRoll: -6, drop: 0.16 }),
  pose({ armR: arm(0, -36, 24, 38), armL: arm(38, 32, 24, 36), footR: foot(0.1), footL: foot(-0.02, 0.16, -0.3), hipX: 0.02, spinePitch: 10, drop: 0.1 }), 'hop', 'hop',
)
/** Нога в сторону, руки раскрыты; подскок: нога назад, рука вверх. Сверено с видео. */
export const PARTY_MACHINE: Seq = sway(
  pose({ ...both(46, 57, 22, 42), footR: foot(0.58, 0.05, 0, 40), footL: foot(-0.16, 0, 0, 20), hipX: -0.02, spinePitch: 8, drop: 0.2 }),
  pose({ armR: arm(80, 134, 24, 40), armL: arm(70, 24, 28, 46), footR: foot(0.04, 0.26, -0.32), footL: foot(-0.06), hipX: -0.02, spineRoll: -4, spinePitch: 10, drop: 0.1 }), 'hit', 'hop',
)
/** Руки на поясе: пятка вперёд, потом другая нога согнута назад. Сверено с видео. */
export const ATL_STOMP: Seq = sway(
  pose({ ...both(54, -14, 6, 42), footL: foot(-0.06, 0.04, 0.42), footR: foot(0.08, 0, -0.08), hipX: 0.04, turn: 24, drop: 0.14 }),
  pose({ ...both(50, -20, 4, 54), footL: foot(-0.06), footR: foot(0.1, 0.32, -0.32), hipX: -0.03, turn: 16, spinePitch: 6, drop: 0.1 }), 'hit', 'hop',
)
/** Локоть на уровне плеча, предплечье поперёк груди; потом присели и наклонились. Сверено с видео. */
export const REEBOK: Seq = sway(
  pose({ armR: arm(70, -98, 38, 40), armL: arm(50, 8, 14, 30), footR: foot(0.18), footL: foot(-0.18, 0.07), hipX: 0.06, turn: 6, spineRoll: -5, spinePitch: 4, drop: 0.04 }),
  pose({ armR: arm(40, -24, 26, 42), armL: arm(30, -56, 30, 48), footR: foot(0.18, 0, 0, 24), footL: foot(-0.16, 0, 0, 24), hipX: 0.04, turn: 8, spinePitch: 20, headPitch: -8, drop: 0.26 }), 'hit',
)
// ---------- old school ----------
export const TWO_STEP: Seq = sway(
  pose({ armR: arm(18, 58, 20, 42), armL: arm(80, -146, 12, 42), footR: foot(0.07), footL: foot(-0.07, 0.04), hipX: 0.02, turn: -18, spineRoll: 7, drop: 0.04 }),
  pose({ armR: arm(22, 28, 24, 44), armL: arm(22, -54, 12, 32), footR: foot(0.3, 0, 0, 28), footL: foot(-0.3, 0.03, 0, 28), hipX: -0.04, spineRoll: -5, drop: 0.2 }),
)
/** Широкая стойка: одна рука взлетает в сторону, другая поперёк живота; руки падают вниз и уходят в обратную сторону. Сверено с видео. */
export const SMURF: Seq = sway(
  pose({ armR: arm(102, 110, 26, 34), armL: arm(-16, -82, 20, 28), footR: foot(0.26, 0, 0, 28), footL: foot(-0.28, 0.04, 0, 28), hipX: 0.06, spineRoll: -8, spinePitch: 10, drop: 0.1 }),
  pose({ armR: arm(60, -40, 34, 46), armL: arm(24, 16, 26, 34), footR: foot(0.28, 0, 0, 34), footL: foot(-0.26, 0, 0, 34), spineRoll: -9, spinePitch: 14, headPitch: -6, drop: 0.28 }), 'flow', 'flow',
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
/** Вполоборота, колено щёлкает: ладони у лица, потом обе уходят вперёд и вверх. Сверено с видео. */
export const PREP: Seq = (() => {
  const a = pose({ armR: arm(20, -150, 42, 40), armL: arm(-16, -148, 40, 40), footR: foot(0.14, 0.3, 0.24), footL: foot(-0.12), hipX: -0.06, turn: 24, spineRoll: -5, drop: 0.1 })
  const b = { ...a, armR: arm(60, -168, 52, 44), armL: arm(-36, -150, 50, 44), footR: foot(0.15, 0, 0.2), hipX: -0.02, hipZ: 0.06, drop: 0.16 }
  return [[0, a, 'hit'], [1, b, 'hit'], [2, flip(b), 'hit'], [3, flip(a), 'hit']]
})()
/** Корпус наклонён, одна рука согнута у живота, кулак другой впереди; через низ и на другую сторону. Сверено с видео. */
export const WOP: Seq = sway(
  pose({ armR: arm(-8, 60, 14, 58), armL: arm(37, -74, 23, 32), footR: foot(0.2, 0, 0, 26), footL: foot(-0.44, 0.04, 0, 30), hipX: 0.06, hipRoll: -5, spineRoll: 14, spinePitch: 9, drop: 0.2 }),
  pose({ armR: arm(4, -22, 10, 42), armL: arm(12, 0, 28, 44), footR: foot(0.24), footL: foot(-0.24), spineRoll: 6, spinePitch: 12, headPitch: 8, drop: 0.09 }),
)
/** Конькобежец: выпад в сторону с наклоном; нога подтягивается и сгибается назад. Сверено с видео. */
export const SKATE: Seq = sway(
  pose({ armR: arm(42, -35, 20, 46), armL: arm(-20, 70, 24, 44), footR: foot(0.48, 0.05, -0.1, 34), footL: foot(-0.2, 0, 0, 24), hipX: -0.08, turn: -16, spineRoll: -10, spinePitch: 9, drop: 0.24 }),
  pose({ armR: arm(19, 5, 14, 32), armL: arm(8, -25, 24, 56), footR: foot(0.08, 0.28, -0.3), footL: foot(-0.06), hipX: -0.02, spineRoll: -3, spinePitch: 10, drop: 0.05 }), 'flow', 'flow',
)
/** Ноги вместе, твист в стороны; одна рука согнута вверх, другая вниз. Сверено с видео. */
export const EGYPTIAN_TWIST: Seq = sway(
  pose({ armR: arm(88, 172, 8, 14), armL: arm(82, 8, 8, 14), footL: foot(-0.11, 0.05, 0, -50), footR: foot(0.11, 0, 0, 50), turn: 16, hipRoll: -4, headYaw: 20, drop: 0.26 }),
  pose({ ...both(80, 88, 6, 12), ...feet(0.09), drop: 0.03 }),
)
/** Ноги широко и на месте, бёдра качаются, рука машет над головой; руки меняются через низ. Сверено с видео. */
export const HUMPTY = sway(
  pose({ armR: arm(106, 170, 26, 28), armL: arm(6, -14, 8, 22), footL: foot(-0.2, 0, 0, 24), footR: foot(0.2, 0.06, 0, 30), hipX: -0.11, hipRoll: 8, spineRoll: -9, headYaw: 14, drop: 0.05 }),
  pose({ armR: arm(28, 72, 23, 48), armL: arm(22, -94, 52, 38), footL: foot(-0.2, 0, 0, 30), footR: foot(0.2, 0, 0, 30), hipX: 0, turn: -10, drop: 0.24, spinePitch: 8 }),
)
// ---------- middle school ----------
/** Колени наружу и внутрь, руки всё время раскрыты внизу. Сверено с видео. */
export const BUTTERFLY: Seq = (() => {
  const open = (hipX: number) => pose({ ...both(20, 54, 10, 30), footL: foot(-0.33, 0, 0, 66), footR: foot(0.33, 0, 0, 66), hipX, spineRoll: -hipX * 60, drop: 0.34 })
  const shut = pose({ ...both(26, 62, 8, 16), footL: foot(-0.33, 0.03, 0, -64), footR: foot(0.33, 0.03, 0, -64), drop: 0.15, spinePitch: 6 })
  return [[0, open(0.1)], [1, shut], [2, open(-0.1)], [3, shut]]
})()
/** Нога согнута назад, рука вытянута в сторону, корпус вполоборота; шаг накрест, руки к груди. Сверено с видео. */
export const INDIAN_STEP: Seq = sway(
  pose({ armR: arm(22, -118, 14, 44), armL: arm(66, 73, 6, 8), footR: foot(0.06), footL: foot(-0.02, 0.36, -0.4), hipX: 0.03, turn: 24, spinePitch: 10, drop: 0.12 }),
  pose({ ...both(20, -84, 30, 42), footL: foot(-0.04, 0, 0.18), footR: foot(0.06, 0.05, -0.16), hipX: 0.01, hipZ: 0.03, spinePitch: 6, drop: 0.12 }), 'swing', 'hop',
)
/** Широкая стойка: рука замахивается над плечом и падает вниз с приседом, потом другая. Сверено с видео. */
export const WU_CHUNG: Seq = sway(
  pose({ armR: arm(20, -8, 10, 22), armL: arm(102, 172, 24, 34), footR: foot(0.38, 0, 0, 34), footL: foot(-0.36, 0.03, 0, 34), hipX: 0.06, spineRoll: 6, drop: 0.12 }),
  pose({ armR: arm(34, -20, 12, 30), armL: arm(62, 22, 16, 38), footR: foot(0.4, 0, 0, 38), footL: foot(-0.38, 0, 0, 38), hipX: 0.08, spineRoll: 9, spinePitch: 12, headPitch: -6, drop: 0.3 }), 'swing', 'hit',
)
/** Пинок вперёд, руки раскрыты; та же нога уходит далеко назад, кулаки перед собой. Сверено с видео. */
export const KICK_BALL_CHANGE: Seq = sway(
  pose({ ...both(38, 34, 8, 18), footL: foot(-0.1, 0.34, 0.54), footR: foot(0.06), hipX: 0.04, spinePitch: -4, drop: 0.05 }),
  pose({ armR: arm(-10, -52, 26, 46), armL: arm(-14, -106, 20, 36), footL: foot(-0.3, 0.05, -0.38), footR: foot(0.14, 0, 0.16), hipX: 0, turn: 8, spineRoll: 6, spinePitch: 12, drop: 0.2 }), 'hit',
)
/** Ведём мяч одной рукой, другой, бросок в прыжке. Сверено с видео. */
export const BASKETBALL: Seq = (() => {
  const low = pose({ armR: arm(12, 2, 32, 40), armL: arm(58, -40, 12, 42), footL: foot(-0.32, 0, 0.06, 30), footR: foot(0.34, 0.04, -0.06, 34), hipX: 0.04, turn: 6, spineRoll: 10, spinePitch: 18, headPitch: -12, drop: 0.3 })
  const high = { ...low, armR: arm(20, -24, 36, 62), armL: arm(40, -40, 20, 40), spineRoll: 2, spinePitch: 12, drop: 0.16 }
  const shot = pose({ ...both(40, -172, 42, 30), footL: foot(-0.1), footR: foot(0.16, 0.42, 0.2), hipX: -0.05, headPitch: -10, drop: 0.02 })
  return [[0, low, 'hit'], [1, high], [2, flip(low), 'hit'], [3, shot, 'hop']]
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
/** Колено внутрь, предплечье раскрывается в ту же сторону; колени наружу с приседом. Сверено с видео. */
export const WALK_IT_OUT: Seq = sway(
  pose({ armR: arm(24, 80, 16, 36), armL: arm(34, -24, 16, 46), footR: foot(0.34, 0.07, 0.04, -44), footL: foot(-0.16, 0, 0, 20), hipX: -0.02, turn: 9, drop: 0.08 }),
  pose({ armR: arm(34, 46, 24, 46), armL: arm(18, 30, 24, 50), ...feet(0.25), turn: -3, drop: 0.32 }), 'hit',
)
/** Обе руки тянутся в одну сторону, в другую; локти в стороны; кисти вместе перед собой. Сверено с видео. */
export const ROBOCOP: Seq = (() => {
  const reach = pose({ armR: arm(54, 62, 20, 24), armL: arm(-32, -68, 32, 24), footR: foot(0.3, 0, 0, 30), footL: foot(-0.24, 0.05, 0, 20), hipX: 0.1, turn: 30, headYaw: 20, spinePitch: 6, drop: 0.08 })
  const wide = pose({ ...both(52, 8, 12, 38), ...feet(0.27), drop: 0.28 })
  const shut = pose({ ...both(6, -38, 14, 48), ...feet(0.2), spinePitch: 4, drop: 0.07 })
  return [[0, reach, 'hit'], [1, flip(reach), 'hit'], [2, wide, 'hit'], [3, shut, 'hit']]
})()
const ripple = (l: readonly [number, number], r: readonly [number, number], lean: number, drop: number) =>
  pose({ armL: arm(l[0], l[1], 2, 4), armR: arm(r[0], r[1], 2, 4), spineRoll: lean, hipX: -lean / 38, footL: foot(-0.3, Math.max(0, -lean - 3) * 0.08, 0, 36), footR: foot(0.3, Math.max(0, lean - 3) * 0.08, 0, 36), drop: drop + 0.08 })
const CREST = ripple([88, 138], [90, 88], -6, 0.05), ELBOW = ripple([128, 62], [86, 84], -3, 0.08)
/** Волна от одной кисти к другой. */
export const ARM_WAVE: Seq = [[0, CREST, 'flow'], [1, ELBOW, 'flow'], [2, flip(ELBOW), 'flow'], [3, flip(CREST), 'flow']]
const SWUNG = pose({ armR: arm(44, 42, 10, 12), armL: arm(-36, -40, 20, 18), hipX: -0.17, hipRoll: 12, spineRoll: 3, footL: foot(-0.2, 0, 0, 34), footR: foot(0.3, 0.2, 0, 42), drop: 0.13 })
/** Руки в одну сторону, бёдра в другую. */
export const FLOSS: Seq = [[0, SWUNG], [1, flip(SWUNG)], [2, SWUNG], [3, flip(SWUNG)]]
/** Колено высоко, ладонь ложится на него, другой локоть отведён; шаг широко, руки перед собой. Сверено с видео. */
export const WHIP: Seq = sway(
  pose({ armR: arm(8, -84, 16, 26), armL: arm(64, 16, 10, 20), footL: foot(-0.08, 0.44, 0.28), footR: foot(0.09), hipX: 0.05, turn: 20, spineRoll: 5, spinePitch: 16, headPitch: -6, drop: 0.03 }),
  pose({ armR: arm(16, 0, 26, 36), armL: arm(10, -30, 22, 46), footR: foot(0.24, 0, 0, 28), footL: foot(-0.24, 0, 0, 28), hipX: 0.02, turn: 4, drop: 0.2 }), 'hit',
)
/** Корпус отклонён, ладонь проходит у лица, другая рука внизу; через низкую стойку на другую сторону. Сверено с видео. */
export const DOUGIE: Seq = sway(
  pose({ armR: arm(34, -130, 28, 44), armL: arm(-10, -26, 14, 20), footR: foot(0.36, 0, 0, 34), footL: foot(-0.32, 0.03, 0, 30), hipX: 0.1, hipRoll: -6, spineRoll: -10, headRoll: -8, drop: 0.1 }),
  pose({ armR: arm(12, -96, 24, 54), armL: arm(8, -42, 20, 34), footR: foot(0.24), footL: foot(-0.3, 0.05), hipX: 0.02, turn: 6, spinePitch: 17, headPitch: -4, drop: 0.28 }), 'flow', 'flow',
)
// ---------- ещё двенадцать с той же страницы: для рока, латино, диско и электро ----------
/** Нога выбрасывается вперёд и в сторону, кулаки у груди; ноги вместе накрест. Сверено с видео. */
export const CHARLESTON: Seq = sway(
  pose({ armR: arm(22, -30, 26, 64), armL: arm(29, -98, 20, 54), footL: foot(-0.44, 0.2, 0.32, 28), footR: foot(0.07), hipX: 0.04, turn: 4, spineRoll: 5, drop: 0.1 }),
  pose({ armR: arm(21, 6, 14, 58), armL: arm(12, -28, 18, 50), footR: foot(-0.04, 0.05, 0.13), footL: foot(0.03, 0, -0.12), hipX: 0, spinePitch: 8, drop: 0.14 }), 'hop', 'hop',
)
/** Пинок вперёд, кулаки у головы; выпад с рукой в сторону, голова вниз. Сверено с видео. */
export const HEAD_BANG: Seq = sway(
  pose({ armR: arm(-20, -148, 26, 44), armL: arm(24, -122, 20, 48), footL: foot(-0.14, 0.32, 0.44), footR: foot(0.08), hipX: 0.05, turn: -20, spineRoll: 4, headPitch: -12, drop: 0.05 }),
  pose({ armR: arm(24, -146, 40, 50), armL: arm(80, 62, 30, 42), footL: foot(-0.5, 0, 0, 38), footR: foot(0.2, 0.05, -0.08, 24), hipX: -0.14, spineRoll: 6, spinePitch: 20, headPitch: 22, drop: 0.24 }), 'swing', 'hit',
)
/** Ап-рок: наклон с ногой назад, подскок с руками вверх, пинок вперёд, глубокий присед. Сверено с видео. */
export const BROOKLYN_ROCK: Seq = [
  [0, pose({ armR: arm(74, 36, 8, 14), armL: arm(30, 14, 8, 20), footR: foot(0.3, 0.2, -0.4), footL: foot(-0.06), hipX: -0.04, turn: -30, spineRoll: -12, spinePitch: 24, headPitch: -12, drop: 0.16 })],
  [1, pose({ ...both(118, 156, 16, 18), ...feet(0.1), drop: 0.04 }), 'hop'],
  [2, pose({ ...both(34, 20, 46, 50), footL: foot(-0.14, 0.32, 0.6), footR: foot(0.07), hipX: 0.03, turn: -12, drop: 0.08 })],
  [3, pose({ ...both(30, -44, 30, 40), footL: foot(-0.26, 0.05, 0, 48), footR: foot(0.26, 0.05, 0, 48), spinePitch: 18, headPitch: -8, drop: 0.42 }), 'hit'],
]
/** Колено накрест перед собой, руки в противоход; та же нога сгибается назад. Сверено с видео. */
export const KID_N_PLAY: Seq = sway(
  pose({ armR: arm(19, -146, 16, 40), armL: arm(56, 33, 8, 18), footL: foot(0.02, 0.38, 0.34, 20), footR: foot(0.08), hipX: 0.06, turn: 26, drop: 0.05 }),
  pose({ armR: arm(14, -66, 40, 50), armL: arm(30, 0, 8, 14), footL: foot(-0.08, 0.34, -0.38), footR: foot(0.08), hipX: 0.06, turn: 22, spineRoll: -6, spinePitch: 12, headPitch: -6, drop: 0.06 }), 'hop', 'hop',
)
/** Нога поднята назад, руки в одну сторону; шаг накрест, руки вниз. Сверено с видео. */
export const SUSIE_Q: Seq = sway(
  pose({ armR: arm(8, 76, 22, 42), armL: arm(6, -84, 28, 36), footL: foot(-0.16, 0.26, -0.3), footR: foot(0.03), hipX: 0, turn: -13, spineRoll: 7, drop: 0.1 }),
  pose({ armR: arm(20, -20, 24, 36), armL: arm(0, 6, 14, 22), footR: foot(-0.2, 0, 0.1, 20), footL: foot(0.16, 0.03, -0.08, 20), hipX: -0.02, spineRoll: -6, spinePitch: 8, drop: 0.16 }), 'swing', 'flow',
)
/** Ноги чертят букву V: наружу по одной, внутрь по одной, руки за ними. */
export const V_STEP: Seq = (() => {
  const UP = arm(30, 156, 26, 48), LOW = arm(14, 6, 14, 24)
  return [
    [0, pose({ armR: UP, armL: LOW, footR: foot(0.38, 0, 0.4, 30), footL: foot(-0.12, 0.05, -0.04), hipX: 0.14, hipZ: 0.2, spineRoll: 4, drop: 0.17 })],
    [1, pose({ armR: UP, armL: UP, footR: foot(0.38, 0, 0.4, 30), footL: foot(-0.38, 0, 0.4, 30), hipZ: 0.36, drop: 0.24 })],
    [2, pose({ armR: LOW, armL: UP, footR: foot(0.12, 0.05, 0), footL: foot(-0.38, 0, 0.4, 30), hipX: -0.16, hipZ: 0.2, spineRoll: -4, drop: 0.17 })],
    [3, pose({ armR: LOW, armL: LOW, footR: foot(0.12), footL: foot(-0.12), hipZ: -0.03, spinePitch: 6, drop: 0.08 })],
  ]
})()
/** Широкая стойка, бёдра скручены, руки свободно внизу; ноги съезжаются. Сверено с видео. */
export const PEPPER_SEED: Seq = sway(
  pose({ armR: arm(-26, -52, 32, 42), armL: arm(58, 54, 12, 24), hipX: 0.1, hipRoll: -9, spineRoll: 8, turn: 24, spinePitch: 8, footR: foot(0.44, 0, 0, 44), footL: foot(-0.4, 0.05, 0, 40), drop: 0.3 }),
  pose({ armR: arm(36, 30, 16, 38), armL: arm(6, -54, 24, 48), footR: foot(0.16), footL: foot(-0.14, 0.06, -0.1), hipX: 0.02, spinePitch: 9, drop: 0.05 }), 'hit',
)
/** Хлопок над головой, руки раскрылись вниз с приседом, хлопок внизу, снова раскрылись. Сверено с видео. */
export const THUNDER_CLAP: Seq = (() => {
  const up = pose({ ...both(140, 192, 16, 18), footR: foot(0.12, 0.05), footL: foot(-0.12), turn: 16, drop: 0.02 })
  const open = pose({ armR: arm(50, 60, 20, 44), armL: arm(64, 70, 20, 34), footR: foot(0.24, 0, 0, 30), footL: foot(-0.26, 0.05, 0, 30), hipX: 0.06, turn: 18, spineRoll: 9, spinePitch: 6, drop: 0.26 })
  const low = pose({ ...both(6, -26, 20, 32), footR: foot(0.1), footL: foot(-0.1, 0.1, 0.2), hipX: 0.03, spinePitch: 22, headPitch: -8, drop: 0.12 })
  return [[0, up, 'hit'], [1, open], [2, low, 'hit'], [3, flip(open)]]
})()
/** Рука указывает вверх в сторону, потом другая; обе в стороны; с ними же присели. Сверено с видео. */
export const UNCLE_SAM: Seq = (() => {
  const point = pose({ armL: arm(101, 106, 14, 18), armR: arm(10, 7, 12, 22), footL: foot(-0.1), footR: foot(0.16, 0.05), hipX: 0.03, spineRoll: 7, headYaw: -22, drop: 0.05 })
  const wide = pose({ ...both(97, 92, 12, 26), ...feet(0.1), drop: 0.04 })
  const low = pose({ ...both(88, 84, 12, 26), ...feet(0.2), spinePitch: 14, headPitch: -6, drop: 0.38 })
  return [[0, point, 'hit'], [1, flip(point), 'hit'], [2, wide, 'hit'], [3, low, 'hit']]
})()
/** Присядка: почти на корточках, нога вперёд и в сторону, руки раскрыты и подняты; в середине руки сложены. Глубина и руки сверены с видео. */
export const KAZOTSKY = sway(
  pose({ ...both(88, 128, 6, 14), footR: foot(0.2, 0.22, 0.6, 16), footL: foot(-0.09, 0.02, 0, 40), hipX: -0.07, spinePitch: -4, drop: 0.38 }),
  pose({ ...both(46, -56, 46, 44), footL: foot(-0.2, 0.04, 0, 54), footR: foot(0.2, 0.04, 0, 54), drop: 0.46, spinePitch: 10 }), 'hop', 'hop',
)
/** Нога в сторону, руки раскрыты; другая нога, руки вместе вниз; снова; «суп» к лицу. Сверено с видео. */
export const CHICKEN_NOODLE: Seq = (() => {
  const open = pose({ ...both(58, 30, 14, 20), footL: foot(-0.46, 0.16, 0.12, 30), footR: foot(0.08), hipX: 0.06, spinePitch: 8, drop: 0.06 })
  const shut = pose({ ...both(10, -34, 18, 40), footR: foot(0.44, 0.1, 0.1, 30), footL: foot(-0.08), hipX: -0.06, turn: -8, spinePitch: 14, headPitch: -6, drop: 0.14 })
  const soup = pose({ ...both(10, -132, 28, 50), ...feet(0.16), drop: 0.18, headPitch: 6 })
  return [[0, open, 'hop'], [1, shut, 'hop'], [2, open, 'hop'], [3, soup]]
})()
/** Прыжок вперёд, руки вверх; назад, кулаки к груди; наклон в одну сторону и в другую. Сверено с видео. */
export const WOBBLE: Seq = (() => {
  const side = pose({ armR: arm(-16, -84, 20, 50), armL: arm(22, -18, 14, 46), footR: foot(0.16, 0.05, 0, 24), footL: foot(-0.44, 0, 0, 36), hipX: -0.12, hipRoll: 7, turn: -18, spineRoll: 9, drop: 0.26 })
  const go = shifted(pose({ ...both(52, 92, 26, 42), ...feet(0.12), drop: 0.05 }), 0, 0.2)
  const back = shifted(pose({ ...both(32, -50, 34, 48), ...feet(0.12), drop: 0.14, spinePitch: 6 }), 0, -0.14)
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
