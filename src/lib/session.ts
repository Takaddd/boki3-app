import type { Problem, Progress, Session } from './types'

export const TODAY_SIZE = 3
const NEW_WITH_REVIEW = 2
export const PRACTICE_SIZE = 5

const attemptedIds = (p: Progress) => new Set(p.attempts.map((a) => a.id))

/** 最後に解いたのが古い順。 */
function byOldest(p: Progress, problems: Problem[]): string[] {
  const last = new Map(p.attempts.map((a, i) => [a.id, i]))
  return problems
    .filter((q) => last.has(q.id))
    .map((q) => q.id)
    .sort((a, b) => last.get(a)! - last.get(b)!)
}

export function dueReviews(p: Progress, problems: Problem[], today: string): string[] {
  return problems
    .map((q) => q.id)
    .filter((id) => p.reviews[id]?.due <= today)
    .sort((a, b) => p.reviews[a].due.localeCompare(p.reviews[b].due))
}

export function pickToday(p: Progress, problems: Problem[], today: string): string[] {
  const done = attemptedIds(p)
  const due = dueReviews(p, problems, today)
  const fresh = problems.filter((q) => !done.has(q.id)).map((q) => q.id)
  const picked = [...due.slice(0, 1), ...fresh.slice(0, due.length ? NEW_WITH_REVIEW : TODAY_SIZE)]
  // 残りを、期日の来た復習、昔解いた問題(復習予定のないもの)の順で埋める。
  const filler = [...due, ...byOldest(p, problems).filter((id) => !p.reviews[id])]
  return [...new Set([...picked, ...filler])].slice(0, TODAY_SIZE)
}

export function pickReview(p: Progress, problems: Problem[], today: string): string[] {
  return dueReviews(p, problems, today).slice(0, PRACTICE_SIZE)
}

export function pickUnit(p: Progress, problems: Problem[], unit: string): string[] {
  const inUnit = problems.filter((q) => q.unit === unit)
  const done = attemptedIds(p)
  const fresh = inUnit.filter((q) => !done.has(q.id)).map((q) => q.id)
  return [...fresh, ...byOldest(p, inUnit)].slice(0, PRACTICE_SIZE)
}

export const isFinished = (s: Session) => s.results.length >= s.ids.length
