// Снимает позы с отрезка видео. Нужны ffmpeg и vite на порту 5199.
// node tools/real.mjs видео.mp4 откуда докуда куда.json [обрезка ffmpeg, например crop=300:480:100:0]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [file, from, to, out, crop] = process.argv.slice(2), FPS = 25
const dir = mkdtempSync(join(tmpdir(), 'real-'))
execFileSync('ffmpeg', ['-v', 'error', '-ss', from, '-to', to, '-i', file, '-vf', [crop, `fps=${FPS}`, 'scale=-2:480'].filter(Boolean).join(','), '-q:v', '3', join(dir, '%05d.jpg')])
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
const p = await b.newPage()
p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/real.html'); await p.waitForFunction('window.ready')
await p.evaluate(() => window.boot('/models/pose_landmarker_full.task'))
const rec = []
let n = 0
for (const f of readdirSync(dir).sort()) {
  const ms = Math.round((n++ * 1000) / FPS), body = await p.evaluate(([j, m]) => window.read(j, m), [`data:image/jpeg;base64,${readFileSync(join(dir, f), 'base64')}`, ms])
  if (body) rec.push([0, +(+from + ms / 1000).toFixed(3), body])
}
await b.close(); rmSync(dir, { recursive: true })
writeFileSync(out, JSON.stringify(rec))
console.log(`${out}: человек найден в ${rec.length} кадрах из ${n}`)
