import { useState } from 'react'
import { findProblem, problems, units } from '../lib/content'
import { grade } from '../lib/grade'
import { recordAnswer } from '../lib/progress'
import { continueToday, isFinished } from '../lib/session'
import { dayStats } from '../lib/stats'
import type { GradeResult, JournalAnswer, Problem, SessionKind } from '../lib/types'
import { replaceWith } from '../lib/useRoute'
import { ChoiceForm } from './ChoiceForm'
import { JournalForm } from './JournalForm'
import { LessonBody, markRead } from './Lesson'
import { Entry, Header, type ScreenProps } from './shared'

type Answer = JournalAnswer | string | null
interface Answered { problem: Problem; answer: Answer; result: GradeResult; position: number }

export function Play({ kind, progress, update, today }: ScreenProps & { kind: SessionKind }) {
  const [answered, setAnswered] = useState<Answered | null>(null)
  const session = progress.sessions[kind]
  const home = kind === 'unit' ? 'units' : 'home'

  if (!session?.ids.length)
    return <main><Header title="問題がありません" /><p>ホームから始めてください。</p></main>

  const total = session.ids.length
  if (!answered && isFinished(session)) {
    const wrong = session.results.filter((ok) => !ok).length
    return (
      <main className="with-bar">
        <h1>おつかれさまでした</h1>
        {kind === 'today' && <p>今日解ける問題はこれで全部です。残りは明日からの復習に出ます。</p>}
        <p className="score">{total}問中 <b>{total - wrong}</b>問正解</p>
        <p>{wrong ? `間違えた${wrong}問は、明日から復習に出ます。` : '全問正解です。'}</p>
        <div className="bar">
          <button className="primary" onClick={() => replaceWith(home)}>
            {kind === 'unit' ? '単元一覧へ戻る' : 'ホームへ戻る'}
          </button>
        </div>
      </main>
    )
  }

  const position = answered?.position ?? session.results.length
  const problem = answered?.problem ?? findProblem(session.ids[position])
  const bar = (
    <div className="progress">
      <a className="back" href={`#${home}`} aria-label="中断する">‹</a>
      {kind === 'today' ? (
        <span className="small">今日{dayStats(progress, today).solved + (answered ? 0 : 1)}問目</span>
      ) : (
        <>
          <progress value={position + (answered ? 1 : 0)} max={total} aria-label="進み具合" />
          <span className="small">{position + 1}/{total}</span>
        </>
      )}
    </div>
  )

  // 途中でデータの更新により問題がなくなった場合は、この回を打ち切る。
  if (!problem) {
    const stop = () => {
      update((p) => ({
        ...p,
        sessions: { ...p.sessions, [kind]: { ...session, ids: session.ids.slice(0, position) } },
      }))
      replaceWith(home)
    }
    return (
      <main>
        <h1>この問題は、更新でなくなりました</h1>
        <button className="primary" onClick={stop}>戻る</button>
      </main>
    )
  }

  const unit = units.find((u) => u.id === problem.unit)!
  if (!answered && !progress.lessonsRead.includes(unit.id))
    return (
      <main className="with-bar">
        {bar}
        <p className="muted small">はじめての単元です。先に3分の解説を読みましょう。</p>
        <h1>{unit.title}</h1>
        <LessonBody unit={unit} />
        <div className="bar">
          <button
            className="primary"
            onClick={() => {
              update((p) => ({ ...p, lessonsRead: markRead(p.lessonsRead, unit.id) }))
              window.scrollTo(0, 0)
            }}
          >
            問題へ進む
          </button>
        </div>
      </main>
    )

  const submit = (answer: Answer) => {
    const result = grade(problem, answer)
    setAnswered({ problem, answer, result, position })
    update((p) => {
      const next = recordAnswer(p, {
        id: problem.id, date: today, correct: result.correct, missed: result.missed,
      })
      const results = [...session.results, result.correct]
      return { ...next, sessions: { ...next.sessions, [kind]: { ...session, results } } }
    })
    window.scrollTo(0, 0)
  }

  const last = position + 1 === total
  const next = () => {
    if (kind === 'today') update((p) => continueToday(p, problems, today))
    setAnswered(null)
    window.scrollTo(0, 0)
  }

  return (
    <main className="with-bar">
      {bar}
      <p className="muted small">{unit.title}・難易度 {'★'.repeat(problem.difficulty)}{'☆'.repeat(3 - problem.difficulty)}</p>
      <p className="question">{problem.text}</p>
      {answered ? (
        <Feedback {...answered} onNext={next} onQuit={() => replaceWith(home)} last={last && kind !== 'today'} />
      ) : problem.type === 'journal' ? (
        <JournalForm key={problem.id} problem={problem} onSubmit={submit} />
      ) : (
        <ChoiceForm key={problem.id} problem={problem} onSubmit={submit} />
      )}
    </main>
  )
}

function Feedback({ problem, answer, result, onNext, onQuit, last }: Answered & { onNext: () => void; onQuit: () => void; last: boolean }) {
  return (
    <>
      <section className={result.correct ? 'feedback ok' : 'feedback ng'} role="status">
        <h2>{result.correct ? '○ 正解' : answer === null ? '答えを確認しましょう' : '× 不正解'}</h2>
        {result.messages.length > 0 && (
          <>
            <h3>どこがずれている？</h3>
            {result.messages.map((m) => <p key={m}>{m}</p>)}
          </>
        )}
      </section>
      {!result.correct && answer !== null && (
        <section>
          <h3>あなたの答え</h3>
          {typeof answer === 'string' ? <p>{answer}</p> : <Entry {...answer} />}
        </section>
      )}
      <section>
        <h3>正しい答え</h3>
        {problem.type === 'journal' ? <Entry debit={problem.debit} credit={problem.credit} /> : <p><b>{problem.answer}</b></p>}
        <p>{problem.explanation}</p>
      </section>
      <div className="bar">
        <button className="primary" onClick={onNext} autoFocus>{last ? '結果を見る' : '次の問題へ'}</button>
        {!last && <button className="link" onClick={onQuit}>ここで終わる</button>}
      </div>
    </>
  )
}
