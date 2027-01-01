// Подмена камеры для проверки: два нарисованных человека танцуют под песню игры с заданным опозданием.
window.__bots = window.__bots ?? [{ delay: 0.15 }, { delay: 0.4 }]
window.__camLag = window.__camLag ?? 0.15 // общая задержка «камеры»
navigator.mediaDevices.getUserMedia = async () => {
  const [T, { Dancer }, C, R] = await Promise.all([import('/node_modules/.vite/deps/three.js').catch(() => import('/@id/three')), import('/src/view/dancerMesh.ts'), import('/src/dance/choreo.ts'), import('/src/dance/rig.ts')])
  const cv = document.createElement('canvas'); const W = 480, H = 270
  const r = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); r.setSize(W, H, false)
  const scene = new T.Scene(); scene.background = new T.Color('#b9b2a6')
  const cam = new T.PerspectiveCamera(42, 16 / 9, 0.1, 50); cam.position.set(0, 1, 3.3); cam.lookAt(0, 0.98, 0)
  scene.add(new T.AmbientLight('#fff', 1.7)); const d = new T.DirectionalLight('#fff', 1.6); d.position.set(1, 3, 4); scene.add(d)
  const look = (top, pants, skin, hair) => ({ skin, top, pants, shoes: '#eeeeee', sole: '#cccccc', hair, glove: skin, shades: '#3a2a22' })
  const people = [new Dancer(look('#3b6ea5', '#30323a', '#d9a27e', '#3a2416')), new Dancer(look('#5e7d4f', '#51463c', '#8d5a3c', '#15100e'))].slice(0, window.__bots.length)
  people.forEach((p, i) => { scene.add(p.group); p.group.position.x = window.__bots.length === 1 ? 0 : i ? -0.95 : 0.95; p.group.scale.setScalar(i ? 0.88 : 0.98) })
  const draw = () => {
    const g = window.__dance, k = g.state.dance
    people.forEach((p, i) => {
      const b = window.__bots[i], now = k === 'dance' ? g.dance : C.CALIBRATION, beat = (g.songTime(performance.now()) - window.__camLag - (k === 'dance' ? b.delay : 0)) / now.beat
      const pose = window.__wide ? { ...C.STAND, armL: { ua: [90, 0], fa: [90, 0] }, armR: { ua: [90, 0], fa: [90, 0] } } : window.__handsUp ? { ...C.STAND, armL: { ua: [165, 0], fa: [172, 0] }, armR: { ua: [165, 0], fa: [172, 0] } }
        : k === 'dance' || k === 'calibration' ? C.poseAt(now, beat) : C.STAND
      p.pose(R.mirrorPose(b.idle && k === 'dance' ? C.STAND : pose))
    })
    r.render(scene, cam)
  }
  draw(); setInterval(draw, 45)
  return cv.captureStream(22)
}
