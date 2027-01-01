import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const [tag, bots, extra] = [process.argv[2], process.argv[3], process.argv[4]]
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: 800, height: 450 } })
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('response', (r) => { if (r.status() >= 400) console.log(r.status(), r.url()) })
await p.addInitScript(`window.__bots=${bots};${extra ?? ''}`); await p.addInitScript({ path: 'tools/fakecam.js' })
await p.goto('http://localhost:5199/?pose=cpu'); await p.waitForTimeout(500)
if (process.argv[5] === 'light') await p.evaluate('__dance.stage.draw = () => {}')
if (JSON.parse(bots).length === 1) await p.click('label:has(#players1)')
await p.click('#start'); await p.waitForFunction(() => __dance.state.phase === 'choosing', null, { timeout: 30000 }); await p.click('#go')
const st = () => p.evaluate('__dance.state'); const t0 = Date.now(); let last = '', shots = new Set()
while (Date.now() - t0 < 105000) {
  const s = await st(); if (s.phase !== last) { console.log(((Date.now() - t0) / 1000).toFixed(1), s.phase, 'delay', s.delay, s.level, 'fps', s.fps); last = s.phase }
  const err = await p.evaluate('document.getElementById("problem").hidden ? "" : document.getElementById("problem").textContent'); if (err) { console.log(err); break }
  if (s.phase === 'placing' && !shots.has('p')) { shots.add('p'); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/${tag}-place.png` }) }
  if (s.phase === 'calibrating' && !shots.has('c')) { shots.add('c'); await p.waitForTimeout(5200); await p.screenshot({ path: `/tmp/${tag}-cal.png` }) }
  if (s.phase === 'dancing' && !shots.has('d')) { shots.add('d'); await p.waitForTimeout(12500); await p.screenshot({ path: `/tmp/${tag}-dance.png` }) }
  if (s.phase === 'results') { await p.screenshot({ path: `/tmp/${tag}-res.png` }); console.log(JSON.stringify(s)); break }
  await p.waitForTimeout(300)
}
if (last === 'results') { await p.evaluate('window.__handsUp = true'); await p.waitForFunction(() => __dance.state.phase !== "results", null, { timeout: 15000 }).then(() => console.log('жест сработал'), () => console.log('жест НЕ сработал')) }
await b.close()
