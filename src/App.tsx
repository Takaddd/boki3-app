import { useProgress } from './lib/useProgress'
import { useRoute } from './lib/useRoute'
import { useToday } from './lib/useToday'
import { Home } from './screens/Home'
import { Lesson } from './screens/Lesson'
import { Play } from './screens/Play'
import { Stats } from './screens/Stats'
import { Units } from './screens/Units'
import type { SessionKind } from './lib/types'

export function App() {
  const { progress, update, loadFailed, saveFailed } = useProgress()
  const [screen, arg] = useRoute()
  const today = useToday()

  if (loadFailed)
    return (
      <main>
        <h1>学習記録を読み込めませんでした</h1>
        <p>記録を守るため、アプリを止めています。電波を確かめて、もう一度読み込んでください。</p>
        <button className="primary" onClick={() => location.reload()}>もう一度読み込む</button>
      </main>
    )
  if (!progress) return <main><p className="muted">学習記録を読み込んでいます…</p></main>

  const props = { progress, update, today }
  return (
    <>
      {saveFailed && (
        <p className="alert" role="alert">
          学習記録を保存できませんでした。自動でやり直すので、アプリを開いたままにしてください。
        </p>
      )}
      {screen === 'units' ? <Units {...props} />
        : screen === 'lesson' ? <Lesson key={arg} unitId={arg} {...props} />
        : screen === 'play' ? <Play kind={arg as SessionKind} {...props} />
        : screen === 'stats' ? <Stats {...props} />
        : <Home {...props} />}
    </>
  )
}
