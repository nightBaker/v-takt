import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { SONGS } from '../src/dance/songs'

it('у каждого записанного трека есть файл, автор и источник', () => {
  for (const { track } of SONGS) if (track) {
    expect(existsSync(`public/music/${track.file}`), track.file).toBe(true)
    expect(track.artist.length).toBeGreaterThan(0)
    expect(track.source).toMatch(/^https:/)
  }
})
