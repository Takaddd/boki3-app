import { useRegisterSW } from 'virtual:pwa-register/react'
import { problems, units } from '../lib/content'
import { dueReviews, isFinished, pickReview, pickToday } from '../lib/session'
import { go } from '../lib/useRoute'
import { unitStats } from '../lib/stats'
import type { SessionKind } from '../lib/types'
import type { ScreenProps } from './shared'

export function Home({ progress, update, today }: ScreenProps) {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()
  const saved = progress.sessions.today
  const session = saved?.date === today ? saved : undefined
  const finished = session !== undefined && isFinished(session)
  const due = dueReviews(progress, problems, today).length
  const solved = units.reduce((n, u) => n + unitStats(progress, problems, u.id).solved, 0)

  const start = (kind: SessionKind, ids: string[]) => {
    update((p) => ({ ...p, sessions: { ...p.sessions, [kind]: { date: today, ids, results: [] } } }))
    go(`play/${kind}`)
  }
  const startToday = () => {
    if (session && !finished) go('play/today')
    else start('today', pickToday(progress, problems, today))
  }

  return (
    <main className="home">
      <div className="home-top">
        <p className="muted">日商簿記3級</p>
        <h1>{finished ? '今日の3問、終わりました' : '今日の3問'}</h1>
        <p>
          {finished
            ? `${session.ids.length}問中${session.results.filter(Boolean).length}問正解。おつかれさまでした。`
            : session
              ? `あと${session.ids.length - session.results.length}問です。続きから始められます。`
              : due
                ? '復習1問と、新しい問題2問です。'
                : solved < problems.length
                  ? '新しい問題を3問解きます。'
                  : '全問を一巡しました。復習の3問です。'}
        </p>
      </div>
      <div className="home-actions">
        {needRefresh && (
          <button className="secondary" onClick={() => updateServiceWorker(true)}>新しい版に更新する</button>
        )}
        <button className="primary big" onClick={startToday}>
          {finished ? 'もう3問解く' : session ? '続きから始める' : '始める'}
        </button>
        {due > 0 && (session || due > 1) && (
          <button className="secondary" onClick={() => start('review', pickReview(progress, problems, today))}>
            復習だけ解く(残り{due}問)
          </button>
        )}
        <nav>
          <a href="#/units">単元一覧</a>
          <a href="#/stats">進捗</a>
        </nav>
        <p className="muted small">{problems.length}問中{solved}問に回答済み</p>
      </div>
    </main>
  )
}
