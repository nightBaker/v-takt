// Песни: темп, оформление сцены и программа танца на каждом уровне.
import { again, build, halfTime, quick, type Dance, type Groove, type Level, type Program } from './choreo'
import * as L from './lesson'

/** Цвета сцены и костюмов. */
export interface Theme {
  back: string
  arches: readonly string[]
  floor: string
  podium: readonly [side: string, top: string]
  flash: string
  /** Цвет названия на карточке танца. */
  ink: string
  lead: Outfit
  crew: Outfit
}
export interface Outfit { skin: string; top: string; pants: string; shoes: string; sole: string; hair: string; glove: string; shades: string }

/** Записанный трек. Лицензия CC BY разрешает брать его, если назвать автора: подпись видна при выборе танца. */
export interface Recording {
  /** Отрезок в public/music, его готовит tools/cut.mjs. */
  file: string
  title: string
  artist: string
  source: string
  license: '3.0' | '4.0'
}
export interface Song {
  id: string
  name: string
  /** Что написано на карточке под названием: трек или стиль. */
  style: string
  track?: Recording
  bpm: number
  theme: Theme
  dances: Record<Level, Dance>
}

/** Манера качаться: чем ниже приседает тело на каждую долю, тем больше это похоже на хип-хоп. */
export const GROOVES = {
  DEEP: { bounce: 0.065, rock: 9, nod: 11, shrug: 0.02 },
  FUNKY: { bounce: 0.05, rock: 6, nod: 8, shrug: 0.015 },
  HARD: { bounce: 0.05, rock: 7, nod: 9, shrug: 0.012 },
  SMOOTH: { bounce: 0.032, rock: 3, nod: 5, shrug: 0.01 },
  STIFF: { bounce: 0.008, rock: 0, nod: 0, shrug: 0 },
} satisfies Record<string, Groove>

