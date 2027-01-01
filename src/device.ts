// Что за устройство и что ему нужно, чтобы игра не прерывалась.
const ua = navigator.userAgent
export const isApple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
/** Телефон или планшет: есть задняя камера, экран можно повторить на телевизоре. */
export const isHandheld = isApple || /Android/.test(ua) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches)

/** Маленькая память в браузере; без неё игра тоже работает. */
export const saved = {
  get(key: string): string | null { try { return localStorage.getItem(`v-takt:${key}`) } catch { return null } },
  set(key: string, value: string | null) {
    try { if (value === null) localStorage.removeItem(`v-takt:${key}`); else localStorage.setItem(`v-takt:${key}`, value) } catch { /* память недоступна */ }
  },
}

let lock: WakeLockSentinel | null = null
let wanted = false
/** Не давать экрану погаснуть: во время танца к телефону никто не прикасается. */
export async function keepAwake(on: boolean) {
  wanted = on
  try {
    if (on && (!lock || lock.released)) lock = (await navigator.wakeLock?.request('screen')) ?? null
    if (!wanted && lock) { await lock.release(); lock = null }
  } catch { /* браузер не разрешил: на запуск это не влияет */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && wanted) void keepAwake(true) })

/** Иначе на iPhone музыка молчит, когда включён беззвучный режим. */
export function playAloud() {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  try { if (session) session.type = 'playback' } catch { /* старый Safari */ }
}

/** На телефоне без строки адреса картинка на телевизоре крупнее. iPhone этого не умеет, тогда ничего не меняется. */
export function fillScreen(on: boolean) {
  if (!isHandheld) return
  const orientation = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined
  if (on) {
    Promise.resolve(document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }))
      .then(() => orientation?.lock?.('landscape')).catch(() => {})
  } else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
}
