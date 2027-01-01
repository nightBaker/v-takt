// Таблица рекордов: по десять лучших результатов на каждый танец и уровень.
// Хранится в браузере, а если страница открыта в Claude, ещё и в её личной базе: она не теряется и общая для всех устройств игрока.
import { saved } from './device'

export interface Entry {
  id: string
  dance: string
  name: string
  points: number
  accuracy: number
  timing: number
  longest: number
  /** Играли только руками. */
  upper: boolean
  at: number
}

const KEEP = 10
export const NAME_LIMIT = 14

// Ровно то, что нужно от хранилища Claude.
interface Snap { id: string; data(): Record<string, unknown> | undefined }
interface Shelf {
  doc(id: string): { set(v: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
  onSnapshot(next: (s: { docs: Snap[]; metadata: { fromCache: boolean } }) => void, error?: (e: unknown) => void): () => void
}
interface Host {
  use(name: 'db'): Promise<{ collection(path: string): Shelf } | null>
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>
}

/** Чужим данным не верим: берём только то, что похоже на результат. */
function read(v: unknown): Entry | null {
  const e = v as Entry | null
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.dance !== 'string' || typeof e.name !== 'string') return null
  const n = [e.points, e.accuracy, e.timing, e.longest, e.at]
  if (!n.every((x) => typeof x === 'number' && Number.isFinite(x))) return null
  return { id: e.id, dance: e.dance, name: e.name.slice(0, NAME_LIMIT), points: e.points, accuracy: e.accuracy, timing: e.timing, longest: e.longest, upper: e.upper === true, at: e.at }
}

export class Records {
  onChange: () => void = () => {}
  private all = new Map<string, Entry>()
  /** Записи, которых ещё нет в общей базе. */
  private fresh = new Set<string>()
  private shelf: Shelf | null = null
  private queue: Promise<unknown> = Promise.resolve()

  constructor() {
    try {
      for (const v of JSON.parse(saved.get('records') ?? '[]') as unknown[]) {
        const e = read(v)
        if (e) { this.all.set(e.id, e); this.fresh.add(e.id) }
      }
    } catch { /* испорченная запись не мешает играть */ }
    void this.connect()
  }

  private async connect() {
    const host = (globalThis as { claude?: Host }).claude
    if (typeof host?.use !== 'function') return
    try {
      const [db, user] = await Promise.all([host.use('db'), host.use('user')])
      const id = await user?.id()
      if (!db || !id) return
      const shelf = db.collection(`data/users/${id}/lists/records`)
      shelf.onSnapshot(({ docs, metadata }) => {
        const there = new Map(docs.flatMap((d) => { const e = read({ ...d.data(), id: d.id }); return e ? [[e.id, e] as const] : [] }))
        // Неподтверждённый ответ может быть неполным: он только добавляет.
        if (!metadata.fromCache) for (const old of [...this.all.keys()]) if (!there.has(old) && !this.fresh.has(old)) this.all.delete(old)
        there.forEach((e, key) => { if (!this.fresh.has(key)) this.all.set(key, e) })
        if (!metadata.fromCache && !this.shelf) {
          this.shelf = shelf
          for (const key of [...this.fresh]) { if (there.has(key)) this.fresh.delete(key); else this.send(key) }
        }
        this.trim()
        this.keep()
        this.onChange()
      }, () => { this.shelf = null })
    } catch { /* без базы рекорды остаются в браузере */ }
  }

  /** Записи уходят по одной, чтобы не обгоняли друг друга. */
  private send(key: string) {
    const { shelf } = this
    if (!shelf) return
    this.queue = this.queue.then(async () => {
      const e = this.all.get(key)
      if (e) await shelf.doc(key).set({ ...e })
      else await shelf.doc(key).delete()
      this.fresh.delete(key)
    }).catch(() => { /* останется в браузере и уйдёт в следующий раз */ })
  }

  private keep() { saved.set('records', JSON.stringify([...this.all.values()])) }

  private trim() {
    for (const dance of new Set([...this.all.values()].map((e) => e.dance)))
      for (const e of this.top(dance, Infinity).slice(KEEP)) { this.all.delete(e.id); this.fresh.add(e.id); this.send(e.id) }
  }

  top(dance: string, count = 5): Entry[] {
    return [...this.all.values()].filter((e) => e.dance === dance).sort((a, b) => b.points - a.points || a.at - b.at).slice(0, count)
  }

  add(e: Omit<Entry, 'id' | 'at'>): Entry {
    const entry = { ...e, id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, at: Date.now() }
    this.all.set(entry.id, entry)
    this.fresh.add(entry.id)
    this.trim()
    if (this.all.has(entry.id)) this.send(entry.id)
    this.keep()
    return entry
  }

  rename(id: string, name: string) {
    const e = this.all.get(id)
    if (!e || e.name === name) return
    this.all.set(id, { ...e, name })
    this.fresh.add(id)
    this.send(id)
    this.keep()
  }
}
