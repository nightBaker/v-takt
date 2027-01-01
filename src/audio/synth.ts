// Инструменты. Музыка синтезируется при запуске, поэтому ни записи, ни лицензии не нужны.

const RATE = 44100
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Инструменты одного короткого отрезка. */
class Segment {
  readonly ctx: OfflineAudioContext
  readonly out: GainNode
  readonly duck: GainNode
  private noise: AudioBuffer

  constructor(seconds: number) {
    this.ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE)
    const { ctx } = this
    this.out = ctx.createGain()
    this.out.connect(ctx.destination)
    this.duck = ctx.createGain()
    this.duck.connect(this.out)
    this.noise = ctx.createBuffer(1, RATE, RATE)
    const d = this.noise.getChannelData(0)
    let s = 7
    for (let i = 0; i < d.length; i++) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0
      d[i] = (s / 2147483648 - 1) * 0.9
    }
  }

  private env(t: number, peak: number, decay: number, attack = 0.002): GainNode {
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0008, t + attack + decay)
    return g
  }

  private burst(t: number, type: BiquadFilterType, freq: number, q: number, peak: number, decay: number, to: AudioNode = this.out) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    const f = this.ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    src.connect(f).connect(this.env(t, peak, decay)).connect(to)
    src.start(t, (t * 0.37) % 0.9)
    src.stop(t + decay + 0.05)
  }

  tone(t: number, freq: number, len: number, peak: number, type: OscillatorType, to: AudioNode, detune = 0) {
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    o.detune.value = detune
    o.connect(this.env(t, peak, len, 0.004)).connect(to)
    o.start(t)
    o.stop(t + len + 0.05)
  }

  kick(t: number, peak = 0.7) {
    const o = this.ctx.createOscillator()
    o.frequency.setValueAtTime(155, t)
    o.frequency.exponentialRampToValueAtTime(47, t + 0.09)
    o.connect(this.env(t, peak, 0.27)).connect(this.out)
    o.start(t)
    o.stop(t + 0.4)
    this.burst(t, 'highpass', 3000, 0.5, 0.12, 0.012)
    // Бас и аккорды уступают место бочке.
    this.duck.gain.setValueAtTime(0.35, t)
    this.duck.gain.linearRampToValueAtTime(1, t + 0.2)
  }
  clap(t: number, peak = 0.42) {
    for (const d of [0, 0.011, 0.023]) this.burst(t + d, 'bandpass', 1500, 0.9, peak, d === 0.023 ? 0.17 : 0.02)
  }
  hat(t: number, open = false, peak = 0.13) { this.burst(t, 'highpass', 8200, 0.7, peak, open ? 0.16 : 0.035) }
  crash(t: number) { this.burst(t, 'highpass', 4800, 0.4, 0.2, 1.5) }
  snare(t: number, peak: number) {
    this.burst(t, 'bandpass', 2300, 0.6, peak, 0.11)
    this.tone(t, 190, 0.08, peak * 0.6, 'triangle', this.out)
  }
  click(t: number, high: boolean) {
    this.tone(t, high ? 1320 : 880, 0.07, 0.5, 'triangle', this.out)
    this.burst(t, 'bandpass', high ? 2600 : 1900, 4, 0.3, 0.03)
  }
  bass(t: number, midi: number, len: number, peak = 0.34) {
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 5
    f.frequency.setValueAtTime(1100, t)
    f.frequency.exponentialRampToValueAtTime(190, t + len)
    f.connect(this.duck)
    this.tone(t, hz(midi), len, peak, 'sawtooth', f)
    this.tone(t, hz(midi), len, peak * 0.7, 'square', f, 6)
  }
  chord(t: number, notes: number[], len: number, peak: number) {
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 1.5
    f.frequency.setValueAtTime(3400, t)
    f.frequency.exponentialRampToValueAtTime(700, t + len)
    f.connect(this.duck)
    notes.forEach((n, i) => {
      const pan = this.ctx.createStereoPanner()
      pan.pan.value = (i / (notes.length - 1) - 0.5) * 1.1
      pan.connect(f)
      this.tone(t, hz(n), len, peak, 'sawtooth', pan, -7)
      this.tone(t, hz(n), len, peak, 'sawtooth', pan, 8)
    })
  }
  /** echo: через сколько секунд отзывается эхо. */
  lead(t: number, midi: number, len: number, peak: number, echo: number) {
    for (const [d, g, pan] of [[0, 1, 0], [echo, 0.32, -0.6], [echo * 2, 0.14, 0.6]] as const) {
      const p = this.ctx.createStereoPanner()
      p.pan.value = pan
      p.connect(this.out)
      this.tone(t + d, hz(midi), len, peak * g, 'square', p)
      this.tone(t + d, hz(midi + 12), len * 0.7, peak * g * 0.5, 'triangle', p, 5)
    }
  }
  /** Маримба: мягкий удар и быстро гаснущий обертон. */
  pluck(t: number, midi: number, len: number, peak: number, pan = 0) {
    const p = this.ctx.createStereoPanner()
    p.pan.value = pan
    p.connect(this.out)
    this.tone(t, hz(midi), len, peak, 'sine', p)
    this.tone(t, hz(midi + 24), len * 0.25, peak * 0.35, 'sine', p)
    this.tone(t, hz(midi), len * 0.5, peak * 0.3, 'triangle', p, 4)
  }
  conga(t: number, freq: number, peak: number) {
    const o = this.ctx.createOscillator()
    o.frequency.setValueAtTime(freq * 1.35, t)
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.04)
    o.connect(this.env(t, peak, 0.16)).connect(this.out)
    o.start(t)
    o.stop(t + 0.3)
    this.burst(t, 'bandpass', freq * 5, 2, peak * 0.4, 0.02)
  }
  shaker(t: number, peak: number) { this.burst(t, 'bandpass', 6200, 1.2, peak, 0.05) }
  pad(t: number, notes: number[], len: number, peak: number) {
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(500, t)
    f.frequency.linearRampToValueAtTime(2200, t + len)
    f.connect(this.duck)
    notes.forEach((n, i) => {
      for (const d of [-9, 9]) {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner()
        o.type = 'sawtooth'
        o.frequency.value = hz(n)
        o.detune.value = d
        p.pan.value = (i / Math.max(1, notes.length - 1) - 0.5) * (d > 0 ? 1.4 : -1.4)
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(peak, t + len * 0.3)
        g.gain.linearRampToValueAtTime(0, t + len)
        o.connect(g).connect(p).connect(f)
        o.start(t)
        o.stop(t + len + 0.02)
      }
    })
  }
  /** Короткая нота синтезатора без эха: из них собираются быстрые переборы. */
  blip(t: number, midi: number, len: number, peak: number, pan: number) {
    const f = this.ctx.createBiquadFilter(), p = this.ctx.createStereoPanner()
    f.type = 'lowpass'
    f.Q.value = 6
    f.frequency.setValueAtTime(4200, t)
    f.frequency.exponentialRampToValueAtTime(600, t + len)
    p.pan.value = pan
    f.connect(p).connect(this.duck)
    this.tone(t, hz(midi), len, peak, 'sawtooth', f)
  }
  /** Гитарный «чёс»: приглушённый аккорд в узкой полосе. */
  scratch(t: number, notes: number[], len: number, peak: number) {
    const f = this.ctx.createBiquadFilter(), p = this.ctx.createStereoPanner()
    f.type = 'bandpass'
    f.frequency.value = 1900
    f.Q.value = 0.8
    p.pan.value = 0.35
    f.connect(p).connect(this.out)
    notes.forEach((n, i) => this.tone(t + i * 0.004, hz(n + 12), len, peak, 'sawtooth', f, i * 3))
  }
  /** Глубокий бас с подъездом к ноте; обертоны слышны и на маленьком динамике телефона. */
  sub(t: number, midi: number, len: number, peak: number) {
    const o = this.ctx.createOscillator(), shape = this.ctx.createWaveShaper(), g = this.ctx.createGain()
    shape.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6))
    o.frequency.setValueAtTime(hz(midi) * 1.5, t)
    o.frequency.exponentialRampToValueAtTime(hz(midi), t + 0.05)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + 0.008)
    g.gain.setValueAtTime(peak, t + len * 0.6)
    g.gain.linearRampToValueAtTime(0, t + len)
    o.connect(shape).connect(g).connect(this.duck)
    o.start(t)
    o.stop(t + len + 0.02)
  }
  /** Электропианино: мягкий аккорд с лёгким звоном. */
  keys(t: number, notes: number[], len: number, peak: number) {
    notes.forEach((n, i) => {
      const p = this.ctx.createStereoPanner()
      p.pan.value = (i / Math.max(1, notes.length - 1) - 0.5) * 0.9
      p.connect(this.duck)
      this.tone(t + i * 0.007, hz(n), len, peak, 'sine', p)
      this.tone(t + i * 0.007, hz(n), len * 0.7, peak * 0.4, 'triangle', p, 6)
      this.tone(t + i * 0.007, hz(n + 24), len * 0.18, peak * 0.3, 'sine', p)
    })
  }
  /** Скретч: шум проезжает вверх и обратно. */
  rub(t: number, len: number, peak: number, up: boolean) {
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain()
    src.buffer = this.noise
    f.type = 'bandpass'
    f.Q.value = 5
    f.frequency.setValueAtTime(up ? 500 : 2600, t)
    f.frequency.exponentialRampToValueAtTime(up ? 2600 : 500, t + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + len * 0.25)
    g.gain.linearRampToValueAtTime(0, t + len)
    src.connect(f).connect(g).connect(this.out)
    src.start(t, 0.2)
    src.stop(t + len + 0.02)
  }
  brass(t: number, notes: number[], len: number, peak: number) {
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 1
    f.frequency.setValueAtTime(700, t)
    f.frequency.linearRampToValueAtTime(3600, t + 0.05)
    f.frequency.exponentialRampToValueAtTime(900, t + len)
    f.connect(this.out)
    for (const n of notes) for (const d of [-6, 6]) this.tone(t, hz(n), len, peak, 'sawtooth', f, d)
  }
}

