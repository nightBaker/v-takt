// Полный раунд на экране размером с лежащий iPhone: задняя камера, телевизор с большой задержкой.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const [bots, lag, mode, song = 'disco', level = 'medium'] = process.argv.slice(2)
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const c = await b.newContext({ viewport: { width: 844, height: 340 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: UA })
const p = await c.newPage(); const shot = (n) => p.screenshot({ path: `/tmp/ph-${n}.png` })
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('response', (r) => { if (r.status() >= 400) console.log(r.status(), r.url()) })
await p.addInitScript(`window.__bots=${bots};window.__camLag=${lag}`); await p.addInitScript({ path: 'tools/fakecam.js' })
await p.goto('http://localhost:5199/?pose=cpu'); await p.waitForTimeout(900); await shot('title')
if (mode === 'shots') {
  await p.setViewportSize({ width: 390, height: 664 }); await p.waitForTimeout(500); await shot('title-tall'); await p.evaluate(() => document.getElementById('intro').scrollTo(0, 9999)); await p.waitForTimeout(100); await shot('title-tall2')
  await p.evaluate(() => document.getElementById('intro').scrollTo(0, 0)); await p.tap('#start'); await p.waitForFunction(() => __dance.state.phase === 'choosing', null, { timeout: 30000 }); await p.waitForTimeout(700); await shot('songs-tall'); await p.evaluate(() => document.getElementById('songs').scrollTo(0, 9999)); await shot('songs-tall2'); await p.tap('#go'); await p.waitForFunction(() => __dance.state.phase === 'syncing', null, { timeout: 30000 }); await p.waitForTimeout(700); await shot('sync-tall')
  await p.tap('#syncDone'); await p.waitForTimeout(2500); await shot('place-tall'); await p.setViewportSize({ width: 844, height: 340 }); await p.waitForTimeout(500); await shot('place'); await b.close(); process.exit()
}
if (mode === 'light') await p.evaluate(() => { __dance.stage.draw = () => {} })
await p.tap('#start'); const t0 = Date.now(); let last = '', seen = new Set()
while (Date.now() - t0 < 230000) {
  const s = await p.evaluate(() => __dance.state); if (s.phase !== last) { console.log(((Date.now() - t0) / 1000).toFixed(1), s.phase, 'задержка', s.delay, s.level, 'к/с', s.fps, 'сдвиг', s.shift); last = s.phase }
  if (s.phase === 'idle') { console.log(await p.evaluate(() => document.getElementById('problem').textContent)); break }
  if (s.phase === 'choosing' && !seen.has('o')) { seen.add('o'); await p.tap(`label:has(#song-${song})`); await p.tap(`label:has(#level-${level})`); await p.waitForTimeout(900); await shot('songs'); await p.tap('#go') }
  if (s.phase === 'syncing' && !seen.has('s')) { seen.add('s'); await p.waitForTimeout(600); await p.tap('#soundLate'); await p.tap('#soundLate'); await shot('sync'); await p.tap('#syncDone') }
  if (s.phase === 'calibrating' && !seen.has('c')) { seen.add('c'); await p.waitForTimeout(5000); await shot('cal') }
  if (s.phase === 'dancing' && !seen.has('d')) { seen.add('d'); await p.waitForTimeout(22000); await shot('dance') }
  if (s.phase === 'results') { await shot('res'); console.log(JSON.stringify({ ...s, lags: undefined })); await p.waitForTimeout(1500); await shot('res')
    await p.evaluate(() => { const i = document.querySelector('.name'); i.value = 'Саша'; i.dispatchEvent(new Event('change')) }); await shot('named'); await p.evaluate('window.__wide = true')
    await p.waitForFunction(() => __dance.state.phase !== 'results', null, { timeout: 15000 }).then(async () => console.log('руки в стороны: следующий танец', await p.evaluate(() => __dance.state.song)), () => console.log('жест НЕ сработал')); break }
  await p.waitForTimeout(250)
}
await b.close()
