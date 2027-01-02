// Движения из танцев Майкла Джексона. Каждое поставлено по кадрам урока на YouTube, ролики перечислены в README.
// Это отдельные узнаваемые движения, а не хореография клипов. Правила те же, что в lesson.ts: такт, две стороны, рук за спиной нет,
// корпус повёрнут не больше чем на 35 градусов, поэтому движения, которые в танце идут боком к залу, здесь идут вполоборота.
import { mirrorPose as flip, type PoseSpec } from './rig'
import { arm, feet, foot, pose, shifted, type How, type Seq } from './choreo'

const both = (...a: Parameters<typeof arm>) => ({ armL: arm(...a), armR: arm(...a) })
/** Вправо, середина, влево, середина. */
const sway = (a: PoseSpec, b: PoseSpec, howA?: How, howB?: How): Seq => [[0, a, howA], [1, b, howB], [2, flip(a), howA], [3, flip(b), howB]]

// ---------- Billie Jean ----------
/** Вполоборота: одна ступня плоско скользит назад, другая стоит на носке с согнутым коленом; потом они меняются. */
export const MOONWALK: Seq = (() => {
  const body = { turn: 32, spinePitch: 6, hipZ: -0.04, drop: 0.1 }
  const a = pose({ ...body, armR: arm(36, 30, -24, -4), armL: arm(26, 84, 24, 48), footL: foot(-0.09, 0, -0.36), footR: foot(0.1, 0.07, 0.18) })
  const b = pose({ ...body, armR: arm(26, 84, 24, 48), armL: arm(36, 30, -24, -4), footL: foot(-0.1, 0.07, 0.18), footR: foot(0.09, 0, -0.36) })
  return [[0, a, 'flow'], [1, b, 'flow'], [2, a, 'flow'], [3, b, 'flow']]
})()
/** Присели вполоборота, руки вниз; колено взлетает, голень хлещет вперёд, кисти у плеч. */
export const MJ_KICK: Seq = sway(
  pose({ armR: arm(28, 34, 12, 44), armL: arm(14, -40, 16, 50), footR: foot(0.12, 0, 0.06), footL: foot(-0.14, 0.06, -0.24), hipX: 0.04, turn: -22, spinePitch: 10, drop: 0.22 }),
  pose({ armR: arm(32, 160, 17, 52), armL: arm(24, 150, 22, 52), footR: foot(0.06), footL: foot(-0.06, 0.58, 0.58), hipX: 0.03, turn: -22, spinePitch: -2, drop: 0.03 }), 'swing', 'hit',
)
/** Вес на одной ноге, другая вытянута вперёд и в сторону: ладонь у лица, колено согнуто; нога выпрямилась на пятку, рука указала вниз. */
export const HEEL_TAP: Seq = sway(
  pose({ armR: arm(24, 138, 22, 52), armL: arm(6, -24, 0, 26), footR: foot(0.2, 0, -0.14, 24), footL: foot(-0.26, 0.04, 0.2, 24), hipX: 0.1, turn: -22, spineRoll: 5, spinePitch: 8, drop: 0.2 }),
  pose({ armR: arm(34, 44, -10, 10), armL: arm(6, -30, 4, 44), footR: foot(0.2, 0, -0.14, 24), footL: foot(-0.44, 0.07, 0.34, 20), hipX: 0.12, turn: -22, spineRoll: 11, spinePitch: 6, drop: 0.12 }), 'swing', 'hit',
)
/** Колени наружу, присели; нога вытянулась в сторону на пятку, рука указывает туда же. */
export const BILLIE_JEAN: Seq = sway(
  pose({ armR: arm(36, 48, -14, 2), armL: arm(10, 6, -6, 22), footR: foot(0.5, 0.07, 0, 34), footL: foot(-0.24, 0, 0, 24), hipX: -0.1, turn: -10, spineRoll: -6, spinePitch: 10, drop: 0.1 }),
  pose({ ...both(44, -44, 6, 32), footR: foot(0.2, 0, 0, 62), footL: foot(-0.2, 0, 0, 62), spinePitch: 6, drop: 0.3 }), 'hit',
)
/** Одна ступня на носке накрест, колено согнуто; тело скользит в сторону, ноги разъехались. */
export const SIDE_GLIDE: Seq = sway(
  pose({ armR: arm(50, 20, 4, 30), armL: arm(22, -58, 8, 40), footR: foot(0.12, 0, 0, 20), footL: foot(-0.06, 0.07, 0.16, -34), hipX: 0.06, turn: -16, spineRoll: 5, drop: 0.16 }),
  shifted(pose({ armR: arm(30, 84, 6, 34), armL: arm(50, 38, 0, 24), footR: foot(0.4, 0, 0, 36), footL: foot(-0.26, 0.03, 0, 20), hipX: 0.06, turn: -8, spineRoll: -6, spinePitch: 6, drop: 0.14 }), 0.06), 'swing', 'flow',
)
/** Присели, руки внизу; взлетели на носки: колени вперёд, руки вверх. */
export const TOE_STAND: Seq = sway(
  pose({ armR: arm(24, -6, 10, 40), armL: arm(20, 12, -12, 30), footR: foot(0.1), footL: foot(-0.1), turn: 18, spinePitch: 14, drop: 0.28 }),
  pose({ armR: arm(128, 168, 30, 18), armL: arm(152, 176, 22, 16), footR: foot(0.08, 0.07, 0.04), footL: foot(-0.08, 0.07, -0.1), turn: 28, spinePitch: -8, drop: 0 }), 'swing', 'hit',
)
// ---------- Thriller ----------
/** Когти: обе кисти подняты в одну сторону, колено вверх; шаг, руки падают поперёк тела. */
export const ZOMBIE: Seq = sway(
  pose({ armR: arm(62, 144, 12, 42), armL: arm(-14, -146, 42, 40), footR: foot(0.16, 0.32, 0.26, 24), footL: foot(-0.08), hipX: -0.06, turn: 24, spineRoll: -7, headYaw: 14, drop: 0.06 }),
  pose({ armR: arm(18, -66, 24, 42), armL: arm(20, -46, 20, 52), footR: foot(0.22, 0, 0.04, 22), footL: foot(-0.2, 0.04, 0, 22), hipX: 0.04, turn: -10, spineRoll: 5, spinePitch: 10, drop: 0.2 }), 'hit', 'swing',
)
/** Ноги вместе, хлопок над головой; широкий шаг в сторону, ладони у бёдер. */
export const THRILLER: Seq = (() => {
  const clap = (roll: number) => pose({ ...both(154, 176, 14, 14), ...feet(0.07), spineRoll: roll, drop: 0.02 })
  const step = pose({ armR: arm(26, -14, -6, 24), armL: arm(30, 20, -6, 22), footR: foot(0.24, 0, 0, 30), footL: foot(-0.5, 0.05, 0.04, 32), hipX: 0.04, turn: -8, spineRoll: 6, spinePitch: 14, drop: 0.28 })
  return [[0, clap(4), 'hit'], [1, step, 'hit'], [2, clap(-4), 'hit'], [3, flip(step), 'hit']]
})()
// ---------- Beat It ----------
/** Рука выстреливает прямо вверх, корпус тянется за ней; присели коленями наружу, другая рука согнута над головой. */
export const BEAT_IT: Seq = sway(
  pose({ armR: arm(164, 176, 12, 14), armL: arm(22, -36, 2, 28), footR: foot(0.1), footL: foot(-0.14, 0.06, 0), hipX: 0.06, turn: -12, spineRoll: -10, drop: 0.03 }),
  pose({ armR: arm(24, -14, 0, 28), armL: arm(108, 212, 32, 34), footR: foot(0.24, 0, 0, 46), footL: foot(-0.24, 0.05, 0, 46), hipX: 0.04, turn: 6, spineRoll: 7, spinePitch: 6, drop: 0.26 }), 'hit', 'hit',
)
/** Руки скрещены у груди, колени согнуты; руки разлетаются на высоту плеч, вес уходит в сторону. */
export const FLING: Seq = sway(
  pose({ armR: arm(26, -58, 26, 52), armL: arm(14, -54, 40, 60), footR: foot(0.24, 0, -0.08, 24), footL: foot(-0.24, 0.03, 0.12, 24), turn: -18, spinePitch: 6, drop: 0.26 }),
  pose({ armR: arm(104, 104, 18, 26), armL: arm(84, 82, -18, -22), footR: foot(0.3, 0, -0.06, 30), footL: foot(-0.36, 0.05, 0.1, 30), hipX: 0.14, turn: -28, spineRoll: -3, drop: 0.12 }), 'swing', 'hit',
)
// ---------- Bad ----------
/** Согнулись, руки обхватили живот; выпрямились, руки упали в стороны, голова назад. */
export const BAD: Seq = sway(
  pose({ armR: arm(-20, -86, 10, 24), armL: arm(14, -76, 18, 38), footR: foot(0.3, 0, 0.04, 28), footL: foot(-0.3, 0.04, -0.04, 28), hipX: 0.06, turn: -20, spineRoll: 14, spinePitch: 32, headPitch: 6, drop: 0.24 }),
  pose({ armR: arm(36, 30, -8, 14), armL: arm(46, 50, -6, 16), footR: foot(0.26, 0, 0.06, 28), footL: foot(-0.34, 0.04, -0.06, 28), hipX: 0.05, turn: -6, spineRoll: 8, spinePitch: -4, headPitch: -14, drop: 0.06 }), 'swing', 'hit',
)
// ---------- The Way You Make Me Feel ----------
/** Прямая нога взлетает в сторону, корпус от неё; широкий присед с наклоном, руки раскрыты внизу. */
export const SIDE_KICK: Seq = (() => {
  const kick = pose({ armR: arm(28, 40, -10, 12), armL: arm(30, 42, -8, 16), footR: foot(0.58, 0.4, 0.14, 24), footL: foot(-0.06), hipX: -0.08, spineRoll: -15, spinePitch: 8, drop: 0.03 })
  const low = pose({ ...both(48, 54, -8, 16), ...feet(0.32), spinePitch: 30, headPitch: -18, drop: 0.34 })
  return [[0, kick, 'hit'], [1, low, 'hit'], [2, flip(kick), 'hit'], [3, low, 'hit']]
})()
// ---------- They Don't Care About Us ----------
/** Марш: колено вверх, предплечье бьёт поперёк груди; нога встала, рука упала вниз. */
export const MARCH: Seq = sway(
  pose({ armR: arm(44, -104, 52, 24), armL: arm(14, 8, -4, 20), footR: foot(0.07), footL: foot(-0.07, 0.34, 0.24), hipX: 0.04, turn: -14, drop: 0.03 }),
  pose({ armR: arm(34, 26, -12, 16), armL: arm(20, 14, -6, 18), footR: foot(0.1), footL: foot(-0.1), spinePitch: 4, drop: 0.12 }), 'hit',
)
/** Мах прямой ногой и рукой в сторону; ноги вместе, ладонь к виску. */
export const SALUTE: Seq = sway(
  pose({ armR: arm(84, 82, 4, 20), armL: arm(18, 8, 2, 20), footR: foot(0.54, 0.34, 0.06, 26), footL: foot(-0.06), hipX: -0.08, spineRoll: -6, drop: 0.03 }),
  pose({ armR: arm(94, 222, 22, 26), armL: arm(48, -36, -6, 12), ...feet(0.07), drop: 0.04 }), 'swing', 'hit',
)
// ---------- Dancing Machine ----------
/** Робот: широкий присед, одна ладонь вверх, другая рука висит; обе кисти вверх, потом другая рука. */
export const ROBOT: Seq = sway(
  pose({ armR: arm(82, 186, 16, 42), armL: arm(26, 8, 6, 20), footR: foot(0.33, 0, 0, 52), footL: foot(-0.33, 0, 0, 52), spineRoll: -7, drop: 0.36 }),
  pose({ armR: arm(54, 166, 20, 48), armL: arm(50, 160, 24, 48), footR: foot(0.33, 0, 0, 40), footL: foot(-0.33, 0, 0, 40), drop: 0.18 }), 'hit', 'hit',
)
// ---------- Remember the Time ----------
/** Ладони-подносы: одна высоко, другая ниже, колено поднято; встали, ладони на одном уровне. */
export const PHARAOH: Seq = sway(
  pose({ armR: arm(26, 120, 20, 48), armL: arm(96, 184, 22, 30), footR: foot(0.06), footL: foot(-0.08, 0.34, 0.2), hipX: 0.04, drop: 0.03 }),
  pose({ ...both(40, 124, 14, 42), ...feet(0.12), spinePitch: 4, drop: 0.16 }), 'hit',
)
/** Шаг вперёд, прямые руки в стороны; предплечья сложены перед лицом; с другой ноги; руки углом и выпад. */
export const GLYPHS: Seq = (() => {
  const wide = pose({ ...both(88, 84, 4, 22), footL: foot(-0.06, 0, 0.22), footR: foot(0.08, 0.16, -0.3), hipZ: 0.12, spinePitch: 6, drop: 0.08 })
  const stack = pose({ ...both(66, -86, 54, 36), ...feet(0.08), drop: 0.1 })
  const angle = pose({ armR: arm(22, -96, 46, 36), armL: arm(82, -66, 46, 46), footR: foot(0.3, 0, -0.06, 28), footL: foot(-0.26, 0.04, 0.06, 24), hipX: 0.06, turn: 16, spineRoll: -4, drop: 0.24 })
  return [[0, wide, 'swing'], [1, stack, 'hit'], [2, flip(wide), 'swing'], [3, angle, 'hit']]
})()
// ---------- Smooth Criminal ----------
/** Колени наружу, пятки вверх, кисть у подбородка, корпус в сторону; колени внутрь, руки вниз. */
export const KNEES: Seq = sway(
  pose({ armR: arm(24, 196, 40, 52), armL: arm(42, 50, 0, 26), footR: foot(0.2, 0.07, -0.04, 62), footL: foot(-0.2, 0.07, 0.04, 62), hipX: 0.1, turn: -22, spineRoll: 11, drop: 0.22 }),
  pose({ ...both(22, 24, -8, 20), footR: foot(0.2, 0, 0, -44), footL: foot(-0.2, 0, 0, -44), hipX: 0.03, spinePitch: 6, drop: 0.05 }), 'hit',
)
/** Наклон: подсели, потом всё тело прямое и падает вперёд, пятки на полу. Повторяется в одну сторону, чтобы наклон было видно сбоку.
 *  В клипе танцоров держат крюки в полу, поэтому здесь наклон безопасный, около 30 градусов. */
