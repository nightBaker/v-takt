// node tools/similar.mjs список.json   где список: [{ "rec": "позы.json", "from": 1, "to": 9, "move": "Раннинг мэн", "player": 0 }]
import { createServer } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
const { ours, seriesOf, compare, limbReport, periodOf, pairs, people } = await v.ssrLoadModule('/tools/similar.ts')
const all = ours(), pct = (x) => Math.round(x * 100)
for (const { rec, from, to, move, player = 0, detail, save, friend } of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {
  const s = seriesOf(JSON.parse(readFileSync(rec, 'utf8')), player)
  const period = periodOf(s, from, to), list = all.map((o) => compare(o, s, from, to, period)).sort((a, b) => b.score - a.score)
  const at = list.findIndex((m) => m.name === move), m = list[at], mid = list[list.length >> 1]
  console.log(`${move}: ${m ? pct(m.score) : '?'}%, место ${at + 1} из ${list.length}, обычное чужое движение ${pct(mid.score)}%, период ${period.toFixed(2)} c, круг ${m?.cycle.toFixed(2)} c (у нас ${m?.oursCycle.toFixed(2)}), поворот ${m?.yaw}${m?.flip ? ' зеркально' : ''}; лучшие: ${list.slice(0, 4).map((x) => `${x.name} ${pct(x.score)}`).join(', ')}`)
  if (friend) console.log(`  два живых танцора между собой: ${pct(people(s, seriesOf(JSON.parse(readFileSync(friend, 'utf8')), player), from, to))}%, обратно ${pct(people(seriesOf(JSON.parse(readFileSync(friend, 'utf8')), player), s, from, to))}%`)
  if (save && m) writeFileSync(save, JSON.stringify({ move, match: m, period, place: at + 1, other: mid.score, top: list.slice(0, 3), limbs: limbReport(all.find((o) => o.name === move), s, from, to, m), pairs: pairs(all.find((o) => o.name === move), from, m) }))
  if (detail && m) console.table(Object.fromEntries(Object.entries(limbReport(all.find((o) => o.name === move), s, from, to, m)).map(([k, r]) => [k, { видно: pct(r.seen), ошибка: Math.round(r.off), 'размах живой': Math.round(r.live), 'размах наш': Math.round(r.ours) }])))
}
await v.close()
