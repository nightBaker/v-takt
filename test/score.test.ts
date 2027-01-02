import { describe, expect, it } from 'vitest'
import { CALIBRATION, REPEATS, STAND, poseAt, repeatAt, type Dance, type Level } from '../src/dance/choreo'
import { LEVELS, SONGS, seconds } from '../src/dance/songs'
import { solveJoints, type Joints } from '../src/dance/rig'
import { buildReference } from '../src/score/limbs'
import { calibrate } from '../src/score/calibrate'
import { scoreMove, summarize, winner, type BodyMode, type MoveScore } from '../src/score/score'
import { ceiling, tally } from '../src/score/streak'
import type { LimbSeries } from '../src/score/series'
import { passesSelfTest } from '../src/pose/selftest'
import { POINT } from '../src/pose/protocol'
import { gauss, play, rng, type Bot } from './players'

const BONES = ['shL elL', 'elL wrL', 'shR elR', 'elR wrR', 'hiL knL', 'knL anL', 'hiR knR', 'knR anR', 'hiL hiR', 'shL shR'].map((b) => b.split(' ') as [keyof Joints & 'shL', keyof Joints & 'elL'])
const DANCE = SONGS[0]!.dances.medium
const ref = buildReference(DANCE)
const ALL = SONGS.flatMap((song) => (Object.keys(LEVELS) as Level[]).map((l) => [song.dances[l].id, song.dances[l]] as const))
/** Итог робота на любом танце. */
const on = (d: Dance, b: Bot) => { const r = buildReference(d), s = play(d, b); return summarize(d.moves.map((m) => scoreMove(r, s, m, 0, 'full'))) }
const run = (s: LimbSeries, delay = 0, mode: BodyMode = 'full') =>
  summarize(DANCE.moves.map((m) => scoreMove(ref, s, m, delay, mode)))
const bot = (b: Bot, delay = 0, mode: BodyMode = 'full') => run(play(DANCE, b), delay, mode)

describe.each(ALL)('танец %s', (_, d) => {
  it('длится от одной до полутора минут', () => {
    expect(seconds(d)).toBeGreaterThan(60)
    expect(seconds(d)).toBeLessThan(90)
  })
  it('движется без рывков', () => {
    let worst = 0, where = ''
    const at = (beat: number) => { const j = solveJoints(poseAt(d, beat)); return BONES.map(([a, b]) => j[b].clone().sub(j[a]).normalize()) }
    const step = 1 / 60 / d.beat
    let last = at(-2)
    for (let beat = -2 + step; beat < d.beats + 1; beat += step) {
      const now = at(beat)
      now.forEach((v, k) => {
        const turn = (Math.acos(Math.min(1, v.dot(last[k]!))) * 180) / Math.PI
        if (turn > worst) { worst = turn; where = `${BONES[k]}, доля ${beat.toFixed(1)}` }
      })
      last = now
    }
    expect(worst, where).toBeLessThan(25)
  })
  it('судится честно: точный набирает почти всё, стоящий ничего, опоздание измеряется верно', () => {
    const good = on(d, {}), still = on(d, { pose: () => STAND, noise: 4 }), late = on(d, { delay: 0.2, wobble: 0.02 })
    expect(good.points).toBeGreaterThan(0.97 * ceiling(d.moves.length))
    expect(still.total).toBeLessThan(5)
    expect(Math.abs(late.lag! - 0.2)).toBeLessThan(0.02)
    expect(late.accuracy).toBeGreaterThan(90)
    expect(late.timing).toBeLessThan(75)
  })
})

