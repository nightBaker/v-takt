// Песни: темп, оформление сцены и программа танца на каждом уровне.
import { again, build, halfTime, quick, type Dance, type Groove, type Level, type Program } from './choreo'
import * as J from './jackson'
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

/** Записанный трек. Лицензия CC BY разрешает брать его, если назвать автора: подпись видна при выборе танца. CC0 не требует и этого. */
export interface Recording {
  /** Отрезок в public/music, его готовит tools/cut.mjs. */
  file: string
  title: string
  artist: string
  source: string
  license: '3.0' | '4.0' | '3.0/fr' | 'CC0'
}
/** Категории музыки в том порядке, в каком их видит игрок. */
export const GENRES = { hiphop: 'Хип-хоп', jackson: 'Стиль Джексона', disco: 'Фанк и диско', electro: 'Хаус и электро', pop: 'Поп', latin: 'Латино' }
export type Genre = keyof typeof GENRES

export interface Song {
  id: string
  name: string
  genre: Genre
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

const make = (genre: Genre, id: string, name: string, music: Recording | string, bpm: number, groove: Groove, theme: Theme, medium: Program, hard: Program): Song => ({
  id, name, genre, bpm, theme,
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
const HOOD = make('hiphop', 'hood', 'Наш двор', {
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
  ...quick('Пати машин', L.PARTY_MACHINE), ...again('Крисс-кросс', L.KRISS_KROSS), ...again('Ву-чанг', L.WU_CHUNG), ...quick('Барт Симпсон', L.BART_SIMPSON), ...quick('Кик', L.KICK),
  ...again('Спанч Боб', L.SPONGE_BOB), ...again('Бобби Браун', L.BOBBY_BROWN), ...again('ATL-стомп', L.ATL_STOMP), ...quick('Рибок', L.REEBOK), ...quick('Монастери', L.MONESTARY),
  ...again('Даги', L.DOUGIE), ...again('Шемрок', L.SHAMROCK), ...again('Хэппи фит', L.HAPPY_FEET), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Стив Мартин', L.STEVE_MARTIN),
  ...again('Баскетбол', L.BASKETBALL), ...again('Пати Дюк', L.PARTY_DUKE), ...again('Вип', L.WHIP), ...again('Альф', L.ALF), ...quick('Раннинг мэн', L.RUNNING_MAN),
  ['Бибой', L.BBOY],
])

const DISCO = make('disco', 'disco', 'Полночное диско', {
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
  ...quick('Крисс-кросс', L.KRISS_KROSS), ...quick('Даги', L.DOUGIE), ...again('Кик', L.KICK), ...again('Смурф', L.SMURF), ...quick('Флосс', L.FLOSS),
  ...quick('Баттерфляй', L.BUTTERFLY), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Хампти', L.HUMPTY), ...again('Ту-степ', L.TWO_STEP), ...quick('Скейт', L.SKATE, SMOOTH),
  ...again('Роджер Рэббит', L.ROGER_RABBIT), ...again('Воп', L.WOP), ...again('Гитара', L.GUITAR), ...quick('Кэббидж патч', L.CABBAGE_ROUND), ...again('Преп', L.PREP),
  ...again('Индиан степ', L.INDIAN_STEP), ...again('Шемрок', L.SHAMROCK), ...again('Вип', L.WHIP), ...quick('Египетский твист', L.EGYPTIAN_TWIST), ...quick('Стив Мартин', L.STEVE_MARTIN),
  ['Финал', L.FINALE],
])

const JULY = make('hiphop', 'july', 'Жаркий июль', {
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
  ...quick('Скейт', L.SKATE, SMOOTH), ...again('Спанч Боб', L.SPONGE_BOB), ...again('Ву-чанг', L.WU_CHUNG), ...again('Монастери', L.MONESTARY), ...quick('Гитара', L.GUITAR),
  ...again('Волна', L.ARM_WAVE, SMOOTH), ...quick('Даги', L.DOUGIE), ...quick('Смурф', L.SMURF), ...quick('Баттерфляй', L.BUTTERFLY), ...quick('Уок ит аут', L.WALK_IT_OUT),
  ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Вип', L.WHIP), ...again('Индиан степ', L.INDIAN_STEP), ...quick('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...again('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Баскетбол', L.BASKETBALL), ...again('Хампти', L.HUMPTY), ...again('Хэппи фит', L.HAPPY_FEET), ...again('Рибок', L.REEBOK), ...quick('Шемрок', L.SHAMROCK),
  ['Финал', L.FINALE],
])

const VOLT = make('electro', 'volt', 'Двести двадцать', {
  file: 'volt.mp3', title: 'Hella', artist: 'Broke For Free', license: '3.0',
  source: 'https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_05_Hella/',
}, 126, HARD, {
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
  ...quick('Рибок', L.REEBOK), ...again('Бобби Браун', L.BOBBY_BROWN), ...again('Вип', L.WHIP), ...quick('Уок ит аут', L.WALK_IT_OUT), ...again('Индиан степ', L.INDIAN_STEP),
  ...again('Крисс-кросс', L.KRISS_KROSS), ...quick('Стив Мартин', L.STEVE_MARTIN), ...quick('Флосс', L.FLOSS), ...again('Робокоп', L.ROBOCOP, STIFF), ...again('Раннинг мэн', L.RUNNING_MAN),
  ...again('Альф', L.ALF), ...again('Ву-чанг', L.WU_CHUNG), ...again('Спанч Боб', L.SPONGE_BOB), ...quick('Волна', L.ARM_WAVE, SMOOTH), ...quick('Роджер Рэббит', L.ROGER_RABBIT),
  ...quick('ATL-стомп', L.ATL_STOMP), ...quick('Даги', L.DOUGIE), ...again('Баскетбол', L.BASKETBALL), ...again('Кик', L.KICK), ...again('Пати машин', L.PARTY_MACHINE),
  ['Финал', L.FINALE],
])

const FUNK = make('disco', 'funk', 'Пятничный фанк', {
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
  ...quick('Шемрок', L.SHAMROCK), ...again('Баттерфляй', L.BUTTERFLY), ...quick('Бобби Браун', L.BOBBY_BROWN), ...again('Рибок', L.REEBOK), ...quick('Даги', L.DOUGIE),
  ...quick('Преп', L.PREP), ...quick('Воп', L.WOP), ...again('Крисс-кросс', L.KRISS_KROSS), ...quick('Гитара', L.GUITAR), ...again('Смурф', L.SMURF),
  ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('ATL-стомп', L.ATL_STOMP), ...quick('Пати машин', L.PARTY_MACHINE), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...quick('Хэппи фит', L.HAPPY_FEET),
  ...again('Пати Дюк', L.PARTY_DUKE), ...again('Спанч Боб', L.SPONGE_BOB), ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Баскетбол', L.BASKETBALL), ...again('Хампти', L.HUMPTY),
  ['Бибой', L.BBOY],
])

const SCHOOL = make('hiphop', 'school', 'Старая школа', {
  file: 'school.mp3', title: "Old Schoolin'", artist: 'Dolla Bill', license: '4.0',
  source: 'https://freemusicarchive.org/music/Dolla_Bill/Old_Schoolin/Old_Schoolin_-_Radio_Edit/',
}, 95, DEEP, {
  back: '#7c1f2e', arches: ['#f2c14e', '#7c1f2e', '#d98b6a', '#5f1522', '#f2c14e', '#7c1f2e', '#fbeed3'],
  floor: '#4a101b', podium: ['#8a5a0c', '#f6d27a'], flash: '#fbeed3', ink: '#fbeed3',
  lead: { skin: '#8a4f30', top: '#f2c14e', pants: '#1f2a44', shoes: '#fbeed3', sole: '#7c1f2e', hair: '#1a100e', glove: '#fbeed3', shades: '#1a100e' },
  crew: { skin: '#bd8058', top: '#e8dcc4', pants: '#3a0d16', shoes: '#f2c14e', sole: '#fbeed3', hair: '#1a100e', glove: '#f2c14e', shades: '#f2c14e' },
}, [
  ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Преп', L.PREP), ...again('Бруклин рок', L.BROOKLYN_ROCK),
  ...again('Смурф', L.SMURF), ...again('Чарльстон', L.CHARLESTON), ...again('Воп', L.WOP), ...again('Раннинг мэн', L.RUNNING_MAN),
  ...again('Хампти', L.HUMPTY), ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Рибок', L.REEBOK), ...again('Роджер Рэббит', L.ROGER_RABBIT),
  ...again('Ту-степ', L.TWO_STEP), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Стив Мартин', L.STEVE_MARTIN), ...again('Пати машин', L.PARTY_MACHINE),
  ['Бибой', L.BBOY],
], [
  ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Раннинг мэн', L.RUNNING_MAN), ...again('Альф', L.ALF),
  ...again('Преп', L.PREP), ...again('Крисс-кросс', L.KRISS_KROSS), ...again('Стив Мартин', L.STEVE_MARTIN), ...quick('Кик', L.KICK), ...quick('Рибок', L.REEBOK),
  ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Воп', L.WOP), ...quick('Ту-степ', L.TWO_STEP), ...again('Дядя Сэм', L.UNCLE_SAM),
  ...again('Хампти', L.HUMPTY), ...again('Пати машин', L.PARTY_MACHINE), ...quick('Смурф', L.SMURF), ...quick('Чарльстон', L.CHARLESTON), ...quick('Пати Дюк', L.PARTY_DUKE),
  ['Бибой', L.BBOY],
])

const BALL = make('disco', 'ball', 'Зеркальный шар', {
  file: 'ball.mp3', title: 'Presenterator', artist: 'Kevin MacLeod', license: '3.0',
  source: 'https://freemusicarchive.org/music/Kevin_MacLeod/Funk_Sampler/Presenterator/',
}, 130, FUNKY, {
  back: '#c2257a', arches: ['#ffd6ec', '#c2257a', '#f47fbd', '#9c1a60', '#ffd6ec', '#c2257a', '#fff6fb'],
  floor: '#7d134c', podium: ['#5a1f8a', '#f2a6ff'], flash: '#fff6fb', ink: '#fff',
  lead: { skin: '#9c5c38', top: '#f4e3ff', pants: '#3b1260', shoes: '#fff6fb', sole: '#ffcf3f', hair: '#1d0b1f', glove: '#ffcf3f', shades: '#ffcf3f' },
  crew: { skin: '#c98d66', top: '#ffcf3f', pants: '#5b0f3a', shoes: '#fff6fb', sole: '#f4e3ff', hair: '#2a0f1d', glove: '#f4e3ff', shades: '#3b1260' },
}, [
  ...again('Ту-степ', L.TWO_STEP), ...again('Чарльстон', L.CHARLESTON), ...again('Ви-степ', L.V_STEP), ...again('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Вип', L.WHIP), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Кид-н-плей', L.KID_N_PLAY),
  ...again('Смурф', L.SMURF), ...again('Пеппер сид', L.PEPPER_SEED), ...again('Шемрок', L.SHAMROCK), ...again('Чикен нудл суп', L.CHICKEN_NOODLE),
  ...again('Скейт', L.SKATE, SMOOTH), ...again('Уоббл', L.WOBBLE), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...again('Волна', L.ARM_WAVE, SMOOTH),
  ['Финал', L.FINALE],
], [
  ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Индиан степ', L.INDIAN_STEP), ...again('Уоббл', L.WOBBLE), ...quick('Вип', L.WHIP), ...again('Кид-н-плей', L.KID_N_PLAY),
  ...again('Ту-степ', L.TWO_STEP), ...quick('Чарльстон', L.CHARLESTON), ...quick('Шемрок', L.SHAMROCK), ...quick('Сьюзи Кью', L.SUSIE_Q), ...quick('Уок ит аут', L.WALK_IT_OUT),
  ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Даги', L.DOUGIE), ...again('Скейт', L.SKATE, SMOOTH), ...quick('Египетский твист', L.EGYPTIAN_TWIST),
  ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...quick('Кэббидж патч', L.CABBAGE_ROUND), ...again('Ви-степ', L.V_STEP), ...again('Смурф', L.SMURF), ...quick('Пеппер сид', L.PEPPER_SEED),
  ['Финал', L.FINALE],
])

const OWL = make('electro', 'owl', 'Ночная смена', {
  file: 'owl.mp3', title: 'Night Owl', artist: 'Broke For Free', license: '3.0',
  source: 'https://freemusicarchive.org/music/Broke_For_Free/Directionless_EP/Broke_For_Free_-_Directionless_EP_-_01_Night_Owl/',
}, 129, SMOOTH, {
  back: '#2b1650', arches: ['#8dffb0', '#2b1650', '#6a3fd0', '#1d0e38', '#8dffb0', '#2b1650', '#efe6ff'],
  floor: '#170a2e', podium: ['#2c7a4a', '#a9ffc4'], flash: '#8dffb0', ink: '#8dffb0',
  lead: { skin: '#b87a52', top: '#8dffb0', pants: '#1c1238', shoes: '#efe6ff', sole: '#8dffb0', hair: '#efe6ff', glove: '#6a3fd0', shades: '#1c1238' },
  crew: { skin: '#80492f', top: '#7d54e0', pants: '#120a26', shoes: '#8dffb0', sole: '#efe6ff', hair: '#120a26', glove: '#8dffb0', shades: '#8dffb0' },
}, [
  ...again('Робокоп', L.ROBOCOP, STIFF), ...again('Скейт', L.SKATE, SMOOTH), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Уок ит аут', L.WALK_IT_OUT),
  ...again('Уоббл', L.WOBBLE), ...again('Флосс', L.FLOSS), ...again('Ви-степ', L.V_STEP), ...again('Смурф', L.SMURF),
  ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Египетский твист', L.EGYPTIAN_TWIST), ...again('Даги', L.DOUGIE), ...again('Барт Симпсон', L.BART_SIMPSON),
  ...again('Вип', L.WHIP), ...again('Баттерфляй', L.BUTTERFLY), ...again('Ву-чанг', L.WU_CHUNG), ...again('Чикен нудл суп', L.CHICKEN_NOODLE),
  ['Финал', L.FINALE],
], [
  ...again('Ви-степ', L.V_STEP), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Египетский твист', L.EGYPTIAN_TWIST), ...again('Даги', L.DOUGIE), ...again('Барт Симпсон', L.BART_SIMPSON),
  ...again('Баскетбол', L.BASKETBALL), ...again('Смурф', L.SMURF), ...quick('Флосс', L.FLOSS), ...quick('Дядя Сэм', L.UNCLE_SAM), ...quick('Баттерфляй', L.BUTTERFLY),
  ...quick('Волна', L.ARM_WAVE, SMOOTH), ...again('Тандер клэп', L.THUNDER_CLAP), ...quick('Сьюзи Кью', L.SUSIE_Q), ...quick('Скейт', L.SKATE, SMOOTH), ...quick('Вип', L.WHIP),
  ...again('Уоббл', L.WOBBLE), ...quick('Спанч Боб', L.SPONGE_BOB), ...again('Робокоп', L.ROBOCOP, STIFF), ...again('Уок ит аут', L.WALK_IT_OUT), ...again('Ву-чанг', L.WU_CHUNG),
  ['Финал', L.FINALE],
])

const FLOOR = make('electro', 'floor', 'Танцпол', {
  file: 'floor.mp3', title: 'Disco High', artist: 'UltraCat', license: '3.0',
  source: 'https://freemusicarchive.org/music/UltraCat/Disco_High/ultracat_-_01_-_disco_high/',
}, 129, FUNKY, {
  back: '#1b1d22', arches: ['#e8ff3c', '#1b1d22', '#8b919c', '#101216', '#e8ff3c', '#1b1d22', '#f4f4ee'],
  floor: '#0c0d10', podium: ['#5f6b0c', '#d9f02e'], flash: '#e8ff3c', ink: '#e8ff3c',
  lead: { skin: '#c48a66', top: '#e8ff3c', pants: '#3a3f4a', shoes: '#f4f4ee', sole: '#1b1d22', hair: '#f4f4ee', glove: '#f4f4ee', shades: '#101216' },
  crew: { skin: '#8f5638', top: '#8b919c', pants: '#14161a', shoes: '#e8ff3c', sole: '#f4f4ee', hair: '#0d0e10', glove: '#e8ff3c', shades: '#e8ff3c' },
}, [
  ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Шемрок', L.SHAMROCK), ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Раннинг мэн', L.RUNNING_MAN),
  ...again('Ви-степ', L.V_STEP), ...again('Кик', L.KICK), ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Ту-степ', L.TWO_STEP),
  ...again('Хедбэнг', L.HEAD_BANG), ...again('Пати машин', L.PARTY_MACHINE), ...again('Уоббл', L.WOBBLE), ...again('Крисс-кросс', L.KRISS_KROSS),
  ...again('Присядка', L.KAZOTSKY), ...again('Пеппер сид', L.PEPPER_SEED), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Пати Дюк', L.PARTY_DUKE),
  ['Финал', L.FINALE],
], [
  ...again('Ву-чанг', L.WU_CHUNG), ...again('Кид-н-плей', L.KID_N_PLAY), ...quick('Крисс-кросс', L.KRISS_KROSS), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...quick('Пеппер сид', L.PEPPER_SEED),
  ...again('Ви-степ', L.V_STEP), ...again('Ту-степ', L.TWO_STEP), ...quick('Шемрок', L.SHAMROCK), ...again('Кик', L.KICK), ...quick('Пати машин', L.PARTY_MACHINE),
  ...quick('Дядя Сэм', L.UNCLE_SAM), ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Бобби Браун', L.BOBBY_BROWN), ...again('Тандер клэп', L.THUNDER_CLAP), ...quick('Раннинг мэн', L.RUNNING_MAN),
  ...quick('ATL-стомп', L.ATL_STOMP), ...again('Уоббл', L.WOBBLE), ...again('Хедбэнг', L.HEAD_BANG), ...quick('Пати Дюк', L.PARTY_DUKE), ...again('Присядка', L.KAZOTSKY),
  ['Финал', L.FINALE],
])

const RADIO = make('pop', 'radio', 'Радиохит', {
  file: 'radio.mp3', title: 'Love Love Love', artist: 'HoliznaCC0', license: 'CC0',
  source: 'https://freemusicarchive.org/music/holiznacc0/power-pop/love-love-love/',
}, 115, FUNKY, {
  back: '#1769b5', arches: ['#ffe27a', '#1769b5', '#7fc4f2', '#0f4f8c', '#ffe27a', '#1769b5', '#fdf7e6'],
  floor: '#0c4377', podium: ['#b5541a', '#ffd08a'], flash: '#fdf7e6', ink: '#fff',
  lead: { skin: '#b06d45', top: '#ffe27a', pants: '#d8432b', shoes: '#fdf7e6', sole: '#1769b5', hair: '#e9b44c', glove: '#fdf7e6', shades: '#0c2f55' },
  crew: { skin: '#7c452b', top: '#d8432b', pants: '#0c2f55', shoes: '#fdf7e6', sole: '#ffe27a', hair: '#1b110d', glove: '#ffe27a', shades: '#ffe27a' },
}, [
  ...again('Ви-степ', L.V_STEP), ...again('Чарльстон', L.CHARLESTON), ...again('Вип', L.WHIP), ...again('Сьюзи Кью', L.SUSIE_Q),
  ...again('Флосс', L.FLOSS), ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Хэппи фит', L.HAPPY_FEET), ...again('Даги', L.DOUGIE),
  ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Уок ит аут', L.WALK_IT_OUT), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Шемрок', L.SHAMROCK),
  ...again('Уоббл', L.WOBBLE), ...again('Барт Симпсон', L.BART_SIMPSON), ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Пати Дюк', L.PARTY_DUKE),
  ['Финал', L.FINALE],
], [
  ...again('Египетский твист', L.EGYPTIAN_TWIST), ...again('Ви-степ', L.V_STEP), ...again('Тандер клэп', L.THUNDER_CLAP), ...quick('Флосс', L.FLOSS), ...quick('Хэппи фит', L.HAPPY_FEET),
  ...quick('Смурф', L.SMURF), ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Пати Дюк', L.PARTY_DUKE), ...again('Кид-н-плей', L.KID_N_PLAY),
  ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Индиан степ', L.INDIAN_STEP), ...quick('Чарльстон', L.CHARLESTON), ...quick('Вип', L.WHIP),
  ...quick('Робокоп', L.ROBOCOP, STIFF), ...again('Уоббл', L.WOBBLE), ...quick('Даги', L.DOUGIE), ...again('Барт Симпсон', L.BART_SIMPSON), ...quick('Уок ит аут', L.WALK_IT_OUT),
  ['Финал', L.FINALE],
])

const NEON = make('pop', 'neon', 'Неон', {
  file: 'neon.mp3', title: 'Rock This House', artist: 'Anthem of Rain', license: '4.0',
  source: 'https://freemusicarchive.org/music/anthem-of-rain/freedom/rock-this-house-instrumental/',
}, 125, FUNKY, {
  back: '#5b2be0', arches: ['#ff6ad5', '#5b2be0', '#a78bff', '#4319b8', '#ff6ad5', '#5b2be0', '#f6f0ff'],
  floor: '#35108f', podium: ['#a3157d', '#ff9be6'], flash: '#f6f0ff', ink: '#fff',
  lead: { skin: '#a9673f', top: '#ff6ad5', pants: '#1d1145', shoes: '#f6f0ff', sole: '#ff6ad5', hair: '#1a0f2e', glove: '#54f0e0', shades: '#54f0e0' },
  crew: { skin: '#7a4329', top: '#54f0e0', pants: '#2a1470', shoes: '#f6f0ff', sole: '#ff6ad5', hair: '#1a0f2e', glove: '#ff6ad5', shades: '#1d1145' },
}, [
  ...again('Хедбэнг', L.HEAD_BANG), ...again('Скейт', L.SKATE, SMOOTH), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Пати машин', L.PARTY_MACHINE),
  ...again('Смурф', L.SMURF), ...again('Ви-степ', L.V_STEP), ...again('Гитара', L.GUITAR), ...again('Роджер Рэббит', L.ROGER_RABBIT),
  ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Баттерфляй', L.BUTTERFLY), ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Кэббидж патч', L.CABBAGE_PATCH),
  ...again('Чарльстон', L.CHARLESTON), ...again('Присядка', L.KAZOTSKY), ...again('Индиан степ', L.INDIAN_STEP), ...again('Спанч Боб', L.SPONGE_BOB),
  ['Финал', L.FINALE],
], [
  ...again('Альф', L.ALF), ...again('Баттерфляй', L.BUTTERFLY), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Стив Мартин', L.STEVE_MARTIN), ...again('Чикен нудл суп', L.CHICKEN_NOODLE),
  ...quick('Гитара', L.GUITAR), ...quick('Кэббидж патч', L.CABBAGE_ROUND), ...quick('Чарльстон', L.CHARLESTON), ...again('Тандер клэп', L.THUNDER_CLAP), ...quick('Скейт', L.SKATE, SMOOTH),
  ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Уоббл', L.WOBBLE), ...again('Индиан степ', L.INDIAN_STEP), ...again('Присядка', L.KAZOTSKY),
  ...again('Хедбэнг', L.HEAD_BANG), ...again('Ви-степ', L.V_STEP), ...again('Смурф', L.SMURF), ...quick('Пати машин', L.PARTY_MACHINE), ...quick('Спанч Боб', L.SPONGE_BOB),
  ['Финал', L.FINALE],
])

