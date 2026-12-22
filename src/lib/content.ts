import accountsJson from '../data/accounts.json'
import { SYLLABUS } from '../config'
import type { Account, Problem, Unit } from './types'

// ファイル名の番号順が、そのまま単元の順番になる。
const inOrder = <T,>(files: Record<string, T>): T[] =>
  Object.keys(files).sort().map((path) => files[path])

export const accounts: Account[] = accountsJson
export const units = inOrder(
  import.meta.glob<Unit>('../data/lessons/*.json', { eager: true, import: 'default' }),
)
export const allProblems = inOrder(
  import.meta.glob<Problem[]>('../data/problems/*.json', { eager: true, import: 'default' }),
).flat()
export const problems = allProblems.filter((p) => p.syllabus.includes(SYLLABUS))

const problemById = new Map(problems.map((p) => [p.id, p]))
const elementByName = new Map(accounts.map((a) => [a.name, a.element]))
const accountOrder = new Map(accounts.map((a, i) => [a.name, i]))

export const findProblem = (id: string) => problemById.get(id)
export const elementOf = (account: string) => elementByName.get(account) ?? ''
/** 並び順が正解のヒントにならないよう、常に科目一覧の順に並べる。 */
export const sortAccounts = (names: string[]) =>
  [...names].sort((a, b) => (accountOrder.get(a) ?? 0) - (accountOrder.get(b) ?? 0))
