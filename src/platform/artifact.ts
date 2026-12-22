import { createCloudStore, type Collection, type Draft } from './cloud'

interface ClaudeApi {
  use(name: 'db'): Promise<{ collection(path: string): Collection } | null>
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>
}

/** 記録はアカウント側にあるので、ファイルでのバックアップは出さない。 */
export const HAS_BACKUP = false
/** 新しい版は、claude.ai が自動で読み込む。 */
export const useAppUpdate = (): (() => void) | null => null

const KEY = 'boki3-draft'
const attempt = <T,>(f: () => T): T | null => {
  try {
    return f()
  } catch {
    return null // 端末に控えを置けない環境でも、アカウント側の保存は続ける。
  }
}
const draft: Draft = {
  read: () => attempt(() => localStorage.getItem(KEY)),
  write: (text) => void attempt(() => localStorage.setItem(KEY, text)),
  clear: () => void attempt(() => localStorage.removeItem(KEY)),
}

async function open(): Promise<Collection> {
  const claude = (window as unknown as { claude?: ClaudeApi }).claude
  const [db, user] = await Promise.all([claude?.use('db'), claude?.use('user')])
  const id = await user?.id()
  if (!db || !id) throw new Error('保存先に接続できませんでした')
  return db.collection(`data/users/${id}`) // 本人だけが読み書きできる場所
}

const store = createCloudStore(open, draft)
export const loadProgress = store.load
export const saveProgress = store.save