const SPICE = make('latin', 'spice', 'Пряный вечер', {
  file: 'spice.mp3', title: 'Verano Sensual', artist: 'Kevin MacLeod', license: '4.0',
  source: 'https://incompetech.com/music/royalty-free/',
}, 103, SMOOTH, {
  back: '#b3401a', arches: ['#ffc857', '#b3401a', '#f08a4b', '#8a2e10', '#ffc857', '#b3401a', '#fff1d6'],
  floor: '#6f240c', podium: ['#0f6b5c', '#7fe0c3'], flash: '#fff1d6', ink: '#fff',
  lead: { skin: '#9a5a34', top: '#0f8f7a', pants: '#fff1d6', shoes: '#6f240c', sole: '#ffc857', hair: '#1c0f0a', glove: '#ffc857', shades: '#ffc857' },
  crew: { skin: '#c98c62', top: '#ffc857', pants: '#0b4f45', shoes: '#fff1d6', sole: '#b3401a', hair: '#2a140c', glove: '#0f8f7a', shades: '#0b4f45' },
}, [
  ...again('Пеппер сид', L.PEPPER_SEED), ...again('Ту-степ', L.TWO_STEP), ...again('Баттерфляй', L.BUTTERFLY), ...again('Ви-степ', L.V_STEP),
  ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Смурф', L.SMURF), ...again('Индиан степ', L.INDIAN_STEP), ...again('Уок ит аут', L.WALK_IT_OUT),
  ...again('Уоббл', L.WOBBLE), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Даги', L.DOUGIE), ...again('Чарльстон', L.CHARLESTON),
  ...again('Шемрок', L.SHAMROCK), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Скейт', L.SKATE, SMOOTH), ...again('Вип', L.WHIP),
  ['Финал', L.FINALE],
], [
  ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Вип', L.WHIP), ...again('Шемрок', L.SHAMROCK), ...quick('Кэббидж патч', L.CABBAGE_ROUND), ...quick('Чарльстон', L.CHARLESTON),
  ...again('Ви-степ', L.V_STEP), ...again('Уоббл', L.WOBBLE), ...again('Смурф', L.SMURF), ...quick('Сьюзи Кью', L.SUSIE_Q), ...quick('Ту-степ', L.TWO_STEP),
  ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Даги', L.DOUGIE), ...again('Египетский твист', L.EGYPTIAN_TWIST), ...quick('Скейт', L.SKATE, SMOOTH), ...quick('Уок ит аут', L.WALK_IT_OUT),
  ...again('Индиан степ', L.INDIAN_STEP), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Хампти', L.HUMPTY), ...quick('Баттерфляй', L.BUTTERFLY), ...quick('Пеппер сид', L.PEPPER_SEED),
  ['Финал', L.FINALE],
])

