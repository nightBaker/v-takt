// Снимки экранов на разных языках и поиск надписей, которые не влезли: node tools/lang.mjs папка ширина высота [языки через запятую] [play]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const [dir, w, h, langs, play] = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const small = Math.min(w, h) < 500
const c = await b.newContext({ viewport: { width: +w, height: +h }, ...(small ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile' } : {}) })
const p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message))
const tight = () => p.evaluate(() => [...document.querySelectorAll('#app *')].filter((e) => e.clientWidth && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)
  && !e.closest('#fall, #target, svg') && e.tagName !== 'CANVAS' && !['INPUT', 'EM'].includes(e.tagName)).map((e) => `${e.id || e.className || e.tagName}: ${e.textContent.trim().slice(0, 40)}`))
for (const lang of (langs || 'en,zh,hi,es,ar,fr,bn,pt,ru,ur,id,de,ja,ko,tr,kk').split(',')) {
  const shot = async (n) => { await p.screenshot({ path: `${dir}/${lang}-${n}.png` }); const bad = await tight(); if (bad.length) console.log(lang, n, bad.join(' | ')) }
  await p.goto(`${process.env.URL ?? 'http://localhost:5199/'}?lang=${lang}`); await p.waitForFunction(() => window.__dance); await p.waitForTimeout(500); await shot('title')
  await p.click('#demo'); await p.waitForTimeout(500); await shot('songs')
  await p.evaluate(() => { const g = __dance; g.phase = 'placing'; g.show('setup'); document.getElementById('spot0').textContent = document.getElementById('player0').querySelector('h2').textContent; for (const id of ['wide', 'nextCamera', 'openSync', 'armsOnly']) document.getElementById(id).hidden = false; g.phase = 'choosing' }); await shot('setup')
  await p.evaluate(() => __dance.show('sync')); await shot('sync')
  if (!play) continue
  await p.evaluate(() => __dance.show('songs')); await p.click('#go')
  await p.waitForFunction(() => __dance.state.phase === 'dancing' && __dance.songTime(performance.now()) > 11, null, { timeout: 60000 }); await shot('play')
  await p.evaluate(() => __dance.finish()); await p.waitForTimeout(400); await shot('results')
}
await b.close()
