import { useEffect, useState } from 'react'

const parse = () => location.hash.replace(/^#\/?/, '').split('/')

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

export const go = (path: string) => {
  location.hash = `/${path}`
}
/** 履歴に残さず移動する(終えた問題へ「戻る」で入らないように)。 */
export const replaceWith = (path: string) => location.replace(`#/${path}`)
