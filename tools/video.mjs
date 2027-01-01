// Записывает танец в видео: node tools/video.mjs файл.mp4 песня уровень [секунды]. Нужны ffmpeg и музыка из tools/music.mjs.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
const [file, song, level = 'medium', only] = process.argv.slice(2), FPS = 25
const { zero } = JSON.parse(readFileSync(`/tmp/song-${song}.json`, 'utf8'))
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/video.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 })
const d = await p.evaluate(([s, l]) => window.setup(s, l, 960, 540), [song, level])
const long = only ? +only : zero + d.beats * d.beat + 1.5
const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', `${FPS}`, '-c:v', 'mjpeg', '-i', '-', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', `/tmp/song-${song}.pcm`,
  '-t', `${long}`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let i = 0; i < long * FPS; i++) {
  const jpg = Buffer.from((await p.evaluate((x) => window.frame(x), (i / FPS - zero) / d.beat)).split(',')[1], 'base64')
  if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain')
}
ff.stdin.end(); const [code] = await once(ff, 'close'); await b.close(); console.log(file, code === 0 ? 'готово' : `ffmpeg ${code}`, long.toFixed(1), 'с')