describe('уровни', () => {
  it.each(SONGS.map((x) => [x.name, x] as const))('%s: чем выше уровень, тем больше поз и строже счёт', (_, song) => {
    const { easy, medium, hard } = song.dances
    expect(easy.keys.length).toBeLessThan(medium.keys.length)
    expect(medium.keys.length).toBeLessThan(hard.keys.length)
    // Среднее по трём игрокам: ошибки одного могут случайно лечь на движения одного уровня.
    const clumsy = [easy, medium, hard].map((d) => [3, 5, 7].reduce((n, seed) => n + on(d, { sloppy: 25, wobble: 0.05, delay: 0.12, seed }).total / 3, 0))
    expect(clumsy[0]!).toBeGreaterThan(clumsy[1]! + 5)
    expect(clumsy[1]!).toBeGreaterThan(clumsy[2]! + 3)
  })
  it('ни одна поза не выпадает из-за темпа', () => {
    expect(ALL.filter(([, d]) => d.lost.length).map(([id, d]) => `${id}: ${d.lost.join(', ')}`)).toEqual([])
  })
  it.each(ALL)('%s: каждое движение идёт дважды подряд и больше не возвращается', (_, d) => {
    const dance = d.moves.slice(0, -1) // последний такт: финальная поза
    const names = dance.map((m) => m.name), runs = names.filter((n, i) => n !== names[i - 1])
    expect(new Set(runs.map((n) => n.replace(', быстро', ''))).size).toBe(runs.length)
    expect(runs.length).toBeGreaterThanOrEqual(16)
    for (const name of runs) {
      const bars = dance.filter((m) => m.name === name)
      expect(bars.reduce((n, m) => n + m.times, 0), name).toBe(REPEATS)
      // Все повторы одинаковые, в том числе два внутри одного такта.
      const reps = bars.flatMap((m) => Array.from({ length: m.times }, (_, i) => {
        const from = m.start + (i * m.beats) / m.times, to = from + m.beats / m.times
        // Рука после полного оборота стоит там же, хотя угол другой.
        return JSON.stringify(d.keys.filter((k) => k.beat >= from && k.beat < to).map((k) => [k.beat - from, k.pose, k.how]), (key, v) =>
          key === 'ua' || key === 'fa' ? [((Math.round(v[0]) % 360) + 360) % 360, v[1]] : v)
      }))
      expect(new Set(reps).size, name).toBe(1)
    }
  })
  it('счётчик повторов идёт от одного до двух и называет следующее движение', () => {
    for (const s of SONGS) for (const d of Object.values(s.dances)) {
      const last = d.moves.at(-1)!, seen: number[] = []
      for (let b = 0; b < last.start; b += 0.5) { const r = repeatAt(d, b)!; expect(r.of).toBe(REPEATS); if (seen.at(-1) !== r.nth) seen.push(r.nth) }
      expect(seen.join('')).toBe('12'.repeat(seen.length / REPEATS))
      expect(repeatAt(d, last.start - 1)!.next).toBe(last.name)
      expect(repeatAt(d, last.start)).toMatchObject({ nth: 1, of: 1, next: '' })
      expect(repeatAt(d, d.beats)).toBeNull()
    }
  })
  it('«Наш двор» проходит все 16 базовых движений урока', () => {
    const all = new Set(DANCE.moves.map((m) => m.name))
    for (const n of ['Стив Мартин', 'Раннинг мэн', 'Кик', 'Роджер Рэббит', 'Альф', 'Крисс-кросс', 'Шемрок', 'Пати Дюк', 'Монастери', 'Барт Симпсон', 'Бобби Браун', 'Хэппи фит', 'Спанч Боб', 'Пати машин', 'ATL-стомп', 'Рибок'])
      expect(all.has(n), n).toBe(true)
  })
  it('на лёгком позы меняются не чаще раза в две доли', () => { for (const s of SONGS) expect(s.dances.easy.tightest).toBeGreaterThanOrEqual(2) })
})

