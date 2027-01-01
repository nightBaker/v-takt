import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage()
p.on('pageerror', (e) => console.log('ERR', e.message))
await p.goto('http://localhost:5199/tools/music.html'); await p.waitForFunction('window.ready')
const names = await p.evaluate('window.names')
for (const n of names.keys()) { const r = await p.evaluate((n) => window.go(n), n); writeFileSync(`/tmp/song-${names[n]}.pcm`, Buffer.from(r.pcm, 'base64')); writeFileSync(`/tmp/song-${names[n]}.json`, JSON.stringify({ zero: r.zero, bpm: r.bpm })); console.log(names[n], Math.round(r.ms), 'мс', r.zero.toFixed(3), r.len.toFixed(1)) }
await b.close()
