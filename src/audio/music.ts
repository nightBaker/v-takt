// Музыка танцев: записанные треки, запасные пьесы собственного сочинения и счёт для калибровки.
import { CALIBRATION } from '../dance/choreo'
import type { Genre, Song } from '../dance/songs'
import { Synth } from './synth'

/** Четыре щелчка перед танцем. */
export const COUNT_IN_BEATS = 4
const LEAD = 0.05

export interface Track {
  buffer: AudioBuffer
  /** Секунды от начала записи до первой доли танца. */
  zero: number
}

type Note = readonly [beat: number, midi: number, length: number]

/** Запись в долях: все партии пишутся по счёту, а не по секундам. */
class Score {
  readonly s: Synth
  readonly zero: number
  constructor(readonly beat: number, readonly beats: number, tail: number, loudness?: number) {
    this.zero = LEAD + COUNT_IN_BEATS * beat
    this.s = new Synth(this.zero + beats * beat + tail, loudness)
    for (let b = 0; b < COUNT_IN_BEATS; b++) this.s.play('click', this.at(b - COUNT_IN_BEATS), b === 0)
  }
  at(b: number) { return this.zero + b * this.beat }
  get bars() { return this.beats / 4 }
  /** Номер четвёрки тактов: новая часть начинается вместе с новым движением. Последний такт с финальной позой сам по себе. */
  part(bar: number) { return Math.floor(bar / 4) }
  tune(from: number, until: number, notes: readonly Note[], play: (t: number, midi: number, seconds: number) => void) {
    for (const [b, n, len] of notes) if (from + b < until) play(this.at(from + b), n, len * this.beat)
  }
  async render(): Promise<Track> { return { buffer: await this.s.render(), zero: this.zero } }
}

// ---------- Полночное диско: ля минор ----------
function disco(k: Score) {
  const CHORDS = [
    { root: 33, notes: [57, 60, 64, 67] }, // Am7
    { root: 38, notes: [57, 60, 64, 66] }, // D9
    { root: 29, notes: [57, 60, 64, 65] }, // Fmaj7
    { root: 28, notes: [56, 59, 62, 64] }, // E7
  ]
  const TUNE: Note[] = [
    [0, 76, 0.5], [0.75, 76, 0.4], [1.5, 74, 0.4], [2, 72, 0.5], [3, 69, 0.8],
    [4, 72, 0.5], [4.75, 74, 0.4], [5.5, 72, 0.4], [6, 69, 0.6], [7, 66, 0.6],
    [8, 69, 0.5], [8.75, 72, 0.4], [9.5, 76, 0.4], [10, 77, 0.6], [11, 76, 0.6],
    [12, 74, 0.5], [12.75, 71, 0.4], [13.5, 74, 0.4], [14, 68, 0.6], [14.5, 71, 0.4], [15, 76, 0.7],
  ]
  const BRIDGE: Note[] = [
    [0, 81, 1.4], [1.5, 79, 0.4], [2, 76, 1.6], [4, 78, 1.4], [5.5, 76, 0.4], [6, 74, 1.6],
    [8, 77, 1.4], [9.5, 76, 0.4], [10, 72, 1.6], [12, 74, 0.9], [13, 76, 0.9], [14, 80, 0.9], [15, 83, 0.8],
  ]
  const { s, bars } = k
  for (let bar = 0; bar < bars; bar++) {
    const part = k.part(bar), c = CHORDS[bar % 4]!, t0 = bar * 4, last = bar === bars - 1
    /** Начало и передышка в середине: меньше тарелок и гитар. */
    const calm = part === 0 || part === 4
    if (bar % 4 === 0 && part !== 4) s.play('crash', k.at(t0))
    if (part === 4) s.play('pad', k.at(t0), c.notes, 4 * k.beat, 0.045)
    for (let b = 0; b < 4; b++) {
      const t = t0 + b
      if (last && b >= 2) break
      s.play('kick', k.at(t))
      if (b % 2 === 1) s.play('clap', k.at(t))
      s.play('hat', k.at(t + 0.5), true)
      s.play('hat', k.at(t), false, 0.07)
      if (!calm) { s.play('hat', k.at(t + 0.25), false, 0.05); s.play('hat', k.at(t + 0.75), false, 0.06) }
      s.play('bass', k.at(t), c.root, 0.2)
      s.play('bass', k.at(t + 0.5), c.root + 12, 0.17, 0.3)
      if (b === 3) s.play('bass', k.at(t + 0.75), c.root + 7, 0.1, 0.26)
    }
    if (!last) for (const b of calm ? [0.5, 2.5] : [0.5, 1.25, 2.5, 3.25]) s.play('chord', k.at(t0 + b), c.notes, 0.24, 0.1)
    // Дробь перед сменой части
    if (bar % 4 === 3 && !last) for (let i = 0; i < 4; i++) s.play('snare', k.at(t0 + 3 + i / 4), 0.12 + i * 0.06)
    if (last) for (let i = 0; i < 6; i++) s.play('snare', k.at(t0 + 0.5 + i / 4), 0.1 + i * 0.05)
  }
  for (const [part, notes, peak] of [[2, TUNE, 0.11], [3, BRIDGE, 0.1], [5, TUNE, 0.12], [6, BRIDGE, 0.1], [7, TUNE, 0.13]] as const)
    k.tune(part * 16, k.beats - 4, notes, (t, n, len) => s.play('lead', t, n, len, peak, 0.75 * k.beat))
  ending(k, 33, [57, 60, 64, 67, 71], 81)
}