export const LEVELS: Record<Level, string> = { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' }

const make = (id: string, name: string, music: Recording | string, bpm: number, groove: Groove, theme: Theme, medium: Program, hard: Program): Song => ({
  id, name, bpm, theme,
  ...(typeof music === 'string' ? { style: music } : { style: music.title, track: music }),
  dances: {
    // По этому ключу хранятся рекорды. Он меняется, только когда меняется длина танца.
    easy: build(`${id}-easy-x4`, 'easy', 60 / bpm, halfTime(medium), groove),
    medium: build(`${id}-medium-x4`, 'medium', 60 / bpm, medium, groove),
    hard: build(`${id}-hard-x4`, 'hard', 60 / bpm, hard, groove),
  },
})
const { DEEP, FUNKY, HARD, SMOOTH, STIFF } = GROOVES

// «Наш двор» проходит все 16 базовых движений урока.
const HOOD = make('hood', 'Наш двор', {
  file: 'hood.mp3', title: 'Griphop', artist: 'Kevin MacLeod', license: '4.0',
  source: 'https://incompetech.com/music/royalty-free/',
}, 90, DEEP, {
  back: '#33323b', arches: ['#ff7a1a', '#33323b', '#8e8c99', '#26252c', '#ff7a1a', '#33323b', '#f6efe4'],
  floor: '#1e1d23', podium: ['#8a3d08', '#cfc8bc'], flash: '#ffd9a8', ink: '#fff',
  lead: { skin: '#9a5a36', top: '#ff7a1a', pants: '#26252c', shoes: '#ffffff', sole: '#ff7a1a', hair: '#17110f', glove: '#26252c', shades: '#17110f' },
  crew: { skin: '#c08458', top: '#a9a6b5', pants: '#5a2c0c', shoes: '#ffffff', sole: '#ff7a1a', hair: '#17110f', glove: '#ffb070', shades: '#ff7a1a' },
}, [
  ...again('Альф', L.ALF), ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Раннинг мэн', L.RUNNING_MAN), ...again('Монастери', L.MONESTARY),
  ...again('Кик', L.KICK), ...again('Рибок', L.REEBOK), ...again('Шемрок', L.SHAMROCK), ...again('Роджер Рэббит', L.ROGER_RABBIT),
  ...again('Хэппи фит', L.HAPPY_FEET), ...again('Пати Дюк', L.PARTY_DUKE), ...again('Стив Мартин', L.STEVE_MARTIN), ...again('Крисс-кросс', L.KRISS_KROSS),
  ...again('Бобби Браун', L.BOBBY_BROWN), ...again('Пати машин', L.PARTY_MACHINE), ...again('Спанч Боб', L.SPONGE_BOB), ...again('ATL-стомп', L.ATL_STOMP),
  ['Бибой', L.BBOY],
], [
  ...again('Пати машин', L.PARTY_MACHINE), ...again('Крисс-кросс', L.KRISS_KROSS), ...again('Ву-чанг', L.WU_CHUNG), ...quick('Барт Симпсон', L.BART_SIMPSON), ...quick('Кик', L.KICK),
  ...again('Спанч Боб', L.SPONGE_BOB), ...again('Бобби Браун', L.BOBBY_BROWN), ...again('ATL-стомп', L.ATL_STOMP), ...quick('Рибок', L.REEBOK), ...quick('Монастери', L.MONESTARY),
  ...again('Даги', L.DOUGIE), ...again('Шемрок', L.SHAMROCK), ...again('Хэппи фит', L.HAPPY_FEET), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Стив Мартин', L.STEVE_MARTIN),
  ...again('Баскетбол', L.BASKETBALL), ...again('Пати Дюк', L.PARTY_DUKE), ...again('Вип', L.WHIP), ...quick('Альф', L.ALF), ...quick('Раннинг мэн', L.RUNNING_MAN),
  ['Бибой', L.BBOY],
])

const DISCO = make('disco', 'Полночное диско', {
  file: 'disco.mp3', title: 'The Architect', artist: 'Mercury and the Architects', license: '4.0',
  source: 'https://freemusicarchive.org/music/Mercury_and_the_Architects/Poets__The_Beast_EP/05_Mercury__The_Architects_The_Architect/',
}, 120, FUNKY, {
  back: '#ef4a2f', arches: ['#ffb3c1', '#ef4a2f', '#ff8f9f', '#d93b22', '#ffb3c1', '#ef4a2f', '#fff0dc'],
  floor: '#c9321c', podium: ['#8f1f17', '#ff9aa9'], flash: '#fff0dc', ink: '#fff',
  lead: { skin: '#b9693f', top: '#ef4a2f', pants: '#2b0d12', shoes: '#fff0dc', sole: '#e3226a', hair: '#2b0d12', glove: '#e3226a', shades: '#e3226a' },
  crew: { skin: '#8d4a2e', top: '#ffb3c1', pants: '#7a1a1e', shoes: '#fff0dc', sole: '#ffb3c1', hair: '#4a1217', glove: '#fff0dc', shades: '#fff0dc' },
}, [
  ...again('Ту-степ', L.TWO_STEP), ...again('Смурф', L.SMURF), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Преп', L.PREP), ...again('Скейт', L.SKATE, SMOOTH), ...again('Гитара', L.GUITAR), ...again('Воп', L.WOP),
  ...again('Шемрок', L.SHAMROCK), ...again('Вип', L.WHIP), ...again('Кик', L.KICK), ...again('Волна', L.ARM_WAVE, SMOOTH),
  ...again('Роджер Рэббит', L.ROGER_RABBIT), ...again('Индиан степ', L.INDIAN_STEP), ...again('Стив Мартин', L.STEVE_MARTIN), ...again('Хампти', L.HUMPTY),
  ['Финал', L.FINALE],
], [
  ...again('Гитара', L.GUITAR), ...again('Кик', L.KICK), ...again('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Смурф', L.SMURF), ...quick('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Вип', L.WHIP), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Баттерфляй', L.BUTTERFLY), ...quick('Кэббидж патч', L.CABBAGE_PATCH), ...quick('Скейт', L.SKATE, SMOOTH),
  ...again('Шемрок', L.SHAMROCK), ...again('Индиан степ', L.INDIAN_STEP), ...again('Крисс-кросс', L.KRISS_KROSS), ...quick('Ту-степ', L.TWO_STEP), ...quick('Флосс', L.FLOSS),
  ...again('Стив Мартин', L.STEVE_MARTIN), ...again('Хампти', L.HUMPTY), ...again('Даги', L.DOUGIE), ...quick('Преп', L.PREP), ...quick('Воп', L.WOP),
  ['Финал', L.FINALE],
])

const JULY = make('july', 'Жаркий июль', {
  file: 'july.mp3', title: 'La La Love', artist: 'Kellee Maize', license: '3.0',
  source: 'https://freemusicarchive.org/music/Kellee_Maize/Integration/La_La_Love/',
}, 100, FUNKY, {
  back: '#0a9c8c', arches: ['#ffd27a', '#0a9c8c', '#6fdcc4', '#07796d', '#ffd27a', '#0a9c8c', '#fff3d6'],
  floor: '#066056', podium: ['#b84a12', '#ffc46b'], flash: '#fff3d6', ink: '#fff',
  lead: { skin: '#a8623a', top: '#ff7a1f', pants: '#0b5f56', shoes: '#fff3d6', sole: '#ff7a1f', hair: '#1d1210', glove: '#d92b5c', shades: '#ffd23f' },
  crew: { skin: '#7b4128', top: '#ffd27a', pants: '#06463f', shoes: '#fff3d6', sole: '#ffd27a', hair: '#15100e', glove: '#fff3d6', shades: '#ff7a1f' },
}, [
  ...again('Баттерфляй', L.BUTTERFLY), ...again('Смурф', L.SMURF), ...again('Ву-чанг', L.WU_CHUNG), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE),
  ...again('Гитара', L.GUITAR), ...again('Хэппи фит', L.HAPPY_FEET), ...again('Индиан степ', L.INDIAN_STEP), ...again('Уок ит аут', L.WALK_IT_OUT),
  ...again('Даги', L.DOUGIE), ...again('Скейт', L.SKATE, SMOOTH), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Спанч Боб', L.SPONGE_BOB),
  ...again('Вип', L.WHIP), ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Монастери', L.MONESTARY), ...again('Баскетбол', L.BASKETBALL),
  ['Финал', L.FINALE],
], [
  ...again('Скейт', L.SKATE, SMOOTH), ...again('Спанч Боб', L.SPONGE_BOB), ...again('Ву-чанг', L.WU_CHUNG), ...quick('Монастери', L.MONESTARY), ...quick('Гитара', L.GUITAR),
  ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Даги', L.DOUGIE), ...again('Египетский твист', L.EGYPTIAN_TWIST), ...quick('Баттерфляй', L.BUTTERFLY), ...quick('Уок ит аут', L.WALK_IT_OUT),
  ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Вип', L.WHIP), ...again('Индиан степ', L.INDIAN_STEP), ...quick('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...quick('Смурф', L.SMURF),
  ...again('Хампти', L.HUMPTY), ...again('Баскетбол', L.BASKETBALL), ...again('Хэппи фит', L.HAPPY_FEET), ...quick('Рибок', L.REEBOK), ...quick('Шемрок', L.SHAMROCK),
  ['Финал', L.FINALE],
])

