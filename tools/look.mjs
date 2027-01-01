import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 900, height: 700 } })
p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/look.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 })
const [w, h] = [+process.argv[2], +process.argv[3]]
for (const beat of process.argv.slice(4)) writeFileSync(`/tmp/look-${beat}.png`, Buffer.from((await p.evaluate(([x, w, h]) => window.show(x, w, h), [+beat, w, h])).split(',')[1], 'base64'))
await b.close()
