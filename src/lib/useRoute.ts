import { useEffect, useState } from 'react'

// 例: #lesson-kihon → ['lesson', 'kihon']
const parse = () => location.hash.slice(1).split('-')

/** 画面の切り替えは URL の # 以降で行う。戻る操作もそのまま使える。 */
export function useRoute(): string[] {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => {
      setRoute(parse())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export const go = (name: string) => {
  location.hash = name
}

/** 履歴に残さず移動する(終えた問題へ「戻る」で入らないように)。 */
export const replaceWith = (name: string) => {
  history.replaceState(null, '', `#${name}`)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}