/** Последний удар совпадает с финальной позой. */
function ending(k: Score, root: number, notes: number[], top: number) {
  const t = k.at(k.beats - 2), { s } = k
  s.play('kick', t)
  s.play('crash', t)
  s.play('clap', t)
  s.play('bass', t, root, 1.1, 0.36)
  s.play('chord', t, notes, 1.6, 0.1)
  s.play('lead', t, top, 0.9, 0.09, 0.75 * k.beat)
}

// ---------- Жаркий июль: реггетон, ре минор ----------
function july(k: Score) {
  const CHORDS = [
    { root: 38, notes: [62, 65, 69] }, // Dm
    { root: 34, notes: [62, 65, 70] }, // B♭
    { root: 41, notes: [60, 65, 69] }, // F
    { root: 36, notes: [60, 64, 67] }, // C
  ]
  const TUNE: Note[] = [
    [0, 74, 0.6], [0.75, 77, 0.5], [1.5, 81, 0.8], [2.5, 79, 0.5], [3, 77, 0.5], [3.5, 76, 0.5],
    [4, 74, 0.7], [4.75, 77, 0.5], [5.5, 82, 0.8], [6.5, 81, 0.5], [7, 77, 0.9],
    [8, 72, 0.6], [8.75, 77, 0.5], [9.5, 81, 0.8], [10.5, 84, 0.5], [11, 81, 0.5], [11.5, 79, 0.5],
    [12, 76, 0.7], [12.75, 79, 0.5], [13.5, 84, 0.6], [14.25, 82, 0.3], [14.5, 81, 0.4], [15, 79, 0.8],
  ]
  const BRIDGE: Note[] = [
    [0, 81, 1.2], [1.5, 77, 0.5], [2, 74, 1.5], [4, 82, 1.2], [5.5, 77, 0.5], [6, 74, 1.5],
    [8, 84, 1.2], [9.5, 81, 0.5], [10, 77, 1.5], [12, 84, 0.5], [12.75, 82, 0.5], [13.5, 79, 1], [15, 76, 0.8],
  ]
  const { s, bars } = k
  for (let bar = 0; bar < bars; bar++) {
    const part = k.part(bar), c = CHORDS[bar % 4]!, t0 = bar * 4, last = bar === bars - 1, until = last ? 2 : 4
    /** Начало и передышка в середине: бас тянет длинные ноты. */
    const calm = part === 0 || part === 4, full = part === 3 || part >= 6
    if (bar % 4 === 0 && part > 0) s.play('crash', k.at(t0))
    for (let b = 0; b < until; b++) {
      s.play('kick', k.at(t0 + b), b % 2 ? 0.5 : 0.75)
      for (const u of [0, 0.25, 0.5, 0.75]) s.play('shaker', k.at(t0 + b + u), u === 0.5 ? 0.16 : 0.08)
    }
    // Ритм реггетона: малый барабан на «три» и «шесть» из восьми.
    for (const b of [0.75, 1.5, 2.75, 3.5]) if (b < until) {
      s.play('snare', k.at(t0 + b), calm ? 0.22 : 0.34)
      if (part > 1 && !calm) s.play('clap', k.at(t0 + b), 0.16)
    }
    if (!calm) for (const [b, up, len] of [[0, 0, 0.5], [0.75, 0, 0.3], [1.5, 7, 0.35], [2, 0, 0.45], [2.75, 12, 0.25], [3.5, 7, 0.3]] as const)
      if (b < until) s.play('bass', k.at(t0 + b), c.root + up, len * k.beat, 0.34)
    if (calm) s.play('bass', k.at(t0), c.root, 1.4 * k.beat, 0.24)
    if (part === 4) s.play('pad', k.at(t0), c.notes, 4 * k.beat, 0.045)
    for (const b of [0.5, 1.5, 2.5, 3.5]) if (b < until) c.notes.forEach((n, i) => s.play('pluck', k.at(t0 + b) + i * 0.006, n, 0.22, 0.13, -0.4))
    if (full) for (const [b, f] of [[0.25, 210], [1, 320], [1.25, 320], [2.25, 210], [3, 250], [3.25, 320], [3.75, 210]] as const) if (b < until) s.play('conga', k.at(t0 + b), f, 0.3)
    if (bar % 4 === 3 && !last) for (let i = 0; i < 4; i++) s.play('conga', k.at(t0 + 3 + i / 4), 360 - i * 50, 0.34)
  }
  for (const [part, notes] of [[0, TUNE], [2, TUNE], [3, BRIDGE], [5, TUNE], [6, BRIDGE], [7, TUNE]] as const)
    k.tune(part * 16, k.beats - 4, notes, (t, n, len) => {
      s.play('pluck', t, n, len + 0.25, 0.3, 0.2)
      if (part === 3 || part > 5) s.play('lead', t, n, len * 0.8, 0.055, 0.75 * k.beat)
    })
  ending(k, 38, [62, 65, 69, 74], 86)
}

