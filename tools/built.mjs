import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: [...args, '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); const out = new Set()
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)) }); p.on('request', (r) => { const h = new URL(r.url()).host; if (h && h !== '127.0.0.1:5300') out.add(h) })
await p.goto('http://127.0.0.1:5300/'); await p.click('#start')
await p.waitForFunction(() => __dance.state.phase === 'choosing', null, { timeout: 30000 }); await p.click('#go')
const t0 = Date.now(); let last = ''
while (Date.now() - t0 < 45000) { const s = await p.evaluate('({...__dance.state, m: document.getElementById("problem").textContent, t: document.getElementById("setupText").textContent})'); const k = s.phase + s.level; if (k !== last) { console.log(((Date.now() - t0) / 1000).toFixed(1), s.phase, s.level, s.m, '|', s.t); last = k } if (s.level === 'lite, CPU' && s.phase === 'placing' && s.fps > 0) break; await p.waitForTimeout(400) }
console.log('внешние адреса:', [...out]); await b.close()
const c = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args }); const q = await c.newPage({ viewport: { width: 1000, height: 640 } })
await q.goto('http://127.0.0.1:5300/'); await q.click('#start'); await q.waitForTimeout(2500); console.log('без камеры:', await q.evaluate('__dance.state.phase + " / " + document.getElementById("problem").textContent')); await q.screenshot({ path: '/tmp/denied.png' }); await c.close()
