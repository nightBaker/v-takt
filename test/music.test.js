import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { GENRES, SONGS } from '../src/dance/songs'

it('у каждого записанного трека есть файл, автор и источник', () => {
  for (const { track } of SONGS) if (track) {
    expect(existsSync(`public/music/${track.file}`), track.file).toBe(true)
    expect(track.artist.length).toBeGreaterThan(0)
    expect(track.source).toMatch(/^https:/)
  }
})

it('в каждой категории есть из чего выбрать, и танцы одной категории стоят рядом', () => {
  for (const g of Object.keys(GENRES)) expect(SONGS.filter((s) => s.genre === g).length, g).toBeGreaterThan(1)
  const runs = SONGS.map((s) => s.genre).filter((g, i, all) => g !== all[i - 1])
  expect(runs).toEqual(Object.keys(GENRES))
  expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
})
