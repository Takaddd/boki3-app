import { elementOf } from './content'
import type { GradeResult, JournalAnswer, JournalProblem, Line, Problem } from './types'

const key = (l: Line) => `${l.account}:${l.amount}`
const sameLines = (a: Line[], b: Line[]) =>
  a.map(key).sort().join('|') === b.map(key).sort().join('|')
const sum = (lines: Line[]) => lines.reduce((s, l) => s + l.amount, 0)
const accountsIn = (lines: Line[]) => lines.map((l) => l.account)
const without = (a: string[], b: string[]) => a.filter((x) => !b.includes(x))
const quote = (names: string[]) => names.map((n) => `「${n}」`).join('')
const withElement = (name: string) => `「${name}」(${elementOf(name)})`

export const accountsOf = (p: Problem): string[] => [
  ...new Set(p.type === 'journal' ? accountsIn([...p.debit, ...p.credit]) : p.accounts),
]

/** answer が null なら「わからない」。 */
export function grade(p: Problem, answer: JournalAnswer | string | null): GradeResult {
  if (answer === null) return { correct: false, messages: [], missed: accountsOf(p) }
  if (p.type === 'choice') {
    if (answer === p.answer) return { correct: true, messages: [], missed: [] }
    const hint = p.mistakes?.[answer as string]
    return { correct: false, messages: hint ? [hint] : [], missed: accountsOf(p) }
  }
  return gradeJournal(p, answer as JournalAnswer)
}

function gradeJournal(p: JournalProblem, a: JournalAnswer): GradeResult {
  if (sameLines(a.debit, p.debit) && sameLines(a.credit, p.credit))
    return { correct: true, messages: [], missed: [] }

  if (sameLines(a.debit, p.credit) && sameLines(a.credit, p.debit))
    return {
      correct: false,
      messages: ['科目と金額は合っていますが、左右が逆です。何が増えて何が減ったかを先に考えましょう。'],
      missed: accountsOf(p),
    }

  const missed = new Set<string>()
  for (const [expected, given] of [[p.debit, a.debit], [p.credit, a.credit]]) {
    const givenKeys = given.map(key)
    for (const line of expected) if (!givenKeys.includes(key(line))) missed.add(line.account)
  }

  const answered = [...accountsIn(a.debit), ...accountsIn(a.credit)]
  const extra = [...new Set(without(answered, accountsOf(p)))]
  const lacking = without(accountsOf(p), answered)
  const messages: string[] = []

  for (const name of extra) {
    const hint = p.mistakes?.[name]
    if (hint) messages.push(hint)
    else if (lacking.length)
      messages.push(`${withElement(name)}ではなく、${lacking.map(withElement).join('、')}を使う取引です。`)
    else messages.push(`${withElement(name)}は、この取引では動きません。`)
  }
  if (!extra.length && lacking.length) messages.push(`${quote(lacking)}の行が足りません。`)

  const wrongSide = accountsOf(p).filter(
    (n) =>
      answered.includes(n) &&
      (accountsIn(p.debit).includes(n) !== accountsIn(a.debit).includes(n) ||
        accountsIn(p.credit).includes(n) !== accountsIn(a.credit).includes(n)),
  )
  if (wrongSide.length)
    messages.push(`${quote(wrongSide)}を書く側(借方・貸方)が違います。増えたのか減ったのかを確かめましょう。`)

  if (!messages.length)
    messages.push(`科目と左右は合っています。${quote([...missed])}の金額を確かめましょう。`)
  if (messages.length < 2 && sum(a.debit) !== sum(a.credit))
    messages.push('借方と貸方の合計が一致していません。仕訳の左右の合計は必ず同じになります。')

  // 余分な行だけが間違いの場合は、そのまま正解の科目全体を対象にする。
  return {
    correct: false,
    messages: messages.slice(0, 2),
    missed: missed.size ? [...missed] : accountsOf(p),
  }
}
