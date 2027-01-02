// node tools/pair.mjs видео позы.json итог.json(из similar.mjs, save) куда.jpg [та же обрезка, что у real.mjs]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
const [file, poses, result, out, crop] = process.argv.slice(2)
const rec = JSON.parse(readFileSync(poses, 'utf8')), { pairs } = JSON.parse(readFileSync(result, 'utf8'))
const list = pairs.map((p) => {
  const jpg = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(p.t), '-i', file, '-frames:v', '1', '-vf', [crop, 'scale=-2:480'].filter(Boolean).join(','), '-f', 'mjpeg', '-'], { maxBuffer: 1e8 })
  const near = rec.reduce((a, b) => (Math.abs(b[1] - p.t) < Math.abs(a[1] - p.t) ? b : a))
  return { ...p, jpg: `data:image/jpeg;base64,${jpg.toString('base64')}`, body: near[2] }
})
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/pair.html'); await p.waitForFunction('window.ready')
writeFileSync(out, Buffer.from((await p.evaluate((l) => window.draw(l), list)).split(',')[1], 'base64')); await b.close()
