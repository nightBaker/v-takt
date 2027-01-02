// Языки игры: какой выбран и как взять текст на нём.
import { saved } from '../device'
import { ar } from './ar'
import { bn } from './bn'
import { de } from './de'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'
import { hi } from './hi'
import { id } from './id'
import { ja } from './ja'
import { kk } from './kk'
import { ko } from './ko'
import { DANCES, MOVES, type Names } from './names'
import { pt } from './pt'
import { ru, type Dict } from './ru'
import { tr } from './tr'
import { ur } from './ur'
import { zh } from './zh'

export type Key = keyof Dict
export const TEXTS = { en, zh, hi, es, ar, fr, bn, pt, ru, ur, id, de, ja, ko, tr, kk } satisfies Record<string, Dict>
export type Lang = keyof typeof TEXTS
/** Как язык называет себя сам, в том порядке, в каком его видит игрок. */
export const LANGS: Record<Lang, string> = {
  en: 'English', zh: '中文', hi: 'हिन्दी', es: 'Español', ar: 'العربية', fr: 'Français', bn: 'বাংলা', pt: 'Português',
  ru: 'Русский', ur: 'اردو', id: 'Bahasa Indonesia', de: 'Deutsch', ja: '日本語', ko: '한국어', tr: 'Türkçe', kk: 'Қазақша',
}
const RTL: readonly Lang[] = ['ar', 'ur']
const isLang = (v: string): v is Lang => Object.hasOwn(TEXTS, v)

/** Первый знакомый язык из списка вида «pt-BR», иначе английский. */
export function pickLang(wanted: readonly (string | null | undefined)[]): Lang {
  for (const tag of wanted) {
    const short = tag?.toLowerCase().split(/[-_]/)[0]
    // Старые телефоны на Android называют индонезийский «in».
    const code = short === 'in' ? 'id' : short
    if (code && isLang(code)) return code
  }
  return 'en'
}

let lang: Lang = 'ru'
export const currentLang = () => lang
/** Выбор из прошлого раза, иначе язык браузера. Ссылка с ?lang=kk важнее обоих. */
export function startLang() { useLang(pickLang([new URLSearchParams(location.search).get('lang'), saved.get('lang'), ...navigator.languages])) }
export function chooseLang(next: Lang) { saved.set('lang', next); useLang(next) }

export function useLang(next: Lang) {
  lang = next
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.lang = next
  root.dir = RTL.includes(next) ? 'rtl' : 'ltr'
  document.title = t('title')
  // data-t это текст элемента, data-t-label это подпись для чтения с экрана.
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t as Key) })
  document.querySelectorAll<HTMLElement>('[data-t-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tLabel as Key)) })
}

/** Имя или название на другом письме не должно переставлять соседние слова и знаки. */
export const apart = (text: string) => (RTL.includes(lang) ? `\u2068${text}\u2069` : text)

const raw = (key: Key) => (TEXTS[lang] as Dict)[key].replace(/\{=(\w+)\}/g, (_, other: Key) => (TEXTS[lang] as Dict)[other])
export function t(key: Key, values: Record<string, string | number> = {}): string {
  return raw(key).replace(/\{(\w+)\}/g, (_, name: string) => { const v = values[name]!; return typeof v === 'number' ? String(v) : apart(v) })
}
/** То же, но вместо значений стоят готовые элементы, например ссылки. */
export function pieces(key: Key, values: Record<string, Node>): (Node | string)[] {
  return raw(key).split(/\{(\w+)\}/).map((part, i) => (i % 2 ? values[part]! : part))
}

const named = (names: Names | undefined, russian: string) => (lang === 'ru' ? russian : names?.[lang] ?? names?.en ?? russian)
export const danceName = (song: { id: string; name: string }) => named(DANCES[song.id], song.name)
/** В программе танца быстрый повтор помечен словом в конце названия. */
const QUICK = ', быстро'
export function moveName(russian: string): string {
  const quick = russian.endsWith(QUICK), base = quick ? russian.slice(0, -QUICK.length) : russian
  const name = named(MOVES[base], base)
  return quick ? t('fast', { move: name }) : name
}

/** Число с одним знаком после запятой или точки, как принято в языке. */
export const tenths = (v: number) => v.toLocaleString(`${lang}-u-nu-latn`, { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Непереименованный игрок мог попасть в рекорды на другом языке. */
export function playerNumber(name: string): number | null {
  for (const n of [1, 2]) if (Object.values<Dict>(TEXTS).some((d) => d.player.replace('{n}', String(n)) === name)) return n
  return null
}
export function shownName(name: string): string { const n = playerNumber(name); return n ? t('player', { n }) : name }
