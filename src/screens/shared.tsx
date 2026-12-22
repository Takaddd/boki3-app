import type { Update } from '../lib/useProgress'
import type { Line, Progress } from '../lib/types'

export interface ScreenProps {
  progress: Progress
  update: Update
  today: string
}

export const yen = (n: number) => n.toLocaleString('ja-JP')

export function Header({ title, back = 'home' }: { title: string; back?: string }) {
  return (
    <header>
      <a className="back" href={`#${back}`} aria-label="戻る">‹</a>
      <h1>{title}</h1>
    </header>
  )
}

/** 左右2列の仕訳。左が借方、右が貸方。 */
export function Entry({ debit, credit }: { debit: Line[]; credit: Line[] }) {
  const side = (label: string, lines: Line[]) => (
    <div>
      <span className="side-label">{label}</span>
      {lines.map((l, i) => (
        <p key={i}>
          <span>{l.account}</span>
          <b>{yen(l.amount)}</b>
        </p>
      ))}
    </div>
  )
  return (
    <div className="entry">
      {side('借方(左)', debit)}
      {side('貸方(右)', credit)}
    </div>
  )
}
