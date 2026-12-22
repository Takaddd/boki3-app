import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { sortAccounts } from '../lib/content'
import { parseAmount } from '../lib/amount'
import type { JournalAnswer, JournalProblem } from '../lib/types'
import { yen } from './shared'

type Side = 'debit' | 'credit'
interface Row { id: number; account: string; amount: number | null }

const SIDES: [Side, string][] = [['debit', '借方(左)'], ['credit', '貸方(右)']]
const MAX_ROWS = 5

export function JournalForm({ problem, onSubmit }: { problem: JournalProblem; onSubmit: (a: JournalAnswer | null) => void }) {
  const nextId = useRef(2)
  const [rows, setRows] = useState<Record<Side, Row[]>>({
    debit: [{ id: 0, account: '', amount: null }],
    credit: [{ id: 1, account: '', amount: null }],
  })
  const [picking, setPicking] = useState<{ side: Side; id: number } | null>(null)
  const [notice, setNotice] = useState('')
  const inputs = useRef(new Map<number, HTMLInputElement>())

  const change = (side: Side, id: number, patch: Partial<Row>) => {
    setNotice('')
    setRows((r) => ({ ...r, [side]: r[side].map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
  }
  const add = (side: Side) => {
    const row = { id: nextId.current++, account: '', amount: null }
    setRows((r) => ({ ...r, [side]: [...r[side], row] }))
  }
  const remove = (side: Side, id: number) =>
    setRows((r) => ({ ...r, [side]: r[side].filter((x) => x.id !== id) }))

  const pick = (account: string) => {
    const { side, id } = picking!
    const empty = rows[side].find((r) => r.id === id)?.amount === null
    // iPhoneでキーボードを開くには、タップの処理中に続けて focus する必要がある。
    flushSync(() => {
      change(side, id, { account })
      setPicking(null)
    })
    if (empty) inputs.current.get(id)?.focus()
  }

  const submit = () => {
    const all = [...rows.debit, ...rows.credit]
    if (all.some((r) => !r.account || !r.amount)) {
      setNotice('すべての行に、科目と金額を入れてください。使わない行は消せます。')
      return
    }
    const lines = (side: Side) => rows[side].map((r) => ({ account: r.account, amount: r.amount! }))
    onSubmit({ debit: lines('debit'), credit: lines('credit') })
  }

  return (
    <>
      <div className="sides">
        {SIDES.map(([side, label]) => (
          <fieldset key={side}>
            <legend>{label}</legend>
            {rows[side].map((row, i) => (
              <div className="row" key={row.id}>
                <button
                  className={row.account ? 'pick' : 'pick empty'}
                  onClick={() => setPicking({ side, id: row.id })}
                >
                  {row.account || '科目を選ぶ'}
                </button>
                <input
                  ref={(el) => {
                    if (el) inputs.current.set(row.id, el)
                    else inputs.current.delete(row.id)
                  }}
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint="done"
                  placeholder="金額"
                  aria-label={`${label} ${i + 1}行目の金額`}
                  value={row.amount === null ? '' : yen(row.amount)}
                  onChange={(e) => change(side, row.id, { amount: parseAmount(e.target.value) })}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
                {rows[side].length > 1 && (
                  <button className="remove" aria-label={`${label} ${i + 1}行目を消す`} onClick={() => remove(side, row.id)}>× この行を消す</button>
                )}
              </div>
            ))}
            {rows[side].length < MAX_ROWS && (
              <button className="link" aria-label={`${label}に行を追加`} onClick={() => add(side)}>＋ 行を追加</button>
            )}
          </fieldset>
        ))}
      </div>
      <div className="bar">
        {notice && <p className="notice" role="alert">{notice}</p>}
        <button className="primary" onClick={submit}>解答する</button>
        <button className="link" onClick={() => onSubmit(null)}>わからない</button>
      </div>
      {picking && (
        <div className="sheet-back" onClick={() => setPicking(null)}>
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="勘定科目を選ぶ"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === 'Escape' && setPicking(null)}
          >
            <p className="muted small">{picking.side === 'debit' ? '借方(左)' : '貸方(右)'}の科目</p>
            <div className="sheet-grid">
              {sortAccounts(problem.choices).map((c, i) => (
                <button key={c} className="option" autoFocus={i === 0} onClick={() => pick(c)}>{c}</button>
              ))}
            </div>
            <button className="link" onClick={() => setPicking(null)}>閉じる</button>
          </div>
        </div>
      )}
    </>
  )
}
