import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Records, type Entry } from '../src/records'

const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) })
vi.mock('../src/device', () => ({ saved: { get: (k: string) => box.get(k) ?? null, set: (k: string, v: string | null) => void (v === null ? box.delete(k) : box.set(k, v)) } }))

const result = (points: number, name = 'Игрок 1', dance = 'disco-easy') => ({ dance, name, points, accuracy: 90, timing: 80, longest: 4, upper: false })
const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve() }

/** Личная база Claude: документы и подписка. */
function cloud(start: Entry[] = []) {
  const docs = new Map(start.map((e) => [e.id, { ...e } as Record<string, unknown>]))
  const paths: string[] = []
  let tell: (fromCache: boolean) => void = () => {}
  const shelf = {
    doc: (id: string) => ({ set: async (v: Record<string, unknown>) => { docs.set(id, v); tell(false) }, delete: async () => { docs.delete(id); tell(false) } }),
    onSnapshot: (next: (s: unknown) => void) => { tell = (fromCache) => next({ docs: [...docs].map(([id, v]) => ({ id, data: () => v })), metadata: { fromCache } }); return () => {} },
  }
  vi.stubGlobal('claude', { use: async (n: string) => (n === 'db' ? { collection: (p: string) => { paths.push(p); return shelf } } : { id: async () => 'u1' }) })
  return { docs, paths, answer: (fromCache = false) => tell(fromCache) }
}

describe('рекорды', () => {
  beforeEach(() => { box.clear(); vi.stubGlobal('claude', undefined) })
  it('сортируются, хранятся по десять на танец и переживают перезапуск', () => {
    const r = new Records()
    for (let i = 1; i <= 12; i++) r.add(result(i * 100))
    r.add(result(50, 'Аня', 'july-hard'))
    expect(r.top('disco-easy', 99).map((e) => e.points)).toEqual([1200, 1100, 1000, 900, 800, 700, 600, 500, 400, 300])
    expect(new Records().top('disco-easy', 1)[0]!.points).toBe(1200)
    expect(new Records().top('july-hard')).toHaveLength(1)
  })
  it('имя можно исправить', () => {
    const r = new Records(), e = r.add(result(700))
    r.rename(e.id, 'Саша')
    expect(new Records().top('disco-easy')[0]!.name).toBe('Саша')
  })
  it('испорченное хранилище не ломает игру', () => {
    box.set('records', '[{"id":1},null,"x",{"id":"a","dance":"d","name":"n","points":"много"}]')
    expect(new Records().top('d')).toEqual([])
    box.set('records', '{oops')
    expect(new Records().top('d')).toEqual([])
  })
  it('объединяются с личной базой и не стирают её до ответа', async () => {
    new Records().add(result(900, 'Телефон'))
    const old: Entry = { ...result(1500, 'Ноутбук'), id: 'rold', at: 1 }
    const c = cloud([old]), r = new Records()
    await settle()
    expect(c.paths).toEqual(['data/users/u1/lists/records'])
    c.answer(true)
    expect(c.docs.size).toBe(1)
    c.answer(false)
    await settle()
    expect(r.top('disco-easy').map((e) => e.name)).toEqual(['Ноутбук', 'Телефон'])
    expect(c.docs.size).toBe(2)
    const e = r.add(result(1700, 'Новый'))
    r.rename(e.id, 'Оля')
    await settle()
    expect(c.docs.get(e.id)).toMatchObject({ name: 'Оля', points: 1700 })
  })
  it('удалённое на другом устройстве исчезает и здесь', async () => {
    const c = cloud([{ ...result(1500), id: 'rold', at: 1 }]), r = new Records()
    await settle()
    c.answer()
    expect(r.top('disco-easy')).toHaveLength(1)
    c.docs.clear()
    c.answer()
    expect(r.top('disco-easy')).toHaveLength(0)
  })
})
