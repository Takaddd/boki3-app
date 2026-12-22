import { useAppUpdate } from '@platform'
import { problems, units } from '../lib/content'
import { continueToday, dueReviews, pickReview } from '../lib/session'
import { go } from '../lib/useRoute'
import { dayStats, unitStats } from '../lib/stats'
import type { ScreenProps } from './shared'

export function Home({ progress, update, today }: ScreenProps) {
  const applyUpdate = useAppUpdate()
  const { solved: solvedToday, correct } = dayStats(progress, today)
  const due = dueReviews(progress, problems, today).length
  const solved = units.reduce((n, u) => n + unitStats(progress, problems, u.id).solved, 0)

  const start = () => {
    update((p) => continueToday(p, problems, today))
    go('play-today')
  }
  const startReview = () => {
    const ids = pickReview(progress, problems, today)
    update((p) => ({ ...p, sessions: { ...p.sessions, review: { date: today, ids, results: [] } } }))
    go('play-review')
  }

  return (
    <main className="home">
      <div className="home-top">
        <p className="muted">日商簿記3級</p>
        <h1>{solvedToday ? `今日は${solvedToday}問解きました` : '1問から始めましょう'}</h1>
        <p>{solvedToday ? `${correct}問正解です。` : '好きなだけ解いて、いつでもやめられます。'}</p>
        {due > 0 && <p>復習が{due}問あります。新しい問題に混ぜて出します。</p>}
      </div>
      <div className="home-actions">
        {applyUpdate && (
          <button className="secondary" onClick={applyUpdate}>新しい版に更新する</button>
        )}
        <button className="primary big" onClick={start}>{solvedToday ? '続きを解く' : '始める'}</button>
        {due > 0 && (
          <button className="secondary" onClick={startReview}>復習だけ解く({due}問)</button>
        )}
        <nav>
          <a href="#units">単元一覧</a>
          <a href="#stats">進捗</a>
        </nav>
        <p className="muted small">{problems.length}問中{solved}問に回答済み</p>
      </div>
    </main>
  )
}