const CARNIVAL = make('latin', 'carnival', 'Карнавал', {
  file: 'carnival.mp3', title: 'Notanico Merengue', artist: 'Kevin MacLeod', license: '4.0',
  source: 'https://incompetech.com/music/royalty-free/',
}, 120, FUNKY, {
  back: '#0b7d4b', arches: ['#ff5fa2', '#0b7d4b', '#ffd84d', '#075c37', '#ff5fa2', '#0b7d4b', '#fffbe3'],
  floor: '#05452a', podium: ['#b01f63', '#ffa8cc'], flash: '#fffbe3', ink: '#fff',
  lead: { skin: '#7e4529', top: '#ff5fa2', pants: '#ffd84d', shoes: '#fffbe3', sole: '#ff5fa2', hair: '#140b08', glove: '#ffd84d', shades: '#ffd84d' },
  crew: { skin: '#b57a50', top: '#ffd84d', pants: '#b01f63', shoes: '#fffbe3', sole: '#0b7d4b', hair: '#1d100a', glove: '#ff5fa2', shades: '#ff5fa2' },
}, [
  ...again('Ви-степ', L.V_STEP), ...again('Пеппер сид', L.PEPPER_SEED), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Чарльстон', L.CHARLESTON),
  ...again('Уоббл', L.WOBBLE), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...again('Баттерфляй', L.BUTTERFLY), ...again('Тандер клэп', L.THUNDER_CLAP),
  ...again('Индиан степ', L.INDIAN_STEP), ...again('Хэппи фит', L.HAPPY_FEET), ...again('Кэббидж патч', L.CABBAGE_PATCH), ...again('Кид-н-плей', L.KID_N_PLAY),
  ...again('Ту-степ', L.TWO_STEP), ...again('Дядя Сэм', L.UNCLE_SAM), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Спанч Боб', L.SPONGE_BOB),
  ['Финал', L.FINALE],
], [
  ...again('Пеппер сид', L.PEPPER_SEED), ...again('Ву-чанг', L.WU_CHUNG), ...quick('Спанч Боб', L.SPONGE_BOB), ...again('Уоббл', L.WOBBLE), ...quick('Сьюзи Кью', L.SUSIE_Q),
  ...again('Индиан степ', L.INDIAN_STEP), ...again('Шемрок', L.SHAMROCK), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...again('Смурф', L.SMURF), ...again('Тандер клэп', L.THUNDER_CLAP),
  ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...quick('Баттерфляй', L.BUTTERFLY), ...quick('Дядя Сэм', L.UNCLE_SAM), ...again('Ви-степ', L.V_STEP), ...quick('Хэппи фит', L.HAPPY_FEET),
  ...again('Кид-н-плей', L.KID_N_PLAY), ...quick('Кэббидж патч', L.CABBAGE_ROUND), ...quick('Даги', L.DOUGIE), ...again('Ту-степ', L.TWO_STEP), ...quick('Чарльстон', L.CHARLESTON),
  ['Финал', L.FINALE],
])

