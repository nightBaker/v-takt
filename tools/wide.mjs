// Кнопка «Широкий угол» на поддельных телефонах: масштаб, отдельная камера, русские названия, камеры без сверхширокой.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const PHONES = {
  'масштаб 0,5': [{ id: 'a', label: 'Back Triple Camera', zoom: [0.5, 10] }, { id: 'f', label: 'Front Camera' }],
  'отдельная камера': [{ id: 'f', label: 'Front Camera' }, { id: 'a', label: 'Back Camera' }, { id: 'u', label: 'Back Ultra Wide Camera' }, { id: 't', label: 'Back Telephoto Camera' }],
  'русские названия': [{ id: 'a', label: 'Задняя камера' }, { id: 'u', label: 'Задняя сверхширокоугольная камера' }, { id: 'f', label: 'Передняя камера' }],
  'масштаб у другой': [{ id: 'a', label: 'camera2 0, facing back' }, { id: 'b', label: 'camera2 3, facing back', zoom: [0.6, 8] }, { id: 'f', label: 'camera2 1, facing front' }],
  'нет такой камеры': [{ id: 'a', label: 'camera2 0, facing back' }, { id: 'b', label: 'camera2 2, facing back' }, { id: 'f', label: 'camera2 1, facing front' }],
  'одна камера': [{ id: 'a', label: 'Back Camera' }],
}
const fake = (list) => {
  const md = MediaDevices.prototype; window.__open = 0
  md.enumerateDevices = async () => list.map((c) => ({ kind: 'videoinput', deviceId: c.id, label: c.label, groupId: '' }))
  md.getUserMedia = async ({ video }) => {
    const want = video.deviceId?.exact; const cam = want ? list.find((c) => c.id === want) : list.find((c) => !/front|передн/i.test(c.label))
    if (!cam) throw new DOMException('', 'OverconstrainedError'); if (window.__open > 0) throw new DOMException('', 'NotReadableError')
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; const g = cv.getContext('2d'); let zoom = 1, n = 0
    const timer = setInterval(() => { g.fillStyle = `hsl(${(n += 7) % 360} 40% 50%)`; g.fillRect(0, 0, 640, 360) }, 50)
    const s = cv.captureStream(20), t = s.getVideoTracks()[0], stop = t.stop.bind(t); window.__open++; let live = true
    Object.defineProperty(t, 'label', { value: cam.label })
    t.stop = () => { if (live) { live = false; window.__open--; clearInterval(timer) } stop() }
    t.getSettings = () => ({ deviceId: cam.id, width: 640, height: 360, ...(cam.zoom ? { zoom } : {}) })
    t.getCapabilities = () => (cam.zoom ? { zoom: { min: cam.zoom[0], max: cam.zoom[1] } } : {})
    t.applyConstraints = async (c) => { zoom = c.advanced?.[0]?.zoom ?? 1; window.__zoom = zoom }
    return s
  }
}
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
for (const [name, list] of Object.entries(PHONES)) {
  const c = await b.newContext({ viewport: { width: 844, height: 340 }, isMobile: true, hasTouch: true, userAgent: UA }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.addInitScript(fake, list); await p.addInitScript(() => localStorage.setItem('v-takt:shift', '0')); await p.goto('http://127.0.0.1:5300/?pose=cpu')
  const look = () => p.evaluate(() => ({ cam: __dance.state.camera, zoom: window.__zoom, button: document.getElementById('wide').hidden ? null : document.getElementById('wide').textContent, note: document.getElementById('setupText').textContent, open: window.__open }))
  const ready = async () => { await p.tap('#start'); await p.waitForFunction(() => __dance.state.phase === 'choosing' || __dance.state.phase === 'placing', null, { timeout: 40000 }); if (await p.evaluate(() => __dance.state.phase === 'choosing')) { await p.tap('#go'); await p.waitForFunction(() => __dance.state.phase === 'placing', null, { timeout: 60000 }) } await p.waitForTimeout(400) }
  await ready(); console.log(`\n${name}\n  сначала  `, JSON.stringify(await look()))
  if ((await look()).button) {
    await p.tap('#wide'); await p.waitForTimeout(900); const on = await look(); console.log('  нажали   ', JSON.stringify(on)); if (name.startsWith('масштаб 0')) await p.screenshot({ path: '/tmp/wide.png' })
    if (on.button === 'Обычный угол') {
      await p.reload(); await ready(); console.log('  снова    ', JSON.stringify(await look()))
      await p.tap('#wide'); await p.waitForTimeout(900); console.log('  обратно  ', JSON.stringify(await look()))
    }
  }
  await c.close()
}
await b.close()
