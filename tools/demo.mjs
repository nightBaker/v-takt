// Демо-раунд без камеры: node tools/demo.mjs ширина высота метка [песня] [уровень] [full]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
const [w, h, tag, song = 'disco', level = 'medium', full] = [+process.argv[2], +process.argv[3], ...process.argv.slice(4)]
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
const p = await b.newPage({ viewport: { width: w, height: h } })
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()) })
await p.goto(process.env.URL ?? 'http://localhost:5199/'); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/${tag}-title.png` })
await p.click('#demo'); await p.click('label:has(#genre-all)'); await p.click(`label:has(#song-${song})`); await p.click(`label:has(#level-${level})`); await p.waitForFunction(() => __dance.previewing, null, { timeout: 30000 }); await p.waitForTimeout(1200); await p.screenshot({ path: `/tmp/${tag}-songs.png` })
await p.click('#go'); await p.waitForFunction((at) => __dance.state.phase === 'dancing' && __dance.songTime(performance.now()) > at, +process.env.AT || 12.2, { timeout: 60000 }); await p.screenshot({ path: `/tmp/${tag}-play.png` })
if (full) { await p.waitForFunction(() => __dance.state.phase === 'results', null, { timeout: 150000 }); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/${tag}-res.png` }); const s = await p.evaluate('__dance.state'); console.log(JSON.stringify({ ...s, lags: undefined })) }
await b.close()