const VOLT = make('volt', 'Двести двадцать', 'электро', 128, HARD, {
  back: '#0f1b3d', arches: ['#1fc8e3', '#0f1b3d', '#1487b8', '#0f1b3d', '#1fc8e3', '#1487b8', '#eafcff'],
  floor: '#0a1230', podium: ['#0c6f8f', '#8ff0ff'], flash: '#f4ff7a', ink: '#f4ff7a',
  lead: { skin: '#c98a62', top: '#dcff2e', pants: '#1b2a63', shoes: '#dcff2e', sole: '#ff3d8b', hair: '#ff3d8b', glove: '#ff3d8b', shades: '#0f1b3d' },
  crew: { skin: '#8d5638', top: '#1fc8e3', pants: '#24336b', shoes: '#eafcff', sole: '#1fc8e3', hair: '#0a1230', glove: '#dcff2e', shades: '#dcff2e' },
}, [
  ...again('Робокоп', L.ROBOCOP, STIFF), ...again('Уок ит аут', L.WALK_IT_OUT), ...again('Рибок', L.REEBOK), ...again('Флосс', L.FLOSS),
  ...again('Альф', L.ALF), ...again('Баскетбол', L.BASKETBALL), ...again('Раннинг мэн', L.RUNNING_MAN), ...again('Вип', L.WHIP),
  ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Ву-чанг', L.WU_CHUNG), ...again('Пати машин', L.PARTY_MACHINE), ...again('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Кик', L.KICK), ...again('Бобби Браун', L.BOBBY_BROWN), ...again('ATL-стомп', L.ATL_STOMP), ...again('Крисс-кросс', L.KRISS_KROSS),
  ['Финал', L.FINALE],
], [
  ...again('Ву-чанг', L.WU_CHUNG), ...again('ATL-стомп', L.ATL_STOMP), ...again('Баскетбол', L.BASKETBALL), ...quick('Вип', L.WHIP), ...quick('Флосс', L.FLOSS),
  ...again('Бобби Браун', L.BOBBY_BROWN), ...again('Роджер Рэббит', L.ROGER_RABBIT), ...again('Стив Мартин', L.STEVE_MARTIN), ...quick('Робокоп', L.ROBOCOP, STIFF), ...quick('Кик', L.KICK),
  ...again('Крисс-кросс', L.KRISS_KROSS), ...again('Альф', L.ALF), ...again('Индиан степ', L.INDIAN_STEP), ...quick('Уок ит аут', L.WALK_IT_OUT), ...quick('Пати машин', L.PARTY_MACHINE),
  ...again('Спанч Боб', L.SPONGE_BOB), ...again('Рибок', L.REEBOK), ...again('Даги', L.DOUGIE), ...quick('Волна', L.ARM_WAVE, SMOOTH), ...quick('Раннинг мэн', L.RUNNING_MAN),
  ['Финал', L.FINALE],
])

