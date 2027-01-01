// Собранная игра на «телефоне» с тремя камерами: переключение, отказ в доступе, восстановление после падения.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
const go = async (args, f) => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: [...gl, ...args] }); const c = await b.newContext({ viewport: { width: 844, height: 340 }, isMobile: true, hasTouch: true, userAgent: UA }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://127.0.0.1:5300/?pose=cpu'); await f(p); await b.close() }
const st = (p) => p.evaluate(() => __dance.state)
await go(['--use-fake-device-for-media-stream=device-count=3', '--use-fake-ui-for-media-stream'], async (p) => {
  await p.evaluate(() => localStorage.setItem('v-takt:shift', '0')); await p.tap('#start'); await p.waitForFunction(() => __dance.state.phase === 'choosing', null, { timeout: 30000 }); await p.tap('#go'); await p.waitForFunction(() => __dance.state.phase === 'placing', null, { timeout: 30000 }); await p.waitForTimeout(600)
  for (let i = 0; i < 4; i++) { const s = await st(p); console.log(s.camera, 'кадры идут:', s.fps > 0, 'видео на странице:', await p.evaluate(() => document.querySelectorAll('video').length)); await p.tap('#nextCamera'); await p.waitForTimeout(1500) }
  await p.screenshot({ path: '/tmp/cams.png' }); await p.tap('#cancel'); console.log('после выхода:', await p.evaluate(() => [document.querySelectorAll('video').length, localStorage.getItem('v-takt:running')].join(' ')))
  await p.addInitScript(() => localStorage.setItem('v-takt:running', '1')); await p.reload(); await p.waitForTimeout(500); console.log('после падения:', await p.evaluate(() => document.getElementById('problem').textContent + ' ' + __dance.startLevel))
})
await go(['--use-fake-device-for-media-stream', '--deny-permission-prompts'], async (p) => { await p.tap('#start'); await p.waitForTimeout(1500); console.log('отказ:', await p.evaluate(() => document.getElementById('problem').textContent)); await p.screenshot({ path: '/tmp/denied.png' }) })
