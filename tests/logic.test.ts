import { describe, expect, it } from 'vitest'
import { grade } from '../src/lib/grade'
import { addDays, emptyProgress, recordAnswer } from '../src/lib/progress'
import { continueToday, dueReviews, isFinished, pickReview, pickToday, pickUnit } from '../src/lib/session'
import { accountStats, unitStats } from '../src/lib/stats'
import { parseBackup } from '../src/lib/backup'
import { parseAmount } from '../src/lib/amount'
import type { ChoiceProblem, JournalProblem, Line, Problem, Progress } from '../src/lib/types'

const L = (account: string, amount: number): Line => ({ account, amount })
const journal = (id: string, unit = 'u1'): JournalProblem => ({
  id, unit, type: 'journal', difficulty: 1, syllabus: ['2022'], text: id,
  debit: [L('仕入', 200)], credit: [L('現金', 50), L('買掛金', 150)],
  choices: ['仕入', '現金', '買掛金', '未払金', '売掛金'], explanation: 'x',
  mistakes: { 未払金: '商品代は買掛金' },
})
const D = '2027-01-10'
const answer = (p: Progress, id: string, correct: boolean, date: string) =>
  recordAnswer(p, { id, date, correct, missed: correct ? [] : ['仕入'] })

describe('採点', () => {
  const p = journal('a')
  it('行の順番が違っても正解', () => {
    expect(grade(p, { debit: [L('仕入', 200)], credit: [L('買掛金', 150), L('現金', 50)] }))
      .toEqual({ correct: true, messages: [], missed: [] })
  })
  it('借方と貸方が逆', () => {
    const r = grade(p, { debit: p.credit, credit: p.debit })
    expect(r.correct).toBe(false)
    expect(r.messages[0]).toContain('左右が逆')
    expect(r.missed).toEqual(['仕入', '現金', '買掛金'])
  })
  it('金額だけ違う', () => {
    const r = grade(p, { debit: [L('仕入', 200)], credit: [L('現金', 60), L('買掛金', 140)] })
    expect(r.messages[0]).toContain('金額')
    expect(r.missed).toEqual(['現金', '買掛金'])
  })
  it('借方と貸方の合計が違うことを伝える', () => {
    const r = grade(p, { debit: [L('仕入', 200)], credit: [L('現金', 50), L('買掛金', 200)] })
    expect(r.messages.join()).toContain('合計')
  })
  it('科目の取り違えは問題ごとの説明を優先', () => {
    const r = grade(p, { debit: [L('仕入', 200)], credit: [L('現金', 50), L('未払金', 150)] })
    expect(r.messages[0]).toBe('商品代は買掛金')
    expect(r.missed).toEqual(['買掛金'])
  })
  it('説明がない取り違えは5要素で説明', () => {
    const r = grade(p, { debit: [L('仕入', 200)], credit: [L('現金', 50), L('売掛金', 150)] })
    expect(r.messages[0]).toContain('「売掛金」(資産)')
  })
  it('行の不足', () => {
    const r = grade(p, { debit: [L('仕入', 200)], credit: [L('現金', 200)] })
    expect(r.messages.join()).toContain('買掛金')
    expect(r.missed).toContain('買掛金')
  })
  it('同じ科目が両側に出る仕訳', () => {
    const q = { ...p, debit: [L('仕入', 80), L('繰越商品', 100)], credit: [L('繰越商品', 80), L('仕入', 100)] }
    expect(grade(q, { debit: q.debit, credit: q.credit }).correct).toBe(true)
    expect(grade(q, { debit: q.credit, credit: q.debit }).messages[0]).toContain('左右が逆')
    const r = grade(q, { debit: [q.debit[0]], credit: [q.credit[0]] })
    expect(r.correct).toBe(false)
    expect(r.messages.length).toBeGreaterThan(0)
  })
  it('わからないは全科目を苦手に数え、診断は出さない', () => {
    expect(grade(p, null)).toEqual({ correct: false, messages: [], missed: ['仕入', '現金', '買掛金'] })
  })
  it('4択', () => {
    const c: ChoiceProblem = { ...p, type: 'choice', answer: '現金', accounts: ['現金'] }
    expect(grade(c, '現金').correct).toBe(true)
    expect(grade(c, '未払金')).toEqual({ correct: false, messages: ['商品代は買掛金'], missed: ['現金'] })
  })
})

describe('間隔反復', () => {
  it('月と年をまたぐ日付', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-02-26', 3)).toBe('2027-03-01')
  })
  it('翌日→3日後→リストから外れて7日後に確認→終了', () => {
    let p = answer(emptyProgress(), 'a', false, D)
    expect(p.reviews.a).toEqual({ missedOn: D, streak: 0, due: '2027-01-11' })
    p = answer(p, 'a', true, '2027-01-11')
    expect(p.reviews.a).toMatchObject({ streak: 1, due: '2027-01-13' })
    p = answer(p, 'a', true, '2027-01-13')
    expect(p.reviews.a).toMatchObject({ streak: 2, due: '2027-01-17' })
    p = answer(p, 'a', true, '2027-01-17')
    expect(p.reviews.a).toBeUndefined()
  })
  it('途中や確認で間違えたら翌日からやり直し', () => {
    let p = answer(emptyProgress(), 'a', false, D)
    p = answer(p, 'a', true, '2027-01-11')
    p = answer(p, 'a', false, '2027-01-13')
    expect(p.reviews.a).toEqual({ missedOn: '2027-01-13', streak: 0, due: '2027-01-14' })
  })
  it('遅れて解いても、同じ日に続けて出さない', () => {
    let p = answer(emptyProgress(), 'a', false, D)
    p = answer(p, 'a', true, '2027-01-20')
    expect(p.reviews.a.due).toBe('2027-01-21')
  })
  it('期日前に正解しても進まない', () => {
    let p = answer(emptyProgress(), 'a', false, D)
    p = answer(p, 'a', true, D)
    expect(p.reviews.a).toMatchObject({ streak: 0, due: '2027-01-11' })
  })
  it('初回で正解した問題は復習に入らない', () => {
    expect(answer(emptyProgress(), 'a', true, D).reviews).toEqual({})
  })
})

