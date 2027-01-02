// Готовит записанную музыку для танцев: node tools/cut.mjs папка-с-полными-треками [песня]. Нужен ffmpeg.
// Вырезает отрезок с первой доли такта, выравнивает громкость, добавляет перед ним четыре щелчка и гасит конец.
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const RATE = 44100, LEAD = 0.05, COUNT_IN = 4, BEATS = 132, TAIL = 2.4, LOUDNESS = -12
// from: секунда, на которую приходится «раз» первого такта танца. Найдено по ударным и по смене частей трека.
// hush: секунды трека, где приглушён голос (там ругательство), а низ и верх ударных остаются.
const CUTS = {
  hood: { file: '04-griphop.mp3', bpm: 90, from: 10.69 },
  july: { file: '15-la-la-love.mp3', bpm: 100, from: 24.195 },
  funk: { file: '08-high-school-snaps.mp3', bpm: 115, from: 150.376 },
  disco: { file: '17-the-architect.mp3', bpm: 120, from: 96.527, hush: [117.857, 118.197] },
  volt: { file: '12-hella.mp3', bpm: 126, from: 15.328 },
  school: { file: '13-old-schoolin-radio-edit.mp3', bpm: 95, from: 22.942 },
  owl: { file: '11-night-owl.mp3', bpm: 129, from: 59.536 },
  ball: { file: '20-presenterator.mp3', bpm: 130, from: 132.953 },
  floor: { file: '21-disco-high.mp3', bpm: 129, from: 31.207 },
  radio: { file: '22-love-love-love.mp3', bpm: 115, from: 8.348 },
  neon: { file: '23-rock-this-house.mp3', bpm: 125, from: 16.823 },
  spice: { file: '24-verano-sensual.mp3', bpm: 103, from: 37.307 },
  carnival: { file: '25-notanico-merengue.mp3', bpm: 120, from: 16.531 },
  glove: { file: '09-living-in-reverse.mp3', bpm: 120, from: 66.004 },
  suit: { file: '07-nothing-like-captain-crunch.mp3', bpm: 111, from: 33.918 },
  night: { file: '16-divine.mp3', bpm: 116, from: 37.331 },
  fiesta: { file: '26-do-the-pump.mp3', bpm: 124, from: 65.874 },
}
const [dir, only] = process.argv.slice(2)
const ffmpeg = (args, input) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { input, maxBuffer: 1 << 29 })
  if (r.status !== 0) throw new Error(r.stderr.toString().slice(-500))
  return r
}
for (const [id, { file, bpm, from, hush }] of Object.entries(CUTS)) {
  if (only && only !== id) continue
  const beat = 60 / bpm, zero = LEAD + COUNT_IN * beat, length = zero + BEATS * beat + TAIL, src = join(dir, file)
  const window = ['-ss', `${from - COUNT_IN * beat}`, '-t', `${length - LEAD}`]
  const report = ffmpeg(['-i', src, ...window, '-af', 'ebur128', '-f', 'null', '-']).stderr.toString()
  const loud = Number(report.match(/I:\s+(-[\d.]+) LUFS\s+Threshold/)[1])
  const pcm = (more = '') => {
    const raw = ffmpeg(['-v', 'error', '-i', src, ...window, '-filter_complex', `volume=${LOUDNESS - loud}dB,alimiter=limit=0.89:level=0:latency=1${more}`, '-ac', '2', '-ar', `${RATE}`, '-f', 'f32le', '-']).stdout
    return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
  }
  const music = pcm()
  if (hush) {
    const drums = pcm(',asplit[a][b];[a]lowpass=f=180,lowpass=f=180[low];[b]highpass=f=4500,highpass=f=4500[top];[low][top]amix=inputs=2:normalize=0')
    for (let i = 0; i < music.length; i++) {
      const t = from - COUNT_IN * beat + (i >> 1) / RATE, u = Math.max(0, Math.min(1, (t - hush[0]) / 0.015, (hush[1] - t) / 0.015))
      if (u > 0) music[i] += ((drums[i] ?? 0) - music[i]) * u
    }
  }
  const out = new Float32Array(Math.round(length * RATE) * 2)
  const fadeFrom = zero + (BEATS - 2) * beat
  for (let i = 0; i < out.length / 2; i++) {
    const t = i / RATE, j = i - Math.round(LEAD * RATE)
    // Во время счёта музыка нарастает: игра находит начало записи по первому щелчку, до него должна быть тишина.
    const gain = t < zero - 0.02 ? 0.6 * Math.max(0, (t - LEAD) / (zero - LEAD)) : Math.min(1, 0.6 + (t - zero + 0.02) * 20)
    const end = Math.max(0, Math.min(1, 1 - (t - fadeFrom) / (length - fadeFrom)))
    let click = 0
    for (let b = 0; b < COUNT_IN; b++) {
      const u = t - LEAD - b * beat
      if (u >= 0 && u < 0.08) click = 0.7 * Math.cos(2 * Math.PI * (b === 0 ? 1320 : 880) * u) * Math.exp(-u * 60)
    }
    for (const c of [0, 1]) out[2 * i + c] = Math.max(-0.95, Math.min(0.95, (music[2 * j + c] ?? 0) * gain * end * end + click))
  }
  ffmpeg(['-v', 'error', '-y', '-f', 'f32le', '-ar', `${RATE}`, '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '160k', `public/music/${id}.mp3`], Buffer.from(out.buffer))
  console.log(id, `${loud} LUFS`, `${length.toFixed(1)} с`)
}
