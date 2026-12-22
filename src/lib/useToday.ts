import { useEffect, useState } from 'react'
import { toDay } from './progress'

/** 開いたまま日付が変わっても、画面に戻ったときに更新する。 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toDay(new Date()))
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  return today
}