// ---------- Двести двадцать: электро, фа минор ----------
function volt(k: Score) {
  const CHORDS = [
    { root: 29, notes: [60, 65, 68, 72] }, // Fm
    { root: 37, notes: [61, 65, 68, 73] }, // D♭
    { root: 32, notes: [60, 63, 68, 72] }, // A♭
    { root: 27, notes: [58, 63, 67, 70] }, // E♭
  ]
  const RIFF: Note[] = [
    [0, 77, 0.4], [0.75, 77, 0.3], [1.5, 80, 0.5], [2.5, 79, 0.3], [3, 77, 0.3], [3.5, 75, 0.3],
    [4, 73, 0.5], [4.75, 75, 0.3], [5.5, 77, 0.7], [6.5, 75, 0.3], [7, 72, 0.7],
    [8, 72, 0.4], [8.75, 72, 0.3], [9.5, 75, 0.5], [10.5, 77, 0.3], [11, 75, 0.3], [11.5, 72, 0.3],
    [12, 70, 0.5], [12.75, 72, 0.3], [13.5, 75, 0.7], [14.5, 79, 0.3], [15, 75, 0.7],
  ]
  const BRIDGE: Note[] = [
    [0, 84, 1.5], [2, 80, 0.7], [3, 77, 0.8], [4, 80, 1.5], [6, 77, 0.7], [7, 73, 0.8],
    [8, 80, 1.5], [10, 75, 0.7], [11, 72, 0.8], [12, 79, 1.5], [14, 82, 0.7], [15, 79, 0.8],
  ]
  const ARP = [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 3, 1, 2, 3, 1, 2]
  const { s, bars } = k
  for (let bar = 0; bar < bars; bar++) {
    const part = k.part(bar), c = CHORDS[bar % 4]!, t0 = bar * 4, last = bar === bars - 1, until = last ? 2 : 4
    /** Две передышки, после каждой взрыв. */
    const calm = part === 2 || part === 5, drop = part === 3 || part === 4 || part >= 6
    if (bar % 4 === 0) s.play('crash', k.at(t0))
    for (let b = 0; b < until; b++) {
      if (!calm || b % 2 === 0) s.play('kick', k.at(t0 + b), calm ? 0.5 : 0.8)
      if (b % 2 === 1) s.play('clap', k.at(t0 + b), calm ? 0.24 : 0.42)
      s.play('hat', k.at(t0 + b + 0.5), !calm, calm ? 0.08 : 0.15)
      if (bar >= 4 && !calm) for (const u of [0.25, 0.75]) s.play('hat', k.at(t0 + b + u), false, 0.05)
      // Бас отвечает бочке между ударами.
      if (!calm) for (const u of drop ? [0.25, 0.5, 0.75] : [0.5]) s.play('bass', k.at(t0 + b + u), c.root + (u === 0.75 ? 12 : 0) + 12, 0.2 * k.beat, 0.3)
    }
    if (calm) s.play('pad', k.at(t0), c.notes, 4 * k.beat, 0.05)
    if (bar >= 4 && !last) ARP.forEach((n, i) => s.play('blip', k.at(t0 + i / 4), c.notes[n]! + 12, 0.16, calm ? 0.06 + (bar % 4) * 0.004 : 0.065, i % 2 ? 0.5 : -0.5))
    if (!calm && !last) for (const b of [0, 0.75, 1.5, 2.5, 3.25]) s.play('chord', k.at(t0 + b), c.notes, 0.2, bar < 4 ? 0.05 : 0.08)
    // Нарастающая дробь перед взрывом
    if (calm && bar % 4 === 3) for (let i = 0; i < 16; i++) s.play('snare', k.at(t0 + i / 4), 0.06 + i * 0.018)
    if ((bar % 4 === 3 && !calm) || last) for (let i = 0; i < (last ? 6 : 4); i++) s.play('snare', k.at(t0 + (last ? 0.5 : 3) + i / 4), 0.14 + i * 0.05)
  }
  for (const [part, notes] of [[3, RIFF], [4, BRIDGE], [6, RIFF], [7, BRIDGE]] as const)
    k.tune(part * 16, k.beats - 4, notes, (t, n, len) => s.play('lead', t, n, len, 0.11, 0.75 * k.beat))
  ending(k, 29, [60, 65, 68, 72, 77], 84)
}

