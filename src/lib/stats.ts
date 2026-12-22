import { accountsOf } from './grade'
import type { Problem, Progress } from './types'

export function unitStats(p: Progress, problems: Problem[], unit: string) {
  const ids = new Set(problems.filter((q) => q.unit === unit).map((q) => q.id))
  const attempts = p.attempts.filter((a) => ids.has(a.id))
  return {
    total: ids.size,
    solved: new Set(attempts.map((a) => a.id)).size,
    attempts: attempts.length,
    correct: attempts.filter((a) => a.correct).length,
  }
}

export function dayStats(p: Progress, day: string) {
  const attempts = p.attempts.filter((a) => a.date === day)
  return { solved: attempts.length, correct: attempts.filter((a) => a.correct).length }
}

export function accountStats(p: Progress, problems: Problem[], limit = 5) {
  const byId = new Map(problems.map((q) => [q.id, q]))
  const stats = new Map<string, { account: string; missed: number; seen: number }>()
  for (const attempt of p.attempts) {
    const problem = byId.get(attempt.id)
    if (!problem) continue
    for (const account of accountsOf(problem)) {
      const s = stats.get(account) ?? { account, missed: 0, seen: 0 }
      s.seen++
      if (attempt.missed.includes(account)) s.missed++
      stats.set(account, s)
    }
  }
  return [...stats.values()]
    .filter((s) => s.missed > 0)
    .sort((a, b) => b.missed - a.missed || b.missed / b.seen - a.missed / a.seen)
    .slice(0, limit)
}