const SLICE = 2
const TAIL = 2.4

type Instrument = 'kick' | 'clap' | 'hat' | 'crash' | 'snare' | 'click' | 'bass' | 'chord' | 'lead' | 'pluck' | 'conga' | 'shaker' | 'pad' | 'blip' | 'scratch' | 'brass' | 'sub' | 'keys' | 'rub'
type Tail<F> = F extends (t: number, ...rest: infer R) => void ? R : never

/** Песня считается короткими отрезками, которые потом складываются: так в десятки раз быстрее. */
export class Synth {
  private slices = new Map<number, ((s: Segment, t0: number) => void)[]>()
  constructor(private seconds: number, private loudness = 0.3) {}

  private later(t: number, run: (s: Segment, local: number) => void) {
    const n = Math.floor(t / SLICE)
    const list = this.slices.get(n) ?? []
    list.push((s, t0) => run(s, t - t0))
    this.slices.set(n, list)
  }

  /** Сыграть инструментом name в момент t. */
  play<K extends Instrument>(name: K, t: number, ...args: Tail<Segment[K]>) {
    this.later(t, (s, u) => (s[name] as (t: number, ...rest: unknown[]) => void)(u, ...args))
  }

  async render(): Promise<AudioBuffer> {
    const total = Math.ceil(this.seconds * RATE)
    const master = new OfflineAudioContext(2, total, RATE)
    const mix = master.createBuffer(2, total, RATE)
    const one = async ([n, runs]: [number, ((s: Segment, t0: number) => void)[]]) => {
      const seg = new Segment(SLICE + TAIL)
      for (const run of runs) run(seg, n * SLICE)
      const part = await seg.ctx.startRendering()
      const from = Math.round(n * SLICE * RATE)
      for (let c = 0; c < 2; c++) {
        const src = part.getChannelData(c), dst = mix.getChannelData(c)
        for (let i = 0; i < src.length && from + i < total; i++) dst[from + i]! += src[i]!
      }
    }
    // По несколько за раз, чтобы не занять всю память телефона.
    const queue = [...this.slices]
    while (queue.length) await Promise.all(queue.splice(0, 6).map(one))
    const src = master.createBufferSource()
    src.buffer = mix
    const comp = master.createDynamicsCompressor()
    comp.threshold.value = -18
    comp.ratio.value = 4
    comp.attack.value = 0.003
    comp.release.value = 0.12
    src.connect(comp).connect(master.destination)
    src.start()
    const b = await master.startRendering()
    // Все песни звучат одинаково громко; пики мягко скругляются.
    let sum = 0
    for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) sum += v * v
    const k = sum > 0 ? this.loudness / Math.sqrt(sum / (2 * b.length)) : 1
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i]! * k) * 0.93
    }
    return b
  }
}

