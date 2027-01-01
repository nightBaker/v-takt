import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const model of ['full', 'lite']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto('http://localhost:5199/tools/track.html'); await p.waitForFunction(() => window.ready)
  await p.evaluate((m) => window.boot(m), `/models/pose_landmarker_${model}.task`)
  const r = await p.evaluate(() => window.selfTest()); console.log(model, JSON.stringify(r.points))
  writeFileSync('public/models/selftest.jpg', Buffer.from(r.jpg.split(',')[1], 'base64')); await p.close()
}
await b.close()