const FIESTA = make('latin', 'fiesta', 'Фиеста', {
  file: 'fiesta.mp3', title: 'Do the Pump', artist: 'MrJuan', license: '3.0/fr',
  source: 'https://freemusicarchive.org/music/MrJuan/12_O_Clock/04_-_MrJuan_-_Do_the_Pump_1854/',
}, 124, FUNKY, {
  back: '#a85f00', arches: ['#d81e5b', '#a85f00', '#ffe08a', '#854a00', '#d81e5b', '#a85f00', '#fffaeb'],
  floor: '#5e3400', podium: ['#9c1240', '#ff8fb1'], flash: '#fffaeb', ink: '#fff',
  lead: { skin: '#8a4d2e', top: '#d81e5b', pants: '#10355c', shoes: '#fffaeb', sole: '#d81e5b', hair: '#1a0e0a', glove: '#fffaeb', shades: '#10355c' },
  crew: { skin: '#bf845a', top: '#10355c', pants: '#6e0f30', shoes: '#fffaeb', sole: '#ffe08a', hair: '#1a0e0a', glove: '#ffe08a', shades: '#ffe08a' },
}, [
  ...again('Уоббл', L.WOBBLE), ...again('Сьюзи Кью', L.SUSIE_Q), ...again('Вип', L.WHIP), ...again('Хампти', L.HUMPTY),
  ...again('Пеппер сид', L.PEPPER_SEED), ...again('Кик', L.KICK), ...again('Ви-степ', L.V_STEP), ...again('Уок ит аут', L.WALK_IT_OUT),
  ...again('Присядка', L.KAZOTSKY), ...again('Смурф', L.SMURF), ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Шемрок', L.SHAMROCK),
  ...again('Чарльстон', L.CHARLESTON), ...again('Ву-чанг', L.WU_CHUNG), ...again('Ту-степ', L.TWO_STEP), ...again('Чикен нудл суп', L.CHICKEN_NOODLE),
  ['Финал', L.FINALE],
], [
  ...again('Тандер клэп', L.THUNDER_CLAP), ...again('Ви-степ', L.V_STEP), ...again('Бруклин рок', L.BROOKLYN_ROCK), ...again('Ту-степ', L.TWO_STEP), ...quick('Шемрок', L.SHAMROCK),
  ...again('Индиан степ', L.INDIAN_STEP), ...quick('Египетский твист', L.EGYPTIAN_TWIST), ...again('Чикен нудл суп', L.CHICKEN_NOODLE), ...quick('Пеппер сид', L.PEPPER_SEED), ...quick('Сьюзи Кью', L.SUSIE_Q),
  ...again('Кик', L.KICK), ...again('Ву-чанг', L.WU_CHUNG), ...quick('Хампти', L.HUMPTY), ...again('Кид-н-плей', L.KID_N_PLAY), ...again('Смурф', L.SMURF),
  ...quick('Дядя Сэм', L.UNCLE_SAM), ...quick('Уок ит аут', L.WALK_IT_OUT), ...again('Присядка', L.KAZOTSKY), ...again('Уоббл', L.WOBBLE), ...quick('Вип', L.WHIP),
  ['Финал', L.FINALE],
])

