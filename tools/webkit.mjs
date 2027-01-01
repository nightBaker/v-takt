// Проверка в движке WebKit (основа Safari). Это не iPhone, но ошибки совместимости видны.
import { spawn } from 'node:child_process'; import { writeFileSync } from 'node:fs'
const url = process.argv[2] ?? 'http://localhost:5199/', secs = +(process.argv[3] ?? 40)
const env = { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', no_proxy: 'localhost,127.0.0.1', DISPLAY: ':97' }
const x = spawn('Xvfb', [':97', '-screen', '0', '900x500x24', '+extension', 'GLX'], { stdio: 'ignore' }); const d = spawn('WebKitWebDriver', ['--port=4477'], { env, stdio: 'ignore' })
const end = () => { d.kill(); x.kill(); process.exit() }
const call = async (m, path, body) => { const r = await fetch('http://127.0.0.1:4477' + path, { method: m, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json(); if (j.value?.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value }
await new Promise((r) => setTimeout(r, 1500))
try {
  const s = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })
  const S = '/session/' + s.sessionId, run = (script, args = []) => call('POST', S + '/execute/sync', { script, args })
  const shot = async (n) => writeFileSync(`/tmp/wk-${n}.png`, Buffer.from(await call('GET', S + '/screenshot'), 'base64'))
  await call('POST', S + '/url', { url }); await new Promise((r) => setTimeout(r, 2500))
  console.log(await run(`return [navigator.userAgent, !!window.__dance, 'rvfc', 'requestVideoFrameCallback' in HTMLVideoElement.prototype, 'offscreen', typeof OffscreenCanvas, 'mediaDevices', !!navigator.mediaDevices, document.getElementById('problem').textContent].join(' | ')`)); await shot('title')
  await run(`window.__err=[]; addEventListener('error',e=>__err.push(e.message)); addEventListener('unhandledrejection',e=>__err.push(String(e.reason)));
    const img=new Image(); img.src='./models/selftest.jpg'; const c=document.createElement('canvas'); c.width=640;c.height=360; const g=c.getContext('2d');
    setInterval(()=>{g.fillStyle='#b9b2a6';g.fillRect(0,0,640,360); const k=1+Math.random()*.001; g.drawImage(img,60,0,270*k,360); g.drawImage(img,320,0,270*k,360)},50);
    if(!navigator.mediaDevices) Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>[]}});
    window.__cs=typeof c.captureStream; MediaDevices.prototype.getUserMedia=async()=>{try{return c.captureStream(20)}catch(e){__err.push('cs '+e);throw e}}`); console.log('captureStream', await run('return __cs'), await run('return String(MediaDevices.prototype.getUserMedia).slice(0,40)'))
  const el = await call('POST', S + '/element', { using: 'css selector', value: process.argv[4] ?? '#start' }); await call('POST', `${S}/element/${Object.values(el)[0]}/click`, {})
  const t0 = Date.now(); let last = ''
  while (Date.now() - t0 < secs * 1000) {
    const v = await run(`const s=__dance.state; return {k:s.phase+' '+s.level, fps:s.fps, song:__dance.songTime(performance.now()), p:document.getElementById('problem').textContent, e:__err, sum:s.summaries.map(x=>[x.accuracy,x.timing,x.lag])}`)
    if (v.k !== last) { console.log(((Date.now() - t0) / 1000).toFixed(1), JSON.stringify(v)); last = v.k; await shot(v.k.split(' ')[0]) }
    if (v.k.startsWith('idle') || v.k.startsWith('results')) break
    await new Promise((r) => setTimeout(r, 1000))
  }
  console.log('в конце', JSON.stringify(await run(`return [__dance.state.phase, __dance.state.fps, __dance.songTime(performance.now()), __err]`))); await shot('last')
} catch (e) { console.log('СБОЙ', e.message) } finally { end() }
