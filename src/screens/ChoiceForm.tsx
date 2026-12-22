import type { ChoiceProblem } from '../lib/types'

export function ChoiceForm({ problem, onSubmit }: { problem: ChoiceProblem; onSubmit: (a: string | null) => void }) {
  return (
    <div className="bar">
      {problem.choices.map((c) => (
        <button key={c} className="option" onClick={() => onSubmit(c)}>{c}</button>
      ))}
      <button className="link" onClick={() => onSubmit(null)}>わからない</button>
    </div>
  )
}