// Три танца из движений Майкла Джексона. Песни не его: его записи в игру брать нельзя.
const GLOVE = make('jackson', 'glove', 'Белая перчатка', {
  file: 'glove.mp3', title: 'Living In Reverse', artist: 'Broke For Free', license: '3.0',
  source: 'https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_08_Living_In_Reverse/',
}, 120, FUNKY, {
  back: '#1f2b6e', arches: ['#f3f6ff', '#1f2b6e', '#5b7bea', '#161f54', '#f3f6ff', '#1f2b6e', '#ffe9a8'],
  floor: '#111844', podium: ['#8a6a12', '#ffe9a8'], flash: '#f3f6ff', ink: '#ffe9a8',
  lead: { skin: '#8f5434', top: '#14161f', pants: '#14161f', shoes: '#14161f', sole: '#f3f6ff', hair: '#0d0d12', glove: '#ffffff', shades: '#0d0d12' },
  crew: { skin: '#b97a52', top: '#5b7bea', pants: '#0f1536', shoes: '#f3f6ff', sole: '#ffe9a8', hair: '#0d0d12', glove: '#ffe9a8', shades: '#ffe9a8' },
}, [
  ...again('Билли Джин', J.BILLIE_JEAN), ...again('Кик Джексона', J.MJ_KICK), ...again('Сайд-глайд', J.SIDE_GLIDE), ...again('Лунная походка', J.MOONWALK, SMOOTH),
  ...again('На носках', J.TOE_STAND), ...again('Хил-тап', J.HEEL_TAP), ...again('Ту-степ', L.TWO_STEP), ...again('Салют', J.SALUTE),
  ...again('Робот', J.ROBOT, STIFF), ...again('Кик в сторону', J.SIDE_KICK), ...again('Чарльстон', L.CHARLESTON), ...again('Фараон', J.PHARAOH),
  ...again('Взмах', J.FLING), ...again('Волна', L.ARM_WAVE, SMOOTH), ...again('Иероглифы', J.GLYPHS), ...again('Бэд', J.BAD),
  ['Шляпа', J.HAT],
], [
  ...again('Иероглифы', J.GLYPHS), ...again('Билли Джин', J.BILLIE_JEAN), ...again('Кик в сторону', J.SIDE_KICK), ...again('Салют', J.SALUTE), ...again('Фараон', J.PHARAOH),
  ...quick('Рибок', L.REEBOK), ...again('Робот', J.ROBOT, STIFF), ...quick('Пати машин', L.PARTY_MACHINE), ...again('На носках', J.TOE_STAND), ...quick('Даги', L.DOUGIE),
  ...quick('Робокоп', L.ROBOCOP, STIFF), ...again('Кик Джексона', J.MJ_KICK), ...quick('Воп', L.WOP), ...again('Лунная походка', J.MOONWALK, SMOOTH), ...again('Сайд-глайд', J.SIDE_GLIDE),
  ...quick('Преп', L.PREP), ...again('Взмах', J.FLING), ...again('Хил-тап', J.HEEL_TAP), ...quick('Бобби Браун', L.BOBBY_BROWN), ...quick('Чарльстон', L.CHARLESTON),
  ['Шляпа', J.HAT],
])

