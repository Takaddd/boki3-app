import { isProgress } from '../lib/backup'
import { emptyProgress } from '../lib/progress'
import type { Attempt, Progress } from '../lib/types'

export interface Snap { id: string; exists?: boolean; data(): unknown }
export interface Collection {
  get(): Promise<{ docs: Snap[]; metadata?: { fromCache?: boolean } }>
  doc(id: string): { set(data: object): Promise<unknown> }
}
export interface Draft {
  read(): string | null
  write(text: string): void
  clear(): void
}

const MAIN = 'main'
const LOG = 'attempts-'
const CACHE_RETRIES = 3

/**
 * アカウント側に保存する。解答の記録は増え続けるので、月ごとの文書に分ける。
 * 保存できない間は端末に控えを置き、次に開いたときに引き継ぐ。
 */
export function createCloudStore(open: () => Promise<Collection>, draft: Draft, waitMs = 1500) {
  let collection: Collection
  const saved = new Map<string, string>()
  let pending: Progress | null = null
  let running: Promise<void> | null = null

  async function read() {
    for (let i = 0; ; i++) {
      const snap = await collection.get()
      // 古い控えを最新と思って上書きしないよう、サーバーの返事だけを使う。
      if (!snap.metadata?.fromCache) return snap.docs
      if (i >= CACHE_RETRIES) throw new Error('学習記録を確認できませんでした')
      await new Promise((r) => setTimeout(r, waitMs))
    }
  }

  async function load(): Promise<Progress> {
    collection = await open()
    const docs = new Map((await read()).map((d) => [d.id, d.data() as Record<string, unknown>]))
    for (const [id, data] of docs) saved.set(id, JSON.stringify(data))
    const attempts = [...docs.keys()].filter((id) => id.startsWith(LOG)).sort()
      .flatMap((id) => docs.get(id)!.list as Attempt[])
    const progress = { ...emptyProgress(), ...docs.get(MAIN), attempts }
    if (!isProgress(progress)) throw new Error('保存された学習記録の形式が正しくありません')

    const kept = readDraft()
    // 端末の控えのほうが進んでいるときだけ使う(別の端末で進めた記録を消さない)。
    if (kept && kept.attempts.length >= progress.attempts.length) {
      save(kept).catch(() => {}) // 失敗しても控えは残り、次の保存でやり直す。
      return kept
    }
    return progress
  }

  function readDraft(): Progress | null {
    try {
      const data: unknown = JSON.parse(draft.read() ?? 'null')
      return isProgress(data) ? data : null
    } catch {
      return null
    }
  }

  async function write(p: Progress) {
    const { attempts, ...main } = p
    const files = new Map<string, object>()
    for (const a of attempts) {
      const id = LOG + a.date.slice(0, 7)
      const file = (files.get(id) ?? { list: [] }) as { list: Attempt[] }
      file.list.push(a)
      files.set(id, file)
    }
    files.set(MAIN, main)
    for (const [id, data] of files) {
      const text = JSON.stringify(data)
      if (saved.get(id) === text) continue
      await collection.doc(id).set(JSON.parse(text))
      saved.set(id, text)
    }
  }

  /** 同時に書くのは1つだけ。書き込み中に進んだ分は、最新の1回にまとめる。 */
  function save(p: Progress): Promise<void> {
    pending = p
    draft.write(JSON.stringify(p))
    running ??= (async () => {
      try {
        while (pending) {
          const next = pending
          pending = null
          await write(next)
        }
        draft.clear()
      } finally {
        running = null
      }
    })()
    return running
  }

  return { load, save }
}
