import { useState, type ChangeEvent } from 'react'
import { HAS_BACKUP } from '@platform'
import { parseBackup } from '../lib/backup'
import { problems, units } from '../lib/content'
import { accountStats, unitStats } from '../lib/stats'
import { Header, type ScreenProps } from './shared'

export function Stats({ progress, update, today }: ScreenProps) {
  const weak = accountStats(progress, problems)
  const [message, setMessage] = useState('')

  const exportFile = async () => {
    const name = `boki3-${today}.json`
    const file = new File([JSON.stringify(progress)], name, { type: 'application/json' })
    // ホーム画面のアプリではダウンロードが使いにくいため、共有画面を優先する。
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const data = parseBackup(await file.text())
      if (confirm(`今の記録(解答${progress.attempts.length}回)を、ファイルの記録(解答${data.attempts.length}回)に置き換えますか？`)) {
        update(() => data)
        setMessage('記録を読み込みました。')
      }
    } catch {
      setMessage('読み込めませんでした。このアプリで書き出したファイルを選んでください。今の記録はそのままです。')
    } finally {
      input.value = ''
    }
  }

  return (
    <main>
      <Header title="進捗" />
      <section>
        <h2>苦手な勘定科目</h2>
        {weak.length ? (
          <ol className="weak">
            {weak.map((w) => (
              <li key={w.account}><b>{w.account}</b><span className="muted">{w.seen}回中{w.missed}回ミス</span></li>
            ))}
          </ol>
        ) : (
          <p className="muted">まだありません。間違えた科目が、多い順に5つまで出ます。</p>
        )}
      </section>
      <section>
        <h2>単元ごとの正答率</h2>
        <ul className="rates">
          {units.map((u) => {
            const s = unitStats(progress, problems, u.id)
            const rate = s.attempts ? Math.round((s.correct / s.attempts) * 100) : null
            return (
              <li key={u.id}>
                <span>{u.title}</span>
                <b>{rate === null ? '未回答' : `${rate}%`}</b>
                <progress value={rate ?? 0} max={100} aria-label={`${u.title}の正答率`} />
                <span className="muted small">{s.total}問中{s.solved}問に回答済み</span>
              </li>
            )
          })}
        </ul>
      </section>
      {HAS_BACKUP && (
        <section>
          <h2>記録のバックアップ</h2>
          <p className="muted small">記録はこの端末の中だけにあります。ときどき書き出しておくと安心です。</p>
          <button className="secondary" onClick={exportFile}>ファイルに書き出す</button>
          <label className="secondary">
            ファイルから読み込む
            <input type="file" accept=".json,application/json" onChange={importFile} />
          </label>
          {message && <p role="status">{message}</p>}
        </section>
      )}
    </main>
  )
}
