import { useCallback, useEffect, useRef, useState } from 'react'
import { loadProgress, saveProgress } from '@platform'
import { emptyProgress } from './progress'
import type { Progress } from './types'

export type Update = (change: (p: Progress) => Progress) => void

const RETRY_MS = 8000

export function useProgress() {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const latest = useRef<Progress>(emptyProgress())
  const changes = useRef(0)

  const save = useCallback(() => {
    saveProgress(latest.current).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    )
  }, [])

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
    changes.current++
    latest.current = change(latest.current)
    setProgress(latest.current)
    save()
  }, [])

  // 別の端末で進めた記録を、画面に戻ったときに取り込む。その間に解答したら取り込まない。
  useEffect(() => {
    if (!progress || saveFailed) return
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      const before = changes.current
      loadProgress().then(
        (p) => {
          if (changes.current !== before) return
          latest.current = p
          setProgress(p)
        },
        () => {}, // 読めなければ、手元の記録のまま続ける。
      )
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [progress === null, saveFailed])

  useEffect(() => {
    if (!saveFailed) return
    const timer = setInterval(save, RETRY_MS)
    window.addEventListener('online', save)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', save)
    }
  }, [saveFailed])

  return { progress, update, loadFailed, saveFailed }
}
