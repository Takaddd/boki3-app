import { describe, expect, it } from 'vitest'
import { accounts, allProblems, units } from '../src/lib/content'
import type { Line } from '../src/lib/types'

const names = new Set(accounts.map((a) => a.name))
const aliasesOf = new Map(accounts.map((a) => [a.name, a.aliases ?? []]))
const total = (lines: Line[]) => lines.reduce((sum, l) => sum + l.amount, 0)

function expectValidEntry(debit: Line[], credit: Line[]) {
  expect(debit.length).toBeGreaterThan(0)
  expect(credit.length).toBeGreaterThan(0)
  expect(total(debit), '借方合計と貸方合計').toBe(total(credit))
  for (const line of [...debit, ...credit]) {
    expect(names, line.account).toContain(line.account)
    expect(Number.isInteger(line.amount) && line.amount > 0, `${line.account}の金額`).toBe(true)
  }
}

describe('問題データ全体', () => {
  it('問題IDと勘定科目名に重複がない', () => {
    expect(new Set(allProblems.map((p) => p.id)).size).toBe(allProblems.length)
    expect(names.size).toBe(accounts.length)
  })

  it('問題文に重複がない', () => {
    expect(new Set(allProblems.map((p) => p.text)).size).toBe(allProblems.length)
  })

  it.each(units.map((u) => [u.title, u.id]))('%s: 10問以上ある', (_, id) => {
    expect(allProblems.filter((p) => p.unit === id).length).toBeGreaterThanOrEqual(10)
  })
})

describe('各問題', () => {
  it.each(allProblems.map((p) => [p.id, p] as const))('%s', (_, p) => {
    expect(units.map((u) => u.id)).toContain(p.unit)
    expect([1, 2, 3]).toContain(p.difficulty)
    expect(p.syllabus.length).toBeGreaterThan(0)
    expect(p.text.trim()).not.toBe('')
    expect(p.explanation.trim()).not.toBe('')
    expect(p.explanation.length, '解説は1〜3行').toBeLessThanOrEqual(75)
    expect(new Set(p.choices).size, '選択肢の重複').toBe(p.choices.length)
    for (const key of Object.keys(p.mistakes ?? {})) expect(p.choices).toContain(key)
    // 紙の手形・小切手は2027年度の区分から外れる
    if (/手形|小切手/.test(JSON.stringify(p))) expect(p.syllabus).not.toContain('2027')

    if (p.type === 'choice') {
      expect(p.choices).toContain(p.answer)
      expect(p.choices.length).toBeGreaterThanOrEqual(2)
      expect(Object.keys(p.mistakes ?? {})).not.toContain(p.answer)
      for (const a of p.accounts) expect(names, a).toContain(a)
      return
    }
    expectValidEntry(p.debit, p.credit)
    const used = [...p.debit, ...p.credit].map((l) => l.account)
    expect(p.choices.length).toBeGreaterThanOrEqual(5)
    expect(p.choices.length).toBeLessThanOrEqual(9)
    for (const c of p.choices) expect(names, c).toContain(c)
    for (const a of used) {
      expect(p.choices, '正解の科目が選択肢にある').toContain(a)
      for (const alias of aliasesOf.get(a)!)
        if (!used.includes(alias))
          expect(p.choices, '試験で正解になる別名を誤答にしない').not.toContain(alias)
    }
  })
})

describe('解説の仕訳例', () => {
  const entries = units.flatMap((u) =>
    u.lesson.flatMap((b) => (b.type === 'entry' ? [[u.id, b.text, b] as const] : [])),
  )
  it.each(entries)('%s: %s', (_unit, _text, b) => expectValidEntry(b.debit, b.credit))

  it.each(units.map((u) => [u.title, u] as const))('%s: 3分で読める長さ', (_, u) => {
    const text = u.lesson
      .map((b) => ('text' in b ? b.text : b.rows.flat().join('')))
      .join('')
    expect(text.length).toBeGreaterThan(250)
    expect(text.length).toBeLessThanOrEqual(1200)
  })
})