// ---------- Пятничный фанк: ми минор ----------
function funk(k: Score) {
  const CHORDS = [
    { root: 40, notes: [55, 59, 62, 64] }, // Em7
    { root: 33, notes: [55, 59, 61, 64] }, // A9
    { root: 36, notes: [55, 59, 60, 64] }, // Cmaj7
    { root: 35, notes: [54, 57, 59, 63] }, // B7
  ]
  const TUNE: Note[] = [
    [0, 76, 0.3], [0.5, 79, 0.3], [1, 81, 0.5], [1.75, 79, 0.25], [2.5, 76, 0.7],
    [4, 73, 0.4], [4.5, 76, 0.3], [5, 79, 0.5], [5.75, 78, 0.25], [6.5, 76, 0.7],
    [8, 76, 0.3], [8.5, 79, 0.3], [9, 83, 0.5], [9.75, 81, 0.25], [10.5, 79, 0.7],
    [12, 78, 0.5], [12.75, 75, 0.3], [13.5, 71, 0.4], [14.5, 75, 0.3], [15, 78, 0.7],
  ]
  const BRIDGE: Note[] = [
    [0, 83, 1], [1.5, 79, 0.3], [2, 76, 1.5], [4, 85, 1], [5.5, 81, 0.3], [6, 76, 1.5],
    [8, 83, 1], [9.5, 79, 0.3], [10, 76, 1.5], [12, 81, 0.7], [13, 78, 0.7], [14, 75, 0.7], [15, 71, 0.7],
  ]
  // Шестнадцатые чуть запаздывают: от этого ритм качает.
  const swing = (b: number) => (Math.abs((b * 4) % 2) === 1 ? b + 0.05 : b)
  const { s, bars } = k
  const at = (b: number) => k.at(swing(b))
  for (let bar = 0; bar < bars; bar++) {
    const part = k.part(bar), c = CHORDS[bar % 4]!, t0 = bar * 4, last = bar === bars - 1, until = last ? 2 : 4
    /** В середине остаются барабаны и бас. */
    const bare = part === 4
    if (bar % 4 === 0 && !bare) s.play('crash', k.at(t0))
    for (const b of [0, 0.75, 2, 2.5]) if (b < until) s.play('kick', at(t0 + b), b % 1 ? 0.5 : 0.8)
    for (const b of [1, 3]) if (b < until) { s.play('snare', k.at(t0 + b), 0.42); s.play('clap', k.at(t0 + b), 0.22) }
    for (let b = 0; b < until; b += 0.25) s.play('hat', at(t0 + b), b % 4 === 3.5, b % 1 === 0 ? 0.13 : b % 0.5 === 0 ? 0.09 : 0.05)
    for (const [b, up, len] of [[0, 0, 0.45], [0.75, 12, 0.14], [1.25, 10, 0.16], [1.5, 12, 0.3], [2.5, 0, 0.3], [2.75, 7, 0.16], [3.25, 10, 0.16], [3.5, 12, 0.3]] as const)
      if (b < until) s.play('bass', at(t0 + b), c.root + up, len * k.beat, up === 12 ? 0.28 : 0.38)
    if (!bare) for (const b of [0.5, 0.75, 1.5, 2.25, 2.75, 3.5]) if (b < until) s.play('scratch', at(t0 + b), c.notes, b % 1 === 0.5 ? 0.11 : 0.06, 0.17)
    if ((part === 1 || part === 3 || part > 5) && !last) for (const [b, len] of [[0, 0.3], [0.75, 0.14], [2.5, 0.2]] as const) s.play('brass', at(t0 + b), c.notes.map((n) => n + 12), len, 0.045)
    if (bar % 4 === 3) for (let i = 0; i < (last ? 6 : 4); i++) s.play('snare', k.at(t0 + (last ? 0.5 : 3) + i / 4), 0.14 + i * 0.06)
  }
  for (const [part, notes] of [[2, TUNE], [3, BRIDGE], [5, TUNE], [6, BRIDGE], [7, TUNE]] as const) k.tune(part * 16, k.beats - 4, notes, (t, n, len) => {
    s.play('brass', t, [n, n - 12], len * 1.1, 0.085)
    if (part === 3 || part > 5) s.play('lead', t, n, len, 0.04, 0.5 * k.beat)
  })
  ending(k, 40, [55, 59, 62, 66, 71], 83)
}