const FUNK = make('funk', 'Пятничный фанк', {
  file: 'funk.mp3', title: 'High School Snaps', artist: 'Broke For Free', license: '3.0',
  source: 'https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_06_High_School_Snaps/',
}, 115, FUNKY, {
  back: '#6a3aa8', arches: ['#ff9d3c', '#6a3aa8', '#b68cf0', '#52298a', '#ff9d3c', '#6a3aa8', '#fff0dc'],
  floor: '#43206f', podium: ['#a84a10', '#ffb765'], flash: '#fff0dc', ink: '#fff0dc',
  lead: { skin: '#8a4b2d', top: '#ff8a1f', pants: '#4a2485', shoes: '#fff0dc', sole: '#ff8a1f', hair: '#241032', glove: '#c2185b', shades: '#fff0dc' },
  crew: { skin: '#b9774f', top: '#cdb0ff', pants: '#2f154f', shoes: '#ffb765', sole: '#fff0dc', hair: '#2f154f', glove: '#ffb765', shades: '#ffb765' },
}, [
  ...again('Шемрок', L.SHAMROCK), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Пати Дюк', L.PARTY_DUKE), ...again('Гитара', L.GUITAR),
  ...again('Бобби Браун', L.BOBBY_BROWN), ...again('Воп', L.WOP), ...again('Хэппи фит', L.HAPPY_FEET), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE),
  ...again('Пати машин', L.PARTY_MACHINE), ...again('Даги', L.DOUGIE), ...again('Крисс-кросс', L.KRISS_KROSS), ...again('Баттерфляй', L.BUTTERFLY),
  ...again('Спанч Боб', L.SPONGE_BOB), ...again('Хампти', L.HUMPTY), ...again('Рибок', L.REEBOK), ...again('ATL-стомп', L.ATL_STOMP),
  ['Бибой', L.BBOY],
], [
  ...again('Спанч Боб', L.SPONGE_BOB), ...again('Баскетбол', L.BASKETBALL), ...again('Рибок', L.REEBOK), ...quick('Шемрок', L.SHAMROCK), ...quick('Гитара', L.GUITAR),
  ...again('ATL-стомп', L.ATL_STOMP), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...again('Преп', L.PREP), ...quick('Пати машин', L.PARTY_MACHINE), ...quick('Барт Симпсон', L.BART_SIMPSON),
  ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Воп', L.WOP), ...again('Крисс-кросс', L.KRISS_KROSS), ...quick('Хэппи фит', L.HAPPY_FEET), ...quick('Бобби Браун', L.BOBBY_BROWN),
  ...again('Баттерфляй', L.BUTTERFLY), ...again('Даги', L.DOUGIE), ...again('Хампти', L.HUMPTY), ...quick('Смурф', L.SMURF), ...quick('Пати Дюк', L.PARTY_DUKE),
  ['Бибой', L.BBOY],
])

export const SONGS: readonly Song[] = [HOOD, DISCO, JULY, VOLT, FUNK]
export const seconds = (d: Dance) => d.beats * d.beat
