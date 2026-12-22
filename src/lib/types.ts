export interface Line {
  account: string
  amount: number
}

interface ProblemBase {
  id: string
  unit: string
  difficulty: 1 | 2 | 3
  /** 出題対象の区分(適用開始年度)。 */
  syllabus: string[]
  text: string
  choices: string[]
  explanation: string
  /** 誤って選んだ選択肢ごとの説明。 */
  mistakes?: Record<string, string>
}

export interface JournalProblem extends ProblemBase {
  type: 'journal'
  debit: Line[]
  credit: Line[]
}

export interface ChoiceProblem extends ProblemBase {
  type: 'choice'
  answer: string
  /** この問題が扱う勘定科目。苦手科目の集計に使う。 */
  accounts: string[]
}

export type Problem = JournalProblem | ChoiceProblem

export interface Account {
  name: string
  element: string
  aliases?: string[]
}

export type LessonBlock =
  | { type: 'p' | 'h' | 'point'; text: string }
  | { type: 'table'; rows: string[][] }
  | { type: 'entry'; text: string; debit: Line[]; credit: Line[] }

export interface Unit {
  id: string
  title: string
  summary: string
  lesson: LessonBlock[]
}

export interface JournalAnswer {
  debit: Line[]
  credit: Line[]
}

export interface GradeResult {
  correct: boolean
  messages: string[]
  /** 正しく使えなかった科目。 */
  missed: string[]
}

export interface Attempt {
  id: string
  date: string
  correct: boolean
  missed: string[]
}

export interface ReviewItem {
  /** 最後に間違えた日。 */
  missedOn: string
  streak: 0 | 1 | 2
  due: string
}

export type SessionKind = 'today' | 'review' | 'unit'

export interface Session {
  date: string
  ids: string[]
  results: boolean[]
}

export interface Progress {
  version: 1
  attempts: Attempt[]
  reviews: Record<string, ReviewItem>
  lessonsRead: string[]
  sessions: Partial<Record<SessionKind, Session>>
}