// ---------- Наш двор: хип-хоп, до минор ----------
function hood(k: Score) {
  const CHORDS = [
    { root: 36, notes: [58, 60, 63, 67] }, // Cm7
    { root: 32, notes: [56, 60, 63, 67] }, // A♭maj7
    { root: 29, notes: [56, 60, 63, 65] }, // Fm7
    { root: 31, notes: [55, 59, 62, 65] }, // G7
  ]
  const HOOK: Note[] = [
    [0, 79, 0.3], [0.75, 79, 0.2], [1, 77, 0.3], [1.5, 75, 0.6], [2.75, 72, 0.25], [3, 75, 0.7],
    [4, 79, 0.3], [4.75, 80, 0.2], [5, 79, 0.3], [5.5, 75, 0.9], [7, 72, 0.3], [7.5, 75, 0.4],
    [8, 77, 0.3], [8.75, 77, 0.2], [9, 75, 0.3], [9.5, 72, 0.6], [10.75, 68, 0.25], [11, 72, 0.7],
    [12, 74, 0.3], [12.75, 77, 0.2], [13, 74, 0.3], [13.5, 71, 0.9], [15, 74, 0.3], [15.5, 77, 0.4],
  ]
  const BRIDGE: Note[] = [
    [0.5, 75, 0.9], [1.75, 72, 0.4], [2.5, 67, 1.2], [4.5, 75, 0.9], [5.75, 72, 0.4], [6.5, 68, 1.2],
    [8.5, 77, 0.9], [9.75, 72, 0.4], [10.5, 68, 1.2], [12.5, 74, 0.9], [13.75, 77, 0.4], [14.5, 71, 1.2],
  ]
  // Бум-бэп качает, когда шестнадцатые опаздывают заметнее, чем в фанке.
  const swing = (b: number) => (Math.abs((b * 4) % 2) === 1 ? b + 0.07 : b)
  const { s, bars } = k
  const at = (b: number) => k.at(swing(b))
  for (let bar = 0; bar < bars; bar++) {
    const part = k.part(bar), c = CHORDS[bar % 4]!, t0 = bar * 4, last = bar === bars - 1, until = last ? 2 : 4
    /** Две части почти пустые: голос барабанов и баса. */
    const bare = part === 2 || part === 5
    if (bar % 4 === 0 && !bare) s.play('crash', k.at(t0))
    for (const b of bar % 2 ? [0, 0.75, 2.25, 2.5] : [0, 1.75, 2.5]) if (b < until) s.play('kick', at(t0 + b), b === 0 ? 0.8 : 0.58)
    for (const b of [1, 3]) if (b < until) { s.play('snare', k.at(t0 + b), 0.6); s.play('clap', k.at(t0 + b), 0.26) }
    if (bar % 4 === 1 && !last) s.play('snare', at(t0 + 3.75), 0.16)
    for (let b = 0; b < until; b += bare ? 0.5 : 0.25) s.play('hat', at(t0 + b), b % 4 === 2.5 && !bare, b % 1 === 0.5 ? 0.24 : b % 1 === 0 ? 0.18 : 0.09)
    for (const [b, up, len] of bar % 2 ? [[0, 0, 0.7], [0.75, 0, 0.4], [1.5, 7, 0.4], [2.5, 0, 0.8], [3.5, 10, 0.4]] as const : [[0, 0, 1.1], [1.75, 0, 0.5], [2.5, 12, 0.4], [3, 10, 0.4], [3.5, 7, 0.4]] as const)
      if (b < until) s.play('sub', at(t0 + b), c.root + (up === 10 && bar % 4 === 1 ? 7 : up) + (c.root < 33 ? 12 : 0), len * k.beat, 0.2)
    if (!bare && !last) for (const [b, len] of [[0, 1.3], [1.75, 0.5], [2.5, 1.1]] as const) s.play('keys', at(t0 + b), c.notes, len * k.beat + 0.3, b === 0 ? 0.17 : 0.12)
    if (bare) for (const b of [0.5, 1.75, 2.75]) s.play('pluck', at(t0 + b), c.notes[(bar + b * 4) % 4 | 0]! + 12, 0.4, 0.28, b === 1.75 ? 0.5 : -0.5)
    // Скретч перед каждой новой частью
    if (bar % 4 === 3 && !last) for (const [i, b] of [3, 3.25, 3.5, 3.75].entries()) s.play('rub', k.at(t0 + b), 0.22 * k.beat, 0.5, i % 2 === 0)
    if (last) for (let i = 0; i < 4; i++) s.play('snare', at(t0 + 1 + i / 4), 0.2 + i * 0.08)
  }
  for (const [part, notes, loud] of [[1, HOOK, false], [3, HOOK, true], [4, BRIDGE, false], [6, BRIDGE, true], [7, HOOK, true]] as const)
    k.tune(part * 16, k.beats - 4, notes, (t, n, len) => {
      s.play('pluck', t, n, len + 0.2, 0.32, 0.15)
      s.play('brass', t, loud ? [n - 12, n] : [n - 12], len * k.beat, loud ? 0.085 : 0.065)
    })
  ending(k, 36, [58, 60, 63, 67, 70], 84)
}

