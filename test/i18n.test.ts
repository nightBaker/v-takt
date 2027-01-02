/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/device', () => ({ saved: { get: () => null, set: () => {} } }))
import { DANCES, MOVES } from '../src/i18n/names'
import { LANGS, TEXTS, danceName, moveName, pickLang, playerNumber, shownName, t, useLang, type Lang } from '../src/i18n'
import page from '../index.html?raw'
import { ru } from '../src/i18n/ru'
import { GENRES, SONGS } from '../src/dance/songs'
import { NAME_LIMIT } from '../src/records'

const ALL = Object.keys(LANGS) as Lang[]
/** Этим языкам английские буквы в названиях не подходят. */
const OWN_LETTERS: Lang[] = ['zh', 'hi', 'ar', 'bn', 'ur', 'ja', 'ko', 'kk']
const marks = (text: string) => (text.match(/\{=?\w+\}/g) ?? []).sort()

describe('переводы', () => {
  afterEach(() => useLang('ru'))

  it.each(ALL)('%s: все тексты на месте, подстановки те же, что в русском', (lang) => {
    for (const [key, russian] of Object.entries(ru)) {
      const text = (TEXTS[lang] as Record<string, string>)[key]!
      expect(text.trim(), key).not.toBe('')
      expect(marks(text), key).toEqual(marks(russian))
      if (!['ru', 'kk'].includes(lang)) expect(text, key).not.toMatch(/[А-Яа-яЁё]/)
      if (lang === 'kk' && russian.length > 24) expect(text, key).not.toBe(russian)
    }
    useLang(lang)
    for (const n of [1, 2]) {
      const name = t('player', { n })
      expect(name.length).toBeLessThanOrEqual(NAME_LIMIT)
      expect(playerNumber(name)).toBe(n)
    }
  })
  it('у каждого движения, танца и категории есть название на всех языках', () => {
    for (const song of SONGS) {
      expect(DANCES[song.id], song.id).toBeDefined()
      for (const lang of OWN_LETTERS) expect(DANCES[song.id]![lang], `${song.id} ${lang}`).toBeTruthy()
      for (const dance of Object.values(song.dances)) for (const m of dance.moves) {
        const base = m.name.replace(/, быстро$/, '')
        expect(MOVES[base], `Нет перевода движения «${base}» в src/i18n/names.ts`).toBeDefined()
        for (const lang of OWN_LETTERS) expect(MOVES[base]![lang], `${base} ${lang}`).toBeTruthy()
      }
    }
    for (const [id, name] of Object.entries(GENRES)) expect(ru[id as keyof typeof ru]).toBe(name)
  })
  it('каждая русская надпись на странице переводится', () => {
    const body = page.split('<body')[1]!
    for (const [, attrs, text] of body.matchAll(/<(\w+[^<>]*)>([^<>]*[А-Яа-яЁё][^<>]*)</g)) {
      if (/^Игрок \d$/.test(text!)) continue // имена ставит игра
      const key = /data-t="(\w+)"/.exec(attrs!)?.[1]
      expect(key, text).toBeDefined()
      expect(ru[key as keyof typeof ru].replace('{=start}', ru.start)).toBe(text)
    }
    for (const [, label, key] of body.matchAll(/aria-label="([^"]*)"(?: data-t-label="(\w+)")?/g)) expect(ru[key as keyof typeof ru]).toBe(label)
  })
  it('язык берётся из первого знакомого, иначе английский', () => {
    expect(pickLang([null, 'pt-BR', 'en'])).toBe('pt')
    expect(pickLang(['uk', 'zh_TW'])).toBe('zh')
    expect(pickLang(['in-ID'])).toBe('id')
    expect(pickLang(['toString', 'pl'])).toBe('en')
  })
  it('быстрый повтор, танец и старое имя в рекордах видны на выбранном языке', () => {
    useLang('en')
    expect(moveName('Раннинг мэн, быстро')).toBe('Running Man, fast')
    expect(danceName({ id: 'hood', name: 'Наш двор' })).toBe('Our Block')
    expect(shownName('Игрок 2')).toBe('Player 2')
    expect(shownName('Аня')).toBe('Аня')
    useLang('ru')
    expect(moveName('Раннинг мэн, быстро')).toBe('Раннинг мэн, быстро')
  })
})
