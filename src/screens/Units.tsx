import { problems, units } from '../lib/content'
import { unitStats } from '../lib/stats'
import { Header, type ScreenProps } from './shared'

export function Units({ progress }: ScreenProps) {
  return (
    <main>
      <Header title="単元一覧" />
      <ol className="unit-list">
        {units.map((u, i) => {
          const s = unitStats(progress, problems, u.id)
          return (
            <li key={u.id}>
              <a href={`#/lesson/${u.id}`}>
                <span className="unit-no">{i + 1}</span>
                <span>
                  <b>{u.title}</b>
                  <span className="muted small">{u.summary}</span>
                  <span className="muted small">
                    {progress.lessonsRead.includes(u.id) ? '解説は既読' : '解説は未読'}・{s.total}問中{s.solved}問に回答済み
                  </span>
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
