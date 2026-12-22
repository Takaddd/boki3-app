import type { Progress } from './types'

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isList = (v: unknown, type: string) => Array.isArray(v) && v.every((x) => typeof x === type)

const isAttempt = (v: unknown) =>
  isObj(v) && typeof v.id === 'string' && isDay(v.date) && typeof v.correct === 'boolean' && isList(v.missed, 'string')
const isReview = (v: unknown) =>
  isObj(v) && isDay(v.missedOn) && isDay(v.due) && [0, 1, 2].includes(v.streak as number)
const isSession = (v: unknown) =>
  isObj(v) && isDay(v.date) && isList(v.ids, 'string') && isList(v.results, 'boolean')

export function isProgress(v: unknown): v is Progress {
  return (
    isObj(v) && v.version === 1 &&
    Array.isArray(v.attempts) && v.attempts.every(isAttempt) &&
    isObj(v.reviews) && Object.values(v.reviews).every(isReview) &&
    isList(v.lessonsRead, 'string') &&
    isObj(v.sessions) && Object.values(v.sessions).every(isSession)
  )
}

/** 形式が違えば例外を投げる。今の記録は呼び出し側で保たれる。 */
export function parseBackup(text: string): Progress {
  const data: unknown = JSON.parse(text)
  if (!isProgress(data)) throw new Error('学習記録のファイルではありません')
  return data
}
