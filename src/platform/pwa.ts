import { get, set } from 'idb-keyval'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { isProgress } from '../lib/backup'
import { emptyProgress } from '../lib/progress'
import type { Progress } from '../lib/types'

/** 記録が端末内にしかないので、ファイルでのバックアップを用意する。 */
export const HAS_BACKUP = true

/** 新しい版があれば、更新する関数を返す。 */
export function useAppUpdate(): (() => void) | null {
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW()
  return ready ? () => updateServiceWorker(true) : null
}

const KEY = 'boki3-progress'

export async function loadProgress(): Promise<Progress> {
  const data = await get<unknown>(KEY)
  if (data === undefined) return emptyProgress()
  // 空の記録で上書きしてしまわないよう、読めない場合は止める。
  if (!isProgress(data)) throw new Error('保存された学習記録の形式が正しくありません')
  return data
}

export const saveProgress = (p: Progress) => set(KEY, p)