export const LEAN: Seq = (() => {
  const low = pose({ armR: arm(38, -62, 16, 40), armL: arm(38, -62, 16, 40), footR: foot(0.1), footL: foot(-0.1), turn: 20, spinePitch: 4, drop: 0.24 })
  const tilt = pose({ armR: arm(40, 46, -30, -22), armL: arm(40, 46, -30, -22), footR: foot(0.09), footL: foot(-0.09), hipZ: 0.17, turn: 32, spinePitch: 32, headPitch: -12, drop: 0.03 })
  return [[0, low], [1, tilt, 'flow'], [2, low], [3, tilt, 'flow']]
})()
// ---------- финал ----------
/** Ноги вместе, кисть у полей шляпы; резкий выпад, рука указывает вверх в сторону. */
export const HAT: Seq = [
  [0, pose({ armR: arm(74, 214, 30, 36), armL: arm(34, -30, 2, 24), footR: foot(0.08), footL: foot(-0.12, 0.07, 0.1, -20), hipX: 0.04, turn: -16, headPitch: 14, drop: 0.14 }), 'hit'],
  [2, pose({ armR: arm(128, 130, 6, 8), armL: arm(40, -34, 0, 20), footR: foot(0.2, 0, 0, 24), footL: foot(-0.5, 0.06, 0.06, 30), hipX: 0.1, turn: 8, spineRoll: 8, headYaw: 20, headPitch: -6, drop: 0.14 }), 'hit'],
]