describe('серии', () => {
  const at = (...totals: number[]) => tally(totals.map((total): MoveScore => ({ accuracy: 0, timing: 0, lag: 0, total })))
  it('добавка начинается с третьего движения подряд и растёт', () => {
    expect(at(90, 90).bonus).toBe(0)
    expect(at(90, 90, 90).bonus).toBe(10)
    expect(at(...Array<number>(6).fill(90)).bonus).toBe(10 * 3 + 20)
    expect(at(...Array<number>(10).fill(90)).bonus).toBe(10 * 3 + 20 * 4 + 30)
  })
  it('«Хорошо» серию не рвёт, а промах рвёт', () => {
    expect(at(90, 90, 60, 90)).toMatchObject({ streak: 3, bonus: 10, longest: 3 })
    expect(at(90, 90, 20, 90)).toMatchObject({ streak: 1, bonus: 0, longest: 2 })
  })
})

describe('очки', () => {
  it('точный танцор получает почти максимум', () => {
    const s = bot({})
    expect(s.accuracy).toBeGreaterThan(95)
    expect(s.timing).toBeGreaterThan(97)
  })
  it('стоящий на месте не получает очков', () => expect(bot({ pose: () => STAND, noise: 4 }).total).toBeLessThan(5))
  it('случайные движения почти не дают очков', () => {
    const r = rng(9)
    const keys = Array.from({ length: DANCE.beats + 12 }, () => {
      const d = () => ({ ua: [90 + 70 * gauss(r), 0], fa: [90 + 70 * gauss(r), 0] }) as const
      return { ...STAND, armL: d(), armR: d() }
    })
    expect(bot({ pose: (b) => keys[Math.max(0, Math.floor(b) + 4)]! }).total).toBeLessThan(35)
  })
  it.each([-0.3, -0.2, -0.1, 0.05, 0.1, 0.2, 0.3])('находит сдвиг %s с', (delay) => {
    const s = bot({ delay, wobble: 0.02 })
    expect(Math.abs(s.lag! - delay)).toBeLessThan(0.02)
    expect(s.accuracy).toBeGreaterThan(90) // опоздание не должно портить точность
  })
  it('чем больше опоздание, тем меньше очков за такт', () => {
    const t = [0, 0.1, 0.18, 0.26, 0.34].map((delay) => bot({ delay }).timing)
    for (let i = 1; i < t.length; i++) expect(t[i]!).toBeLessThan(t[i - 1]!)
    expect(t[4]!).toBeLessThan(10)
  })
  it('чем небрежнее движения, тем ниже точность', () => {
    const a = [0, 20, 40, 70].map((sloppy) => bot({ sloppy, seed: 4 }).accuracy)
    for (let i = 1; i < a.length; i++) expect(a[i]!).toBeLessThan(a[i - 1]!)
  })
  it('перепутанные стороны стоят очков', () => {
    expect(bot({ mirrored: true }).accuracy).toBeLessThan(bot({}).accuracy - 25)
  })
  it('уйти из кадра невыгодно', () => {
    expect(bot({ hide: [1, 2, 3, 4] }).accuracy).toBeLessThan(45)
    expect(bot({ hide: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }).total).toBeLessThan(1)
  })
  it('частота камеры и пропуски кадров не меняют итог', () => {
    const base = bot({ delay: 0.12 }).total
    expect(Math.abs(bot({ delay: 0.12, fps: 15 }).total - base)).toBeLessThan(3)
    expect(Math.abs(bot({ delay: 0.12, drop: 0.3 }).total - base)).toBeLessThan(3)
  })
  it('режим верха тела не наказывает за невидимые ноги', () => {
    expect(bot({ hide: [5, 6, 7, 8] }, 0, 'upper').accuracy).toBeGreaterThan(95)
  })
})

