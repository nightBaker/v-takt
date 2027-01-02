// Ход игры: заставка, выбор танца, расстановка перед камерой, калибровка, танец, итог.
import { CALIBRATION, STAND, poseAt, repeatAt, type Dance, type Level } from './dance/choreo'
import type { PoseSpec } from './dance/rig'
import { GENRES, LEVELS, SONGS, type Genre, type Song } from './dance/songs'
import { fillScreen, isApple, isHandheld, keepAwake, saved } from './device'
import { SongPlayer } from './audio/player'
import { COUNT_IN_BEATS, renderCalibration, renderFanfare, renderSong, type Track } from './audio/music'
import { BotSource } from './pose/bots'
import { CameraError, CameraSource, type CameraProblem, type Facing } from './pose/camera'
import { armsWide, handsUp, placement, Reader, type Body, type Placement } from './pose/landmarks'
import type { PoseSource } from './pose/source'
import { NAME_LIMIT, Records, type Entry } from './records'
import { calibrate } from './score/calibrate'
import { referenceOf, type LimbFrame } from './score/limbs'
import { liveMatch, moveReadyAt, scoreMove, summarize, winner, type BodyMode, type MoveScore, type Summary } from './score/score'
import { LimbSeries } from './score/series'
import { ceiling, tally } from './score/streak'
import { Cards } from './view/cards'
import { drawMirror, PLAYER_COLOR } from './view/mirror'
import { angleAt } from './view/angle'
import { Stage } from './view/stage'

type Screen = 'title' | 'songs' | 'setup' | 'sync' | 'play' | 'results'
type Phase = 'idle' | 'choosing' | 'loading' | 'syncing' | 'placing' | 'calibrating' | 'pause' | 'dancing' | 'results'

/** Если задержку измерить не удалось, берём обычную для веб-камеры. */
const DEFAULT_DELAY = 0.08
const READY_HOLD = 1500
const ARMS_ONLY_AFTER = 9000
/** Дольше этого подбор модели игроков не задерживает. */
const SETTLE_LIMIT = 12000
const GESTURE_HOLD = 2000
/** Шаг и предел ручной подстройки картинки под звук, секунды. */
const SHIFT_STEP = 0.04
const SHIFT_LIMIT = 0.8
/** Если музыка кончилась, а движения ещё не досчитаны, ждём не дольше этого. */
const TAIL_LIMIT = 4000
/** Музыка для просмотра танца готовится не сразу: вдруг игрок ещё листает. */
const PREVIEW_WAIT = 250
/** С этих длин серии игрок получает салют. */
const MILESTONES = [3, 6, 10, 15]

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

const PROBLEMS: Record<CameraProblem, string> = {
  denied: isApple ? 'Камера не открылась. В приложении Claude она недоступна: скопируйте ссылку на игру, вставьте её в Safari и войдите там в Claude. Если вы уже в Safari, разрешите этому сайту камеру. Страница после этого перезагрузится, и «Танцевать» нужно нажать ещё раз.' : 'Нет доступа к камере. Разрешите её для этой страницы в браузере и нажмите «Танцевать» ещё раз. Если вопрос о доступе не появляется, откройте игру в Chrome или Edge на компьютере.',
  missing: 'Камера не найдена. Подключите веб-камеру и попробуйте ещё раз. Пока можно посмотреть демо.',
  busy: 'Камеру занимает другая программа. Закройте её и попробуйте ещё раз.',
  unsupported: 'Этот браузер не даёт странице камеру. Откройте игру в свежем Chrome, Edge, Firefox или Safari.',
}

interface Slot {
  reader: Reader
  series: LimbSeries
  body: Body | null
  limbs: LimbFrame | null
  seenAt: number
  place: Placement
  scores: MoveScore[]
  live: number
}

export class Game {
  private stage = new Stage($<HTMLCanvasElement>('scene'))
  private labelled = ''
  private cards = new Cards($<HTMLCanvasElement>('cards'))
  private song: SongPlayer | null = null
  private ticks: Promise<Track> | null = null
  private fanfare: Promise<Track> | null = null
  private music: { id: string; track: Promise<Track> } | null = null
  /** Модель распознавания загружается, пока игроки выбирают танец. */
  private camReady: Promise<void> = Promise.resolve()
  private pick: Song = SONGS.find((x) => x.id === saved.get('song')) ?? SONGS[0]!
  private level: Level = (['easy', 'medium', 'hard'] as const).find((x) => x === saved.get('level')) ?? 'medium'
  /** Какие танцы показывает список. Сначала категория выбранного танца: тогда кнопка «Поехали» видна без прокрутки. */
  private genre: Genre | 'all' = ([...Object.keys(GENRES), 'all'] as (Genre | 'all')[]).find((x) => x === saved.get('genre')) ?? this.pick.genre
  /** Идёт ли просмотр под музыку. */
  private previewing = false
  private records = new Records()
  private mine: (Entry | null)[] = []
  private source: PoseSource | null = null
  private phase: Phase = 'idle'
  private players = 2
  private slots: Slot[] = []
  private mode: BodyMode = 'full'
  private delay: number | null = null
  private delayMeasured = false
  private delayLevel = ''
  private calibrationTries = 0
  private demo = false
  private since = 0
  private readySince = 0
  private gestureSince = 0
  private run = 0
  private size = ''
  private lowFps = false
  private summaries: Summary[] = []
  /** Экран телефона повторяется на телевизоре, снимает задняя камера. */
  private tv = false
  /** На сколько картинка опережает расчётный звук, секунды. */
  private shift = Number(saved.get('shift') ?? 0) || 0
  private songOverAt = 0
  private startLevel = isHandheld ? 1 : 0
  private frames: number[] = []

