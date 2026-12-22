import { get, set } from 'idb-keyval'
import { isProgress } from './backup'
import { emptyProgress } from './progress'
import type { Progress } from './types'

const KEY = 'boki3-progress'

export async function loadProgress(): Promise<Progress> {
  const data = await get<unknown>(KEY)
  if (data === undefined) return emptyProgress()
  // 空の記録で上書きしてしまわないよう、読めない場合は止める。
  if (!isProgress(data)) throw new Error('保存された学習記録の形式が正しくありません')
  return data
}

export const saveProgress = (p: Progress) => set(KEY, p)