const PIECES: Record<string, (k: Score) => void> = { hood, disco, july, volt, funk }
/** У новых танцев своей запасной пьесы нет, играет ближайшая по стилю. */
const SPARE: Record<Genre, (k: Score) => void> = { hiphop: hood, jackson: funk, disco, electro: volt, pop: disco, latin: july }

/** Записанный трек. Браузеры по-разному обрезают начало mp3, поэтому первая доля отсчитывается от первого щелчка в самой записи. */
async function loadSong(song: Song, file: string): Promise<Track> {
  const r = await fetch(new URL(`music/${file}`, document.baseURI))
  if (!r.ok) throw new Error(`${file}: ${r.status}`)
  const buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer())
  const click = buffer.getChannelData(0).findIndex((x) => Math.abs(x) > 0.25)
  if (click < 0 || click > buffer.sampleRate / 2) throw new Error(`${file}: нет счёта в начале`)
  return { buffer, zero: click / buffer.sampleRate + COUNT_IN_BEATS * (60 / song.bpm) }
}

/** Если трек не загрузился, танец идёт под свою пьесу в том же темпе. */
export function renderSong(song: Song): Promise<Track> {
  if (!song.track) return composeSong(song)
  return loadSong(song, song.track.file).catch((e: unknown) => { console.warn('Трек не загрузился', e); return composeSong(song) })
}

