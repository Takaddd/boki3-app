import { beforeEach, describe, expect, it } from 'vitest'
import { emptyProgress, recordAnswer } from '../src/lib/progress'
import { createCloudStore, type Draft } from '../src/platform/cloud'
import type { Progress } from '../src/lib/types'

let docs: Map<string, unknown>
let writes: string[]
let offline: boolean
let cachedReads: number
let kept: string | null
let active = 0
let maxActive = 0
const draft: Draft = { read: () => kept, write: (t) => { kept = t }, clear: () => { kept = null } }
const collection = {
  get: async () => ({
    docs: cachedReads > 0 ? [] : [...docs].map(([id, d]) => ({ id, data: () => d })),
    metadata: { fromCache: cachedReads-- > 0 },
  }),
  doc: (id: string) => ({
    set: async (d: object) => {
      maxActive = Math.max(maxActive, ++active)
      await new Promise((r) => setTimeout(r, 1))
      active--
      if (offline) throw new Error('offline')
      writes.push(id)
      docs.set(id, d)
    },
  }),
}
const store = () => createCloudStore(async () => collection, draft, 1)
const answer = (p: Progress, id: string, date: string) => recordAnswer(p, { id, date, correct: false, missed: [] })

beforeEach(() => {
  docs = new Map(); writes = []; offline = false; cachedReads = 0; kept = null; active = 0; maxActive = 0
})

describe('アカウント側への保存', () => {
  it('月をまたぐ記録を保存し、別の端末でも同じ順で読める', async () => {
    const s = store()
    let p = await s.load()
    p = answer(answer(p, 'a', '2026-12-31'), 'b', '2027-01-01')
    await s.save(p)
    expect([...docs.keys()].sort()).toEqual(['attempts-2026-12', 'attempts-2027-01', 'main'])
    expect(kept).toBeNull()
    expect(await store().load()).toEqual(p)
  })
  it('変わった文書だけを書く', async () => {
    const s = store()
    let p = await s.load()
    p = answer(p, 'a', '2026-12-31')
    await s.save(p)
    writes = []
    await s.save(answer(p, 'b', '2027-01-01'))
    expect(writes).toEqual(['attempts-2027-01', 'main'])
  })
  it('続けて保存しても書き込みは重ならず、最後の状態が残る', async () => {
    const s = store()
    let p = await s.load()
    const all = ['a', 'b', 'c'].map((id) => s.save((p = answer(p, id, '2027-01-01'))))
    await Promise.all(all)
    expect(maxActive).toBe(1)
    expect(await store().load()).toEqual(p)
  })
  it('電波がないと失敗を知らせ、開き直しても続きから、再保存で控えが消える', async () => {
    const s = store()
    const p = answer(await s.load(), 'a', '2027-01-01')
    offline = true
    await expect(s.save(p)).rejects.toThrow()
    const again = store()
    expect(await again.load()).toEqual(p)
    offline = false
    await again.save(p)
    expect(kept).toBeNull()
    expect(await store().load()).toEqual(p)
  })
  it('別の端末のほうが進んでいれば、古い控えを使わない', async () => {
    const s = store()
    const old = answer(await s.load(), 'a', '2027-01-01')
    const newer = answer(answer(old, 'b', '2027-01-01'), 'c', '2027-01-01')
    await s.save(newer)
    kept = JSON.stringify(old)
    expect(await store().load()).toEqual(newer)
  })
  it('古い控えしか返らない間は空と決めつけず、待つか止まる', async () => {
    docs.set('main', { ...emptyProgress(), attempts: undefined, lessonsRead: ['kihon'] })
    cachedReads = 2
    expect((await store().load()).lessonsRead).toEqual(['kihon'])
    cachedReads = 99
    await expect(store().load()).rejects.toThrow()
  })
  it('壊れた記録は空で上書きせず止まる', async () => {
    docs.set('main', { version: 9 })
    await expect(store().load()).rejects.toThrow()
  })
})