const SUIT = make('jackson', 'suit', 'Белый костюм', {
  file: 'suit.mp3', title: 'Nothing Like Captain Crunch', artist: 'Broke For Free', license: '3.0',
  source: 'https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_01_Nothing_Like_Captain_Crunch/',
}, 111, HARD, {
  back: '#1d5c6b', arches: ['#fff8ea', '#1d5c6b', '#58a7b3', '#123f4b', '#fff8ea', '#1d5c6b', '#ff6b57'],
  floor: '#0d323c', podium: ['#a8321f', '#ffc2b5'], flash: '#fff8ea', ink: '#fff8ea',
  lead: { skin: '#9a5d3b', top: '#fff8ea', pants: '#f0e6d2', shoes: '#ffffff', sole: '#14252b', hair: '#120f10', glove: '#2f6fd6', shades: '#120f10' },
  crew: { skin: '#7a4329', top: '#14252b', pants: '#0b181c', shoes: '#fff8ea', sole: '#ff6b57', hair: '#120f10', glove: '#ff6b57', shades: '#ff6b57' },
}, [
  ...again('Бэд', J.BAD), ...again('Взмах', J.FLING), ...again('Дрожь в коленях', J.KNEES), ...again('Салют', J.SALUTE),
  ...again('Антигравитация', J.LEAN, SMOOTH), ...again('Бит ит', J.BEAT_IT), ...again('Кик в сторону', J.SIDE_KICK), ...again('Сайд-глайд', J.SIDE_GLIDE),
  ...again('Марш', J.MARCH), ...again('Робокоп', L.ROBOCOP, STIFF), ...again('Триллер', J.THRILLER), ...again('Лунная походка', J.MOONWALK, SMOOTH),
  ...again('На носках', J.TOE_STAND), ...again('Кик-бол-чейндж', L.KICK_BALL_CHANGE), ...again('Хил-тап', J.HEEL_TAP), ...again('Кик Джексона', J.MJ_KICK),
  ['Шляпа', J.HAT],
], [
  ...again('Сайд-глайд', J.SIDE_GLIDE), ...again('Бит ит', J.BEAT_IT), ...again('Триллер', J.THRILLER), ...again('Лунная походка', J.MOONWALK, SMOOTH), ...quick('Робокоп', L.ROBOCOP, STIFF),
  ...again('Кик Джексона', J.MJ_KICK), ...quick('Смурф', L.SMURF), ...again('Антигравитация', J.LEAN, SMOOTH), ...quick('Вип', L.WHIP), ...again('Марш', J.MARCH),
  ...again('Дрожь в коленях', J.KNEES), ...again('Кик в сторону', J.SIDE_KICK), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Пати Дюк', L.PARTY_DUKE), ...again('Взмах', J.FLING),
  ...again('Бэд', J.BAD), ...again('Салют', J.SALUTE), ...quick('Египетский твист', L.EGYPTIAN_TWIST), ...quick('Хампти', L.HUMPTY), ...quick('Рибок', L.REEBOK),
  ['Шляпа', J.HAT],
])