describe('победитель', () => {
  it('ритмичный обыгрывает опаздывающего при равной точности', () => {
    const a = bot({ delay: 0.02, sloppy: 12, wobble: 0.03, seed: 2 }), b = bot({ delay: 0.22, sloppy: 12, wobble: 0.03, seed: 2 })
    expect(winner(a, b)).toBe(0)
    expect(winner(b, a)).toBe(1)
  })
  it('шум распознавания не решает исход и у средних танцоров, хотя серии усиливают разницу', () => {
    // Двое танцуют одинаково неточно, отличается только шум камеры.
    const r = [11, 12, 13, 14, 15, 16].map((seed) => {
      const a = play(DANCE, { sloppy: 0, delay: 0.16, noise: 6, seed }), b = play(DANCE, { sloppy: 0, delay: 0.16, noise: 6, seed: seed + 50 })
      return Math.abs(run(a).points - run(b).points)
    })
    expect(Math.max(...r)).toBeLessThan(40)
  })
  it('шум распознавания сам по себе не решает исход', () => {
    const totals = Array.from({ length: 12 }, (_, i) => bot({ seed: 50 + i, noise: 6 }).total)
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThan(1)
  })
})

describe('самопроверка распознавания', () => {
  const good = new Float32Array(33 * POINT)
  for (const [i, x, y] of [[0, 0.444, 0.272], [11, 0.531, 0.338], [12, 0.348, 0.347], [13, 0.645, 0.409], [14, 0.266, 0.28], [15, 0.565, 0.481], [16, 0.19, 0.194], [23, 0.523, 0.551], [24, 0.414, 0.558], [25, 0.601, 0.699], [26, 0.359, 0.699], [27, 0.626, 0.852], [28, 0.384, 0.854]] as const) good.set([x, y, 1], i * POINT)
  it('принимает верный ответ и отвергает перепутанный', () => {
    expect(passesSelfTest(good)).toBe(true)
    expect(passesSelfTest(null)).toBe(false)
    expect(passesSelfTest(new Float32Array(33 * POINT))).toBe(false)
    const swapped = good.slice()
    swapped.set(good.slice(15 * POINT, 16 * POINT), 16 * POINT)
    swapped.set(good.slice(16 * POINT, 17 * POINT), 15 * POINT)
    expect(passesSelfTest(swapped)).toBe(false)
  })
})

describe('калибровка', () => {
  it('большая задержка телевизора не меняет честность счёта', () => {
    const lag = 1.1
    const c = calibrate([play(CALIBRATION, { delay: lag, wobble: 0.02 })])
    const onBeat = bot({ delay: lag }, c.delay), late = bot({ delay: lag + 0.2 }, c.delay)
    expect(onBeat.timing).toBeGreaterThan(95)
    expect(Math.abs(late.lag! - 0.2)).toBeLessThan(0.03)
  })
  it.each([0, 0.08, 0.16, 0.3, 0.5, 0.9, 1.4])('измеряет задержку %s с', (delay) => {
    const c = calibrate([play(CALIBRATION, { delay, wobble: 0.03, noise: 5, sloppy: 10 })])
    expect(c.ok).toBe(true)
    expect(Math.abs(c.delay - delay)).toBeLessThan(0.025)
  })
  it('не верит тому, кто не двигался в такт', () => {
    const r = rng(3)
    const shift = Array.from({ length: 60 }, () => gauss(r) * 0.8)
    expect(calibrate([play(CALIBRATION, { pose: () => STAND })]).ok).toBe(false)
    expect(calibrate([play(CALIBRATION, { pose: (b) => poseAt(CALIBRATION, b + shift[Math.max(0, Math.floor(b / 4) + 2)]!) })]).ok).toBe(false)
  })
  it('поправка возвращает честный счёт при запаздывающей камере', () => {
    const lag = 0.21
    const c = calibrate([play(CALIBRATION, { delay: lag, wobble: 0.02 }), play(CALIBRATION, { delay: lag, wobble: 0.02, seed: 7 })])
    const raw = bot({ delay: lag }), fixed = bot({ delay: lag }, c.delay)
    expect(raw.timing).toBeLessThan(60)
    expect(fixed.timing).toBeGreaterThan(95)
  })
})
