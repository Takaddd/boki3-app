import type { Attempt, Progress, ReviewItem } from './types'

export const emptyProgress = (): Progress => ({
  version: 1, attempts: [], reviews: {}, lessonsRead: [], sessions: {},
})

const pad = (n: number) => String(n).padStart(2, '0')
/** 端末の時刻での日付(YYYY-MM-DD)。 */
export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return toDay(new Date(y, m - 1, d + n))
}

const later = (a: string, b: string) => (a > b ? a : b)

/** 誤答日から翌日・3日後に復習し、2回連続正解で外れる。7日後に1回だけ確認する。 */
function nextReview(item: ReviewItem | undefined, a: Attempt): ReviewItem | undefined {
  if (!a.correct) return { missedOn: a.date, streak: 0, due: addDays(a.date, 1) }
  if (!item || item.due > a.date) return item
  if (item.streak === 2) return undefined
  const streak = item.streak === 0 ? 1 : 2
  const due = later(addDays(item.missedOn, streak === 1 ? 3 : 7), addDays(a.date, 1))
  return { ...item, streak, due }
}

export function recordAnswer(p: Progress, attempt: Attempt): Progress {
  const { [attempt.id]: current, ...reviews } = p.reviews
  const next = nextReview(current, attempt)
  if (next) reviews[attempt.id] = next
  return { ...p, attempts: [...p.attempts, attempt], reviews }
}
