import { problems, units } from '../lib/content'
import { pickUnit } from '../lib/session'
import type { Unit } from '../lib/types'
import { go } from '../lib/useRoute'
import { Entry, Header, type ScreenProps } from './shared'

export function LessonBody({ unit }: { unit: Unit }) {
  return (
    <div className="lesson">
      {unit.lesson.map((b, i) => {
        switch (b.type) {
          case 'h': return <h2 key={i}>{b.text}</h2>
          case 'p': return <p key={i}>{b.text}</p>
          case 'point': return <p key={i} className="point">{b.text}</p>
          case 'entry':
            return (
              <figure key={i}>
                <figcaption>例：{b.text}</figcaption>
                <Entry debit={b.debit} credit={b.credit} />
              </figure>
            )
          case 'table':
            return (
              <table key={i}>
                <thead><tr>{b.rows[0].map((c) => <th key={c}>{c}</th>)}</tr></thead>
                <tbody>
                  {b.rows.slice(1).map((r) => (
                    <tr key={r[0]}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            )
        }
      })}
    </div>
  )
}

export const markRead = (read: string[], id: string) => (read.includes(id) ? read : [...read, id])

export function Lesson({ unitId, progress, update, today }: ScreenProps & { unitId: string }) {
  const unit = units.find((u) => u.id === unitId)
  if (!unit)
    return <main><Header title="単元が見つかりません" back="units" /></main>

  const start = () => {
    const ids = pickUnit(progress, problems, unit.id)
    update((p) => ({
      ...p,
      lessonsRead: markRead(p.lessonsRead, unit.id),
      sessions: { ...p.sessions, unit: { date: today, ids, results: [] } },
    }))
    go('play/unit')
  }
  return (
    <main className="with-bar">
      <Header title={unit.title} back="units" />
      <LessonBody unit={unit} />
      <div className="bar"><button className="primary" onClick={start}>問題へ進む</button></div>
    </main>
  )
}
