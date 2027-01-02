import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto(`http://localhost:5199/tools/track.html?song=${process.env.SONG ?? ''}`); await p.waitForFunction('window.ready', null, { timeout: 60000 })
await p.evaluate((m) => window.boot(m), `/models/pose_landmarker_${process.argv[2]}.task`)
const jobs = JSON.parse(process.argv[3])
for (const j of jobs) {
  if (j.shot !== undefined) { writeFileSync(`/tmp/track-${j.shot}.png`, Buffer.from((await p.evaluate((x) => window.shot(x), j.shot)).split(',')[1], 'base64')); continue }
  if (j.useDelay !== undefined) { await p.evaluate((d) => { window.useDelay = d }, j.useDelay); continue }
  const t = Date.now(); const r = await p.evaluate((x) => window.runDance(x), j); if (j.rec) writeFileSync(j.rec, JSON.stringify(await p.evaluate('window.rec'))); console.log(JSON.stringify(j), ((Date.now() - t) / 1000).toFixed(0) + 's'); console.log(JSON.stringify(r, null, 1).replace(/\n\s*(-?[\d.]+,?)\s*/g, ' $1'))
}
await b.close()
