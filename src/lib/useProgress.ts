import { useCallback, useEffect, useRef, useState } from 'react'
import { emptyProgress } from './progress'
import { loadProgress, saveProgress } from './store'
import type { Progress } from './types'

export type Update = (change: (p: Progress) => Progress) => void

export function useProgress() {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const latest = useRef<Progress>(emptyProgress())

  useEffect(() => {
    loadProgress().then(
      (p) => {
        latest.current = p
        setProgress(p)
      },
      () => setLoadFailed(true),
    )
    // 端末の空き容量が減っても消されにくくなるよう頼んでおく(断られても動作は同じ)。
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  const update = useCallback<Update>((change) => {
    latest.current = change(latest.current)
    setProgress(latest.current)
    saveProgress(latest.current).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    )
  }, [])

  return { progress, update, loadFailed, saveFailed }
}