function composeSong(song: Song): Promise<Track> {
  const k = new Score(60 / song.bpm, song.dances.medium.beats, 2.4)
  const play = PIECES[song.id] ?? SPARE[song.genre]
  play(k)
  return k.render()
}

/** Счёт для калибровки: высокий звук = руки вверх, низкий = вниз. */
export function renderCalibration(): Promise<Track> {
  const k = new Score(CALIBRATION.beat, CALIBRATION.beats, 1.2, 0.2), { s } = k
  for (let b = 0; b < CALIBRATION.beats; b++) {
    if (b % 2 === 0) {
      const up = b % 4 === 0
      s.play('kick', k.at(b), 0.6)
      s.play('chord', k.at(b), up ? [69, 72, 76, 81] : [57, 60, 64, 65], 0.35, 0.06)
      s.play('click', k.at(b), up)
    } else s.play('hat', k.at(b), false, 0.14)
  }
  return k.render()
}

/** Короткая фанфара победителю. */
export function renderFanfare(): Promise<Track> {
  const s = new Synth(2.2, 0.2)
  ;[[0, 72], [0.13, 76], [0.26, 79], [0.42, 84]].forEach(([t, n]) => s.play('brass', 0.02 + t!, [n!, n! - 12], t === 0.42 ? 0.9 : 0.14, 0.1))
  s.play('crash', 0.44)
  s.play('kick', 0.44)
  return s.render().then((buffer) => ({ buffer, zero: 0 }))
}