describe('出題', () => {
  const ps: Problem[] = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => journal(id, i < 3 ? 'u1' : 'u2'))
  it('初日は新しい問題を単元順に3問', () => {
    expect(pickToday(emptyProgress(), ps, D)).toEqual(['a', 'b', 'c'])
  })
  it('復習があれば復習1問+新しい2問、期日が古い順', () => {
    let p = answer(emptyProgress(), 'b', false, '2027-01-08')
    p = answer(p, 'a', false, '2027-01-07')
    expect(pickToday(p, ps, D)).toEqual(['a', 'c', 'd'])
    expect(dueReviews(p, ps, D)).toEqual(['a', 'b'])
  })
  it('新しい問題がなくなれば復習、その次に昔解いた問題で3問にする', () => {
    let p = emptyProgress()
    ps.forEach((q, i) => { p = answer(p, q.id, true, `2027-01-0${i + 1}`) })
    p = answer(p, 'f', false, '2027-01-08')
    expect(pickToday(p, ps, D)).toEqual(['f', 'a', 'b'])
  })
  it('削除された問題の記録が残っていても出題しない', () => {
    const p = answer(emptyProgress(), 'gone', false, '2027-01-01')
    expect(dueReviews(p, ps, D)).toEqual([])
    expect(pickToday(p, ps, D)).toEqual(['a', 'b', 'c'])
  })
  it('解き終えるたびに次の問題が続き、同じ日の結果は積み上がる', () => {
    let p = continueToday(emptyProgress(), ps, D)
    expect(p.sessions.today).toEqual({ date: D, ids: ['a', 'b', 'c'], results: [] })
    expect(continueToday(p, ps, D)).toBe(p) // 途中なら変えない
    for (const id of ['a', 'b', 'c']) p = answer(p, id, true, D)
    p = continueToday({ ...p, sessions: { today: { ...p.sessions.today!, results: [true, true, true] } } }, ps, D)
    expect(p.sessions.today).toEqual({ date: D, ids: ['a', 'b', 'c', 'd', 'e', 'f'], results: [true, true, true] })
  })
  it('日付が変われば、途中でも選び直す', () => {
    const p = continueToday(emptyProgress(), ps, D)
    expect(continueToday(p, ps, '2027-01-11').sessions.today!.date).toBe('2027-01-11')
  })
  it('全問が明日以降の復習待ちなら、何も足さずに終わる', () => {
    let p = emptyProgress()
    for (const q of ps) p = answer(p, q.id, false, D)
    expect(isFinished(continueToday(p, ps, D).sessions.today!)).toBe(true)
  })
  it('復習だけのときは、期日の来た全問を出す', () => {
    let p = emptyProgress()
    for (const q of ps) p = answer(p, q.id, false, '2027-01-01')
    expect(pickReview(p, ps, D)).toHaveLength(6)
  })
  it('単元の練習は未回答が先で、その単元の全問', () => {
    const p = answer(emptyProgress(), 'a', true, D)
    expect(pickUnit(p, ps, 'u1')).toEqual(['b', 'c', 'a'])
    expect(pickUnit(emptyProgress(), [...ps, ...'ghijk'].map((x) => typeof x === 'string' ? journal(x) : x), 'u1')).toHaveLength(8)
  })
})

describe('集計', () => {
  const ps = [journal('a'), journal('b', 'u2')]
  it('単元ごとの正答率と回答済み数', () => {
    let p = answer(emptyProgress(), 'a', false, D)
    p = answer(p, 'a', true, D)
    expect(unitStats(p, ps, 'u1')).toEqual({ total: 1, solved: 1, attempts: 2, correct: 1 })
    expect(unitStats(p, ps, 'u2')).toEqual({ total: 1, solved: 0, attempts: 0, correct: 0 })
  })
  it('苦手科目はミスの多い順に最大5件、ミスのない科目は出さない', () => {
    let p = recordAnswer(emptyProgress(), { id: 'a', date: D, correct: false, missed: ['買掛金', '仕入'] })
    p = recordAnswer(p, { id: 'b', date: D, correct: false, missed: ['買掛金'] })
    p = recordAnswer(p, { id: 'gone', date: D, correct: false, missed: ['現金'] })
    expect(accountStats(p, ps)).toEqual([
      { account: '買掛金', missed: 2, seen: 2 },
      { account: '仕入', missed: 1, seen: 2 },
    ])
  })
})

describe('バックアップ', () => {
  it('書き出した記録を読み戻せる', () => {
    const p = answer(emptyProgress(), 'a', false, D)
    expect(parseBackup(JSON.stringify(p))).toEqual(p)
  })
  it.each(['', 'abc', 'null', '{}', '{"version":2}', '{"version":1,"attempts":[1],"reviews":{},"lessonsRead":[],"sessions":{}}',
    '{"version":1,"attempts":[],"reviews":{"a":{}},"lessonsRead":[],"sessions":{}}'])('壊れた内容は拒否: %s', (s) => {
    expect(() => parseBackup(s)).toThrow()
  })
})

describe('金額の入力', () => {
  it.each([['1,200', 1200], ['１２３', 123], ['0050', 50], ['', null], ['円', null], ['-5', 5]])('%s', (s, n) => {
    expect(parseAmount(s)).toBe(n)
  })
})