  constructor() {
    $('start').onclick = () => void this.begin(false)
    $('demo').onclick = () => void this.begin(true)
    $('go').onclick = () => void this.toDance()
    $('songsBack').onclick = () => this.toTitle()
    $('other').onclick = () => this.toSongs()
    $('cancel').onclick = $('exit').onclick = $('finish').onclick = () => this.toTitle()
    $('again').onclick = () => this.replay()
    $('recalibrate').onclick = () => { this.calibrationTries = 0; this.startCalibration() }
    $('nextCamera').onclick = () => {
      const cam = this.source
      if (cam instanceof CameraSource) { this.readySince = 0; void cam.nextCamera().then(() => this.showLens(cam)) }
    }
    $('wide').onclick = () => void this.toggleWide()
    $('openSync').onclick = () => this.toSync()
    $('soundLate').onclick = () => this.setShift(this.shift - SHIFT_STEP)
    $('soundEarly').onclick = () => this.setShift(this.shift + SHIFT_STEP)
    $('syncDone').onclick = () => { saved.set('shift', this.shift.toFixed(2)); this.delay = null; this.toPlacing() }
    $('armsOnly').onclick = () => { this.mode = 'upper'; this.afterPlacing() }
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.phase !== 'idle') this.toTitle() })
    document.addEventListener('visibilitychange', () => {
      // В скрытой вкладке браузер останавливает кадры, честного счёта не будет.
      if (document.hidden && (this.phase === 'dancing' || this.phase === 'calibrating')) this.toPlacing('Танец прервался, потому что вкладка была скрыта.')
    })
    $('cams').hidden = !isHandheld
    for (const [name, key] of [['players', 'players'], ['camera', 'camera']] as const) {
      const old = saved.get(key)
      document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`).forEach((el) => {
        if (old !== null) el.checked = el.value === old
        el.onchange = () => { saved.set(key, el.value); this.showHelp() }
      })
    }
    this.listGenres()
    this.listSongs()
    this.records.onChange = () => { this.showBest(); if (this.phase === 'results') this.drawRecords() }
    this.stage.dress(this.pick.theme)
    this.showNames()
    this.showHelp()
    this.watchCrash()
    requestAnimationFrame((t) => this.frame(t))
  }

  private showHelp() { $('tvHelp').hidden = !isHandheld || !$<HTMLInputElement>('camBack').checked }

  /** Телефон закрывает страницу без предупреждения, если не хватило памяти. Тогда в следующий раз берём модель полегче. */
  private watchCrash() {
    const level = saved.get('running')
    if (level !== null) {
      this.startLevel = Number(level) + 1
      this.problem('В прошлый раз страница закрылась посреди игры. Похоже, устройству не хватило памяти, поэтому теперь распознавание будет легче.')
    }
    const mark = () => saved.set('running', !document.hidden && this.source instanceof CameraSource ? String(this.source.levelIndex) : null)
    window.addEventListener('pagehide', () => saved.set('running', null))
    document.addEventListener('visibilitychange', mark)
    setInterval(() => { if (this.source instanceof CameraSource) mark() }, 3000)
    saved.set('running', null)
  }

  /** Выбранный танец. */
  get dance(): Dance { return this.pick.dances[this.level] }
  private get reference() { return referenceOf(this.dance) }

  // ---------- выбор танца ----------
  private get shown(): readonly Song[] { return this.genre === 'all' ? SONGS : SONGS.filter((x) => x.genre === this.genre) }
  private listGenres() {
    // Танец мог остаться из другой категории, если список раньше не сохранился.
    if (!this.shown.includes(this.pick)) this.genre = this.pick.genre
    $('genres').replaceChildren(...[...Object.entries(GENRES), ['all', 'Все'] as const].map(([id, name]) => {
      const label = document.createElement('label'), input = document.createElement('input'), chip = document.createElement('span')
      Object.assign(input, { type: 'radio', name: 'genre', value: id, id: `genre-${id}`, checked: id === this.genre })
      chip.textContent = name
      input.onchange = () => this.filter(id as Genre | 'all')
      label.append(input, chip)
      return label
    }))
  }
  /** Если выбранный танец не из этой категории, выбирается её первый. */
  private filter(genre: Genre | 'all') {
    this.genre = genre
    saved.set('genre', genre)
    const song = this.shown.includes(this.pick) ? this.pick : this.shown[0]!
    this.listSongs()
    this.choose(song, this.level)
  }
  private listSongs() {
    $('songList').replaceChildren(...this.shown.map((song) => {
      const label = document.createElement('label'), input = document.createElement('input'), card = document.createElement('span')
      Object.assign(input, { type: 'radio', name: 'song', value: song.id, id: `song-${song.id}`, checked: song === this.pick })
      card.style.setProperty('--back', song.theme.back)
      card.style.setProperty('--ink', song.theme.ink)
      const [name, meta, best] = ['b', 'small', 'em'].map((tag) => document.createElement(tag)) as [HTMLElement, HTMLElement, HTMLElement]
      name.textContent = song.name
      meta.textContent = song.style
      best.id = `best-${song.id}`
      card.append(name, meta, best)
      label.append(input, card)
      input.onchange = () => this.choose(song, this.level)
      return label
    }))
    document.querySelectorAll<HTMLInputElement>('input[name=level]').forEach((el) => {
      el.checked = el.value === this.level
      el.onchange = () => this.choose(this.pick, el.value as Level)
    })
    this.showBest()
    this.showCredit()
  }
  /** Автора трека нужно назвать по лицензии. */
  private showCredit() {
    const { track } = this.pick
    $('credit').replaceChildren(...(track ? [
      'Музыка: ', link(`«${track.title}»`, track.source), `, ${track.artist}, `, track.license === 'CC0' ? link('CC0', 'https://creativecommons.org/publicdomain/zero/1.0/')
        : link(`CC BY ${track.license.replace('/fr', ' FR')}`, `https://creativecommons.org/licenses/by/${track.license}/`), '. Звучит отрезок со счётом в начале.',
    ] : ['Музыка написана для этой игры.']))
  }
  private showBest() {
    for (const song of this.shown) {
      const best = this.records.top(song.dances[this.level].id, 1)[0]
      $(`best-${song.id}`).textContent = best ? `Рекорд ${best.points}, ${best.name}` : 'Рекорда пока нет'
    }
  }
  private choose(song: Song, level: Level) {
    const changed = song !== this.pick
    this.pick = song
    this.level = level
    saved.set('song', song.id)
    saved.set('level', level)
    $<HTMLInputElement>(`song-${song.id}`).checked = true
    $<HTMLInputElement>(`level-${level}`).checked = true
    this.stage.dress(song.theme)
    this.showBest()
    this.showCredit()
    if (this.phase === 'choosing' && changed) this.preview()
  }
  /** Танцор показывает выбранный танец под его музыку. */
  private preview() {
    this.song?.stop()
    this.previewing = false
    const { pick, run } = this
    const here = () => this.run === run && this.pick === pick
    setTimeout(() => {
      if (!here()) return
      this.trackOf(pick).then((track) => {
        const loop = () => { if (here()) { void this.song!.resume(); this.song!.play(track, loop); this.previewing = true } }
        loop()
      }, () => { /* без музыки танец всё равно виден */ })
    }, PREVIEW_WAIT)
  }
  /** Готовая запись хранится только для одной песни: они занимают много памяти. */
  private trackOf(song: Song): Promise<Track> {
    if (this.music?.id !== song.id) {
      const track = renderSong(song)
      this.music = { id: song.id, track }
      track.catch(() => { if (this.music?.track === track) this.music = null })
    }
    return this.music!.track
  }

  // ---------- имена ----------
  private nameOf(i: number) { return saved.get(`name${i}`) || `Игрок ${i + 1}` }
  private showNames() { for (const i of [0, 1]) $(`player${i}`).querySelector('h2')!.textContent = this.nameOf(i) }

  /** Для проверки: сколько сейчас на часах песни. */
  songTime(perf: number) { return this.song?.songTime(perf) ?? 0 }
  /** Время, по которому рисуется картинка: с поправкой на расхождение звука и изображения на телевизоре. */
  private seenTime(perf: number) { return this.songTime(perf) + (this.tv ? this.shift : 0) }
  get state() {
    return {
      phase: this.phase, delay: this.delay, measured: this.delayMeasured, mode: this.mode, shift: this.shift, tv: this.tv, camera: this.source instanceof CameraSource ? this.source.lens : null, fps: this.source?.fps ?? 0,
      level: this.source instanceof CameraSource ? this.source.levelName : null,
      summaries: this.summaries, lags: this.slots.map((s) => s.scores.map((m) => m.lag)), dance: this.danceNow(performance.now()).kind, song: this.dance.id,
    }
  }

  // ---------- переходы ----------
  private show(screen: Screen) {
    document.body.dataset.screen = screen
    document.body.classList.toggle('solo', this.players === 1)
  }
  private go(phase: Phase) {
    this.phase = phase
    this.since = performance.now()
    this.run++
    this.call('')
    this.previewing = false
    this.label(null)
  }
  private call(text: string, words = false) {
    const el = $('call')
    if (el.textContent !== text) el.textContent = text
    el.classList.toggle('words', words)
  }

  private problem(text: string | null) {
    const el = $('problem')
    el.hidden = text === null
    el.textContent = text ?? ''
    if (text) el.scrollIntoView({ block: 'nearest' })
  }

  private async begin(demo: boolean) {
    if (this.phase !== 'idle') return
    this.problem(null)
    this.demo = demo
    this.players = demo ? 2 : Number(document.querySelector<HTMLInputElement>('input[name=players]:checked')?.value ?? 2)
    this.slots = Array.from({ length: this.players }, () => ({
      reader: new Reader(), series: new LimbSeries(), body: null, limbs: null, seenAt: 0, place: 'missing' as Placement, scores: [], live: 0,
    }))
    this.mode = 'full'
    this.delay = null
    this.calibrationTries = 0
    const facing: Facing = isHandheld && $<HTMLInputElement>('camBack').checked ? 'environment' : 'user'
    this.tv = !demo && facing === 'environment'
    document.body.classList.toggle('tv', this.tv)
    this.go('loading')
    fillScreen(true)
    void keepAwake(true)
    const run = this.run
    // Звук и камеру браузер разрешает только в ответ на нажатие, поэтому они идут первыми.
    this.song ??= new SongPlayer()
    void this.song.resume()
    if (demo) { this.toSongs(); return }
    try {
      const cam = await CameraSource.open(this.players, facing, this.startLevel)
      if (this.run !== run) { cam.stop(); return }
      cam.onLost = () => { this.toTitle(); this.problem('Камера отключилась. Закройте программы, которые могли её занять, и начните заново.') }
      this.attach(cam)
      cam.paused = true
      for (const id of ['wide', 'nextCamera', 'openSync']) $(id).hidden = true
      // Если в прошлый раз играли на широком угле, он включается сам.
      if (this.tv && saved.get('wide')) await cam.setWide(true)
      if (this.run !== run) return
      this.camReady = cam.load((p) => { $<HTMLProgressElement>('loading').value = p })
      this.camReady.catch(() => { /* о сбое скажет toDance */ })
      void cam.canSwitch().then((yes) => { $('nextCamera').hidden = !yes })
      this.showLens(cam)
      if (isHandheld) void cam.canWiden().then((yes) => { $('wide').hidden = !yes })
      this.toSongs()
    } catch (e) {
      if (this.run !== run) return
      this.failed(e)
    }
  }
  private failed(e: unknown) {
    this.toTitle()
    this.problem(e instanceof CameraError ? PROBLEMS[e.problem]
      : 'Не получилось запустить игру. Обновите страницу и попробуйте ещё раз. ' + (e instanceof Error ? `Причина: ${e.message}` : ''))
  }

  private toSongs() {
    this.song?.stop()
    if (this.source instanceof CameraSource) this.source.paused = true
    else this.dropSource()
    this.go('choosing')
    $('go').textContent = this.demo ? 'Смотреть' : 'Поехали'
    this.showBest()
    this.show('songs')
    this.preview()
  }

  /** Танец выбран: дождаться музыки и распознавания, потом расставить игроков. */
  private async toDance(): Promise<void> {
    this.song?.stop()
    this.go('loading')
    const { run, source } = this
    try {
      if (this.demo) {
        this.dropSource()
        this.attach(new BotSource((t) => this.poseNow(t)))
        $('go').textContent = 'Готовлю музыку'
        await this.trackOf(this.pick)
        if (this.run !== run) return
        this.delay = 0
        this.delayMeasured = true
        this.startDance()
        return
      }
      if (!(source instanceof CameraSource)) return
      source.paused = false
      this.show('setup')
      $('loading').hidden = false
      $('armsOnly').hidden = true
      $('setupText').textContent = 'Загружаю распознавание движений. Пока отойдите от камеры примерно на 3 метра.'
      this.ticks ??= renderCalibration()
      this.ticks.catch(() => { this.ticks = null })
      await Promise.all([this.camReady, this.trackOf(this.pick), this.ticks])
      if (this.run !== run) return
      $('openSync').hidden = !this.tv
      if (this.tv && saved.get('shift') === null) this.toSync()
      else this.toPlacing()
    } catch (e) {
      if (this.run === run) this.failed(e)
    }
  }

  private dropSource() {
    this.source?.stop()
    this.source = null
  }

  private showLens(cam: CameraSource) {
    $('wide').textContent = cam.wide ? 'Обычный угол' : 'Широкий угол'
  }
  private async toggleWide() {
    const cam = this.source
    if (!(cam instanceof CameraSource)) return
    const button = $<HTMLButtonElement>('wide')
    this.readySince = 0
    button.disabled = true
    const on = !cam.wide
    const done = await cam.setWide(on)
    button.disabled = false
    if (this.source !== cam) return
    if (done) { if (this.tv) saved.set('wide', on ? '1' : null) }
    else { button.hidden = true; $('setupText').dataset.note = 'Браузер не даёт игре сверхширокую камеру этого телефона.' }
    this.showLens(cam)
  }

  private attach(source: PoseSource) {
    this.source = source
    source.onBody = (i, perfMs, body) => {
      const s = this.slots[i]
      if (!s) return
      s.body = body
      s.limbs = body ? s.reader.limbs(body) : null
      if (body) s.seenAt = perfMs
      s.place = placement(body, source.aspect)
      if (s.limbs && (this.phase === 'dancing' || this.phase === 'calibrating')) s.series.push(this.song!.songTime(perfMs), s.limbs)
    }
  }

  private toTitle() {
    this.song?.stop()
    this.dropSource()
    saved.set('running', null)
    void keepAwake(false)
    fillScreen(false)
    this.go('idle')
    this.show('title')
  }

  /** Кольцо и удары: телевизор может показывать картинку и звук с разным опозданием. */
  private toSync() {
    this.go('syncing')
    this.setShift(this.shift)
    this.show('sync')
    const run = this.run
    void this.ticks!.then((track) => {
      const loop = () => { if (this.run === run) { void this.song!.resume(); this.song!.play(track, loop) } }
      loop()
    })
  }
  private setShift(v: number) {
    this.shift = Math.max(-SHIFT_LIMIT, Math.min(SHIFT_LIMIT, Math.round(v / SHIFT_STEP) * SHIFT_STEP))
    const ms = Math.round(this.shift * 1000)
    $('shift').textContent = ms === 0 ? '0 мс' : `картинка ${ms > 0 ? 'раньше' : 'позже'} на ${Math.abs(ms)} мс`
  }
  private soundLost() {
    this.toTitle()
    this.song?.close()
    this.song = null
    this.problem('Звук прервался. Так бывает, когда он переключается на телевизор или приходит звонок. Нажмите «Танцевать» ещё раз.')
  }

  private toPlacing(note = '') {
    this.song?.stop()
    this.go('placing')
    this.readySince = 0
    $('loading').hidden = true
    $('armsOnly').hidden = true
    $('setupText').dataset.note = note
    this.show('setup')
  }

  private get lens() { return this.source instanceof CameraSource ? `${this.source.levelName}, ${this.source.lens}` : '' }

  private afterPlacing() {
    // Другая модель распознавания и другая камера запаздывают иначе, старая поправка уже не годится.
    if (this.delayLevel !== this.lens) { this.delay = null; this.calibrationTries = 0 }
    if (this.delay === null) this.startCalibration()
    else this.startDance()
  }

  private clearRun() {
    this.slots.forEach((s, i) => {
      s.series.clear()
      s.scores = []
      s.live = 0
      this.setPoints(i)
      $(`player${i}`).querySelector('.verdict')!.classList.remove('on')
    })
  }

  private startCalibration() {
    this.go('calibrating')
    this.clearRun()
    this.show('play')
    const run = this.run
    void this.ticks!.then((track) => {
      if (this.run !== run) return
      void this.song!.resume()
      // Последний повтор при большой задержке приходит уже после конца записи.
      this.song!.play(track, () => setTimeout(() => { if (this.run === run) this.endCalibration() }, 400))
    })
  }

  private endCalibration() {
    const c = calibrate(this.slots.map((s) => s.series))
    this.calibrationTries++
    this.delayLevel = this.lens
    this.go('pause')
    const run = this.run
    const later = (ms: number, f: () => void) => setTimeout(() => { if (this.run === run) f() }, ms)
    if (c.ok) {
      this.delay = c.delay
      this.delayMeasured = true
      this.call(`Задержка ${Math.round(c.delay * 1000)} мс.\nУчту её в счёте. Танцуем!`, true)
      later(2600, () => this.startDance())
    } else if (this.calibrationTries < 2) {
      this.call('Не поймал ритм. Ещё раз: руки вверх на высокий звук, вниз на низкий.', true)
      later(3200, () => this.startCalibration())
    } else {
      this.delay ??= DEFAULT_DELAY
      this.delayMeasured = false
      this.call('Задержку измерить не вышло, возьму обычную. Танцуем!', true)
      later(3000, () => this.startDance())
    }
  }

  private startDance() {
    void this.reference
    this.go('dancing')
    this.clearRun()
    this.lowFps = false
    this.songOverAt = 0
    this.show('play')
    const run = this.run
    void this.trackOf(this.pick).then((track) => {
      if (this.run !== run) return
      void this.song!.resume()
      this.song!.play(track, () => { if (this.run === run) this.songOverAt = performance.now() })
    })
  }

  private replay() {
    if (this.phase !== 'results') return
    void this.toDance()
  }

  private finish() {
    this.scoreReady(Infinity)
    this.summaries = this.slots.map((s) => summarize(s.scores))
    const [a, b] = this.summaries
    const win = a && b ? winner(a, b) : null
    this.mine = this.demo ? [] : this.summaries.map((x, i) => x.points > 0 ? this.records.add({
      dance: this.dance.id, name: this.nameOf(i), points: x.points, accuracy: x.accuracy, timing: x.timing, longest: x.longest, upper: this.mode === 'upper',
    }) : null)
    const box = $('results')
    const theme = win === 0 ? ['var(--blue)', '#fff'] : win === 1 ? ['var(--yellow)', 'var(--ink)'] : ['var(--ink)', 'var(--cream)']
    box.style.setProperty('--win', theme[0]!)
    box.style.setProperty('--winInk', theme[1]!)
    box.dataset.winner = win === null ? 'none' : String(win)
    this.showWinner()
    $('danceName').textContent = `${this.pick.name}, ${LEVELS[this.level].toLowerCase()} уровень`
    $('table').replaceChildren(...this.summaries.map((s, i) => this.card(s, i)), ...(this.demo ? [] : [this.recordsCard()]))
    this.drawRecords()
    const notes: string[] = []
    if (this.demo) notes.push('Это демо: игроков изображает программа. Первый точен, но опаздывает, второй попадает в такт, но небрежен.')
    else {
      notes.push(this.delayMeasured ? `Задержка ${Math.round(this.delay! * 1000)} мс учтена.` : 'Задержку измерить не удалось, поэтому очки за такт приблизительные.')
      if (this.mode === 'upper') notes.push('Оценивались только руки.')
      if (this.lowFps) notes.push(`Движения распознавались редко, оценка грубая. ${isHandheld ? 'Поможет больше света, а ещё игра в одиночку.' : 'Поможет больше света, закрытые лишние вкладки и включённое аппаратное ускорение браузера.'}`)
    }
    $('resultNote').textContent = notes.join(' ')
    $('gesture').hidden = this.demo
    $('recalibrate').hidden = this.demo
    this.go('results')
    this.gesture = null
    this.show('results')
    this.celebrate(win)
  }

  private showWinner() {
    const [a, b] = this.summaries
    const win = a && b ? winner(a, b) : null
    $('winner').textContent = !b ? `${a!.points} из ${ceiling(a!.moves)}`
      : win === null ? 'Ничья' : saved.get(`name${win}`) ? `Побеждает ${this.nameOf(win)}` : `Победил игрок ${win + 1}`
    // Первый результат на новом танце рекордом не считается: сравнивать не с чем.
    const mine = this.mine.flatMap((e) => (e ? [e.id] : []))
    const before = this.records.top(this.dance.id, Infinity).find((e) => !mine.includes(e.id))
    $('newRecord').hidden = !before || !this.mine.some((e) => e && e.points > before.points)
  }

  private card(s: Summary, i: number): HTMLElement {
    const el = document.createElement('div')
    el.className = `card p${i}`
    const pct = (v: number) => `${Math.round(v)}%`
    // Все значения ниже числа или наши собственные строки. Имя ставится отдельно, как текст.
    el.innerHTML = `<h3><input class="name" maxlength="${NAME_LIMIT}" autocomplete="off" aria-label="Имя игрока ${i + 1}"><b>${s.points}</b></h3>
      <div class="bar"><span>Точность</span><div><i style="width:${s.accuracy.toFixed(1)}%"></i></div><span>${pct(s.accuracy)}</span></div>
      <div class="bar"><span>Такт</span><div><i style="width:${s.timing.toFixed(1)}%"></i></div><span>${pct(s.timing)}</span></div>
      <p>${s.longest >= 3 ? `Лучшая серия ${s.longest}, добавка ${s.bonus}` : 'Серии пока нет: нужны три точных движения подряд'}</p>
      <div class="moves" role="img" aria-label="Очки по движениям">${this.slots[i]!.scores.map((m) => `<i style="height:${m.total.toFixed(0)}%"></i>`).join('')}</div>
      <p class="note">${lagText(s)} Лучше всего: ${this.dance.moves[s.best]!.name}.</p>`
    const input = el.querySelector('input')!
    input.value = this.nameOf(i)
    input.readOnly = this.demo
    input.onfocus = () => input.select()
    input.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') input.blur() }
    input.onchange = () => {
      const name = input.value.trim().slice(0, NAME_LIMIT)
      saved.set(`name${i}`, name && name !== `Игрок ${i + 1}` ? name : null)
      input.value = this.nameOf(i)
      const entry = this.mine[i]
      if (entry) this.records.rename(entry.id, this.nameOf(i))
      this.showNames()
      this.showWinner()
      this.drawRecords()
      this.showBest()
    }
    return el
  }

  private recordsCard() {
    const el = document.createElement('div'), title = document.createElement('h3'), list = document.createElement('ol')
    el.className = 'card'
    title.textContent = 'Рекорды'
    list.id = 'recordList'
    el.append(title, list)
    return el
  }
  private drawRecords() {
    const list = document.getElementById('recordList')
    if (!list) return
    const mine = new Set(this.mine.map((e) => e?.id))
    list.replaceChildren(...this.records.top(this.dance.id).map((e) => {
      const row = document.createElement('li'), name = document.createElement('span'), points = document.createElement('b')
      name.textContent = e.upper ? `${e.name}, только руки` : e.name
      points.textContent = String(e.points)
      row.classList.toggle('now', mine.has(e.id))
      row.append(name, points)
      return row
    }))
  }

  /** Бумажки сыплются на экране итогов: их двигает сам браузер, без пересчёта страницы. */
  private celebrate(win: 0 | 1 | null) {
    const fall = $('fall')
    fall.replaceChildren()
    const [a, b] = this.summaries
    const proud = b ? win !== null : a!.points > 0.7 * ceiling(a!.moves)
    if (!proud && $('newRecord').hidden) return
    const colors = ['#ffb3c1', '#fff0dc', '#ef4a2f', win === 1 ? '#1f45e6' : '#ffc91a']
    fall.replaceChildren(...Array.from({ length: 26 }, (_, i) => {
      const bit = document.createElement('i')
      bit.style.cssText = `left:${(i * 37.7) % 100}%;background:${colors[i % 4]};animation-delay:${((i * 0.61) % 1.6).toFixed(2)}s;animation-duration:${(2.4 + ((i * 0.43) % 1.3)).toFixed(2)}s`
      return bit
    }))
    const { run } = this
    this.fanfare ??= renderFanfare()
    this.fanfare.then((track) => { if (this.run === run) this.song?.play(track) }, () => { this.fanfare = null })
  }

  // ---------- каждый кадр ----------
  /** Что сейчас исполняет танцор. */
  private danceNow(perf: number): { kind: 'loop' | 'calibration' | 'dance' | 'still'; beat: number } {
    if (this.phase === 'dancing') return { kind: 'dance', beat: this.seenTime(perf) / this.dance.beat }
    if (this.phase === 'calibrating') return { kind: 'calibration', beat: this.seenTime(perf) / CALIBRATION.beat }
    if (this.phase === 'pause') return { kind: 'still', beat: 0 }
    return { kind: 'loop', beat: this.previewing ? this.seenTime(perf) / this.dance.beat : (perf / 1000 / this.dance.beat) % this.dance.beats }
  }
  private poseNow(perf: number): PoseSpec {
    const d = this.danceNow(perf)
    return d.kind === 'still' ? STAND : poseAt(d.kind === 'calibration' ? CALIBRATION : this.dance, d.beat)
  }

  private frame(now: number) {
    requestAnimationFrame((t) => this.frame(t))
    this.song?.tick(now)
    const singing = this.phase === 'dancing' || this.phase === 'calibrating' || this.phase === 'syncing'
    if (singing && this.song?.stalled) this.soundLost()
    this.watchSpeed(now, singing)
    if (this.phase === 'syncing') this.drawSync(now)
    const screen = document.body.dataset.screen as Screen
    if (screen === 'title' || screen === 'songs' || screen === 'play') {
      const box = $('stage')
      const size = `${box.clientWidth}x${box.clientHeight}`
      if (size !== this.size && box.clientWidth && box.clientHeight) { this.size = size; this.stage.resize(box.clientWidth, box.clientHeight) }
      const d = this.danceNow(now)
      const side = d.kind === 'dance' || d.kind === 'loop' ? angleAt(this.dance, d.beat) : 0
      this.stage.draw(this.poseNow(now), d.beat, d.beat >= 0 && (d.kind === 'dance' || this.previewing) ? 1 + 0.15 * this.heat : 0.35, side)
    }
    if (screen === 'play') this.drawPlay(now)
    if (this.phase === 'loading' || this.phase === 'placing') this.drawSetup(now)
    if (this.phase === 'results' && !this.demo) this.watchGesture(now)
  }

  /** Если картинка идёт рывками, сцена упрощается, чтобы силы остались распознаванию. */
  private watchSpeed(now: number, active: boolean) {
    if (!active) { this.frames = []; return }
    this.frames.push(now)
    if (this.frames.length < 90) return
    const mean = (now - this.frames[0]!) / (this.frames.length - 1)
    this.frames = []
    if (mean > 26 && this.stage.lighten()) this.size = ''
  }

  private drawSync(now: number) {
    const turn = this.seenTime(now) / CALIBRATION.beat / 2
    const u = turn - Math.floor(turn)
    $('ring').style.transform = `scale(${(1 + (1 - u) * 1.5).toFixed(3)})`
    $('ring').style.opacity = String(Math.min(1, 0.25 + u))
    $('dot').style.opacity = String(u < 0.16 ? 1 : 0.35)
  }

  private bodyOf(i: number, now: number) {
    const s = this.slots[i]!
    return now - s.seenAt < 400 ? s.body : null
  }

  private drawSetup(now: number) {
    const { source } = this
    if (!source) return
    drawMirror($<HTMLCanvasElement>('mirror'), source, 0, 1, this.slots.map((_, i) => ({ body: this.bodyOf(i, now), color: PLAYER_COLOR[i]! })), true)
    if (this.phase === 'loading') { this.slots.forEach((_, i) => { $(`spot${i}`).textContent = this.players === 1 ? 'Встаньте по центру' : i ? 'Игрок 2 стоит справа' : 'Игрок 1 стоит слева' }); return }
    if (source instanceof CameraSource) void source.tune()
    const places = this.slots.map((s, i) => (this.bodyOf(i, now) ? s.place : 'missing'))
    places.forEach((p, i) => {
      const who = this.players === 1 ? 'Игрок' : `Игрок ${i + 1}`
      const text = p === 'missing' ? (this.players === 1 ? 'Встаньте по центру' : `${who}, встаньте ${i ? 'справа' : 'слева'}`)
        : p === 'full' ? `${who} готов` : 'Отойдите дальше, чтобы было видно ноги'
      const el = $(`spot${i}`)
      if (el.textContent !== text) el.textContent = text
    })
    // Двоим и телевизору нужен широкий кадр, одному с передней камерой удобнее стоя.
    const turned = isHandheld && innerHeight > innerWidth && (this.tv || this.players === 2)
    const all = !turned && places.every((p) => p === 'full')
    if (all) this.readySince ||= now
    else this.readySince = 0
    const waiting = now - this.since
    const partly = places.every((p) => p !== 'missing')
    $('armsOnly').hidden = !(partly && !all && waiting > ARMS_ONLY_AFTER)
    const note = $('setupText').dataset.note
    $('setupText').textContent = turned ? 'Поверните телефон горизонтально. Если экран не повернулся, выключите блокировку ориентации.' : all ? 'Отлично, стойте так.'
      : waiting > ARMS_ONLY_AFTER && partly ? 'Не хватает места? Можно играть только руками.'
      : `${note ? note + ' ' : ''}Встаньте так, чтобы камера видела вас целиком и вы могли развести руки.`
    const settled = !(source instanceof CameraSource) || source.settled || waiting > SETTLE_LIMIT
    if (all && settled && now - this.readySince > READY_HOLD) { this.mode = 'full'; this.afterPlacing() }
  }

  private drawPlay(now: number) {
    const { source } = this
    if (!source) return
    const t = this.songTime(now)
    const dance = this.phase === 'calibrating' || this.phase === 'pause' ? CALIBRATION : this.dance
    const beat = this.seenTime(now) / dance.beat
    this.cards.draw(this.phase === 'pause' ? -40 : beat, dance)
    this.slots.forEach((s, i) => {
      const el = $(`player${i}`)
      const [u0, u1] = this.players === 1 ? [0.2, 0.8] : i ? [0.5, 1] : [0, 0.5]
      const body = this.bodyOf(i, now)
      drawMirror(el.querySelector<HTMLCanvasElement>('.view')!, source, u0, u1, [{ body, color: PLAYER_COLOR[i]! }], false)
      if (this.phase === 'dancing') {
        const lag = this.delay ?? 0
        const match = body && s.limbs && beat > 0 ? liveMatch(this.reference, s.limbs, s.series.lastTime - lag, this.mode) : 0
        s.live += (match - s.live) * 0.15
        el.querySelector<HTMLElement>('.meter i')!.style.transform = `scaleX(${s.live.toFixed(3)})`
      }
    })
    if (this.phase === 'calibrating') {
      const n = Math.ceil(-beat)
      if (beat < 0) this.call(n > COUNT_IN_BEATS || n < 1 ? '' : 'Поднимайте руки на высокий звук, опускайте на низкий', true)
      else this.call(beat >= CALIBRATION.beats ? 'Считаю' : beat % 4 < 2 ? 'Вверх' : 'Вниз', true)
    }
    if (this.phase === 'dancing') {
      const n = Math.ceil(-beat)
      this.call(beat < 0 && n <= COUNT_IN_BEATS ? String(n) : '')
      // Подпись меняется на долю раньше, чтобы успеть приготовиться.
      this.label(beat > -1 ? repeatAt(dance, beat + 1) : null)
      if (!this.demo && beat > 4 && source.fps < 14) this.lowFps = true
      this.scoreReady(t)
      const done = this.slots.every((s) => s.scores.length === dance.moves.length)
      if (this.songOverAt && (done || now - this.songOverAt > TAIL_LIMIT)) this.finish()
    }
  }

  /** Название движения и который это повтор. На последнем повторе вместо него видно следующее движение. */
  private label(r: ReturnType<typeof repeatAt>) {
    const key = r ? `${r.name} ${r.nth}` : ''
    if (key === this.labelled) return
    this.labelled = key
    const soon = !!r && r.nth === r.of && !!r.next, box = $('moveName')
    box.querySelector('small')!.textContent = soon ? 'Дальше' : ''
    box.querySelector('p')!.textContent = (soon ? r.next : r?.name) ?? ''
    $('reps').replaceChildren(...Array.from({ length: r && r.of > 1 ? r.of : 0 }, (_, i) => {
      const dot = document.createElement('i')
      dot.className = i < r!.nth ? 'on' : ''
      return dot
    }))
  }

  private scoreReady(t: number) {
    this.slots.forEach((s, i) => {
      for (;;) {
        const m = this.dance.moves[s.scores.length]
        if (!m || t < moveReadyAt(this.dance, m, this.delay ?? 0)) return
        const r = scoreMove(this.reference, s.series, m, this.delay ?? 0, this.mode)
        s.scores.push(r)
        this.setPoints(i)
        if (t !== Infinity) this.verdict(i, r)
      }
    })
  }

  /** Насколько разогрелись игроки: от серий сцена мигает ярче. */
  private heat = 0
  private setPoints(i: number) {
    const el = $(`player${i}`), t = tally(this.slots[i]!.scores)
    el.querySelector('.points')!.textContent = String(t.points)
    const steps = this.slots.map((s) => [3, 6, 10].filter((n) => tally(s.scores).streak >= n).length)
    el.dataset.heat = String(steps[i])
    el.querySelector('.streak')!.textContent = t.streak >= 3 ? `Серия ${t.streak}${t.last ? `, +${t.last}` : ''}` : ''
    this.heat = Math.max(...steps)
  }

  private verdict(i: number, r: MoveScore) {
    const el = $(`player${i}`).querySelector<HTMLElement>('.verdict')!
    const t = tally(this.slots[i]!.scores)
    const word = r.total >= 88 ? 'Идеально' : r.total >= 72 ? 'Отлично' : r.total >= 50 ? 'Хорошо' : r.total >= 25 ? 'Почти' : 'Мимо'
    const small = document.createElement('small')
    const edge = this.reference.rules.perfect + 0.02
    small.textContent = r.lag === null ? '' : r.lag > edge ? 'поздно' : r.lag < -edge ? 'рано' : 'в такт'
    el.replaceChildren(word, small)
    el.classList.add('on')
    el.classList.toggle('great', r.total >= 88)
    const side = this.players === 1 ? 0 : i ? 1 : -1
    if (t.last && MILESTONES.includes(t.streak)) this.stage.cheer(side, 34, PLAYER_COLOR[i]!)
    else if (r.total >= 88) this.stage.cheer(side, 10, PLAYER_COLOR[i]!)
    const run = this.run, count = this.slots[i]!.scores.length
    setTimeout(() => { if (this.run !== run || this.slots[i]!.scores.length === count) el.classList.remove('on') }, 1300)
  }

  /** После танца к телефону можно не подходить: жесты запускают тот же танец или следующий. */
  private watchGesture(now: number) {
    const el = $('gesture')
    // Кто-то пишет имя: не мешаем.
    const typing = document.activeElement instanceof HTMLInputElement
    const held = now - this.since < 1500 || typing ? null : this.slots.map((_, i) => this.bodyOf(i, now))
      .map((b) => (!b ? null : handsUp(b) ? 'again' : armsWide(b) ? 'next' : null)).find((g) => g !== null) ?? null
    if (held === null || held !== this.gesture) {
      this.gesture = held
      this.gestureSince = now
      if (held === null) { el.textContent = 'Обе руки вверх на 2 секунды: этот же танец. Руки в стороны: следующий.'; return }
    }
    const left = GESTURE_HOLD - (now - this.gestureSince)
    el.textContent = `${held === 'again' ? 'Этот же танец' : 'Следующий танец'}: держите ${Math.max(0, left / 1000).toFixed(1)} с`
    if (left > 0) return
    if (held === 'next') this.choose(this.shown[(this.shown.indexOf(this.pick) + 1) % this.shown.length]!, this.level)
    void this.toDance()
  }
  private gesture: 'again' | 'next' | null = null
}

function link(text: string, href: string): HTMLAnchorElement {
  const a = document.createElement('a')
  Object.assign(a, { textContent: text, href, target: '_blank', rel: 'noopener' })
  return a
}

function lagText(s: Summary): string {
  if (s.lag === null) return 'Движения почти не совпали, поэтому такт не измерить.'
  const ms = Math.round(Math.abs(s.lag) * 1000)
  return ms < 30 ? 'Движения приходятся точно в долю.' : `Обычно на ${ms} мс ${s.lag > 0 ? 'позже' : 'раньше'} танцора.`
}
