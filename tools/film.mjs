// node tools/film.mjs файл.jpg '["ROCK","RAP"]' '{"groove":"DEEP"}'
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 400, height: 400 } }); p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/film.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 })
writeFileSync(process.argv[2], Buffer.from((await p.evaluate(([n, o]) => window.film(n, o), [JSON.parse(process.argv[3]), JSON.parse(process.argv[4] ?? '{}')])).split(',')[1], 'base64')); await b.close()