const NIGHT = make('jackson', 'night', 'Ночь чудовищ', {
  file: 'night.mp3', title: 'Divine', artist: 'Kellee Maize', license: '3.0',
  source: 'https://freemusicarchive.org/music/Kellee_Maize/Integration/Divine/',
}, 116, DEEP, {
  back: '#3a1f4f', arches: ['#9be15d', '#3a1f4f', '#6d3f8c', '#26123a', '#9be15d', '#3a1f4f', '#f1ffe0'],
  floor: '#1d0d2c', podium: ['#5b3a78', '#cdb2e8'], flash: '#9be15d', ink: '#9be15d',
  lead: { skin: '#9a5d3b', top: '#d3182b', pants: '#b01222', shoes: '#f1ffe0', sole: '#14101a', hair: '#14101a', glove: '#14101a', shades: '#14101a' },
  crew: { skin: '#8fb57a', top: '#6d6478', pants: '#2c2436', shoes: '#9be15d', sole: '#14101a', hair: '#241a2c', glove: '#9be15d', shades: '#14101a' },
}, [
  ...again('Зомби', J.ZOMBIE), ...again('Триллер', J.THRILLER), ...again('Дрожь в коленях', J.KNEES), ...again('Марш', J.MARCH),
  ...again('Робот', J.ROBOT, STIFF), ...again('Хедбэнг', L.HEAD_BANG), ...again('Взмах', J.FLING), ...again('Бит ит', J.BEAT_IT),
  ...again('Хил-тап', J.HEEL_TAP), ...again('Фараон', J.PHARAOH), ...again('Роджер Рэббит', L.ROGER_RABBIT), ...again('Иероглифы', J.GLYPHS),
  ...again('Билли Джин', J.BILLIE_JEAN), ...again('Баттерфляй', L.BUTTERFLY), ...again('Сайд-глайд', J.SIDE_GLIDE), ...again('Лунная походка', J.MOONWALK, SMOOTH),
  ['Шляпа', J.HAT],
], [
  ...again('Хил-тап', J.HEEL_TAP), ...again('Фараон', J.PHARAOH), ...again('Дрожь в коленях', J.KNEES), ...again('Марш', J.MARCH), ...again('Иероглифы', J.GLYPHS),
  ...quick('Сьюзи Кью', L.SUSIE_Q), ...quick('Робокоп', L.ROBOCOP, STIFF), ...again('Взмах', J.FLING), ...again('Триллер', J.THRILLER), ...again('Лунная походка', J.MOONWALK, SMOOTH),
  ...quick('Спанч Боб', L.SPONGE_BOB), ...again('Бэд', J.BAD), ...quick('Вип', L.WHIP), ...quick('Бобби Браун', L.BOBBY_BROWN), ...again('Зомби', J.ZOMBIE),
  ...again('Бит ит', J.BEAT_IT), ...quick('Роджер Рэббит', L.ROGER_RABBIT), ...quick('Хэппи фит', L.HAPPY_FEET), ...again('Робот', J.ROBOT, STIFF), ...quick('Даги', L.DOUGIE),
  ['Шляпа', J.HAT],
])

/** Танцы стоят по категориям: в этом же порядке их листает жест «следующий». */
export const SONGS: readonly Song[] = [HOOD, JULY, SCHOOL, GLOVE, SUIT, NIGHT, FUNK, DISCO, BALL, VOLT, FLOOR, OWL, RADIO, NEON, SPICE, CARNIVAL, FIESTA]
export const seconds = (d: Dance) => d.beats * d.beat
