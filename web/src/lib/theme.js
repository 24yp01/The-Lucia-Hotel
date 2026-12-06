import { useSyncExternalStore } from 'react'

/** 라이트/다크 — 컬렉션·소개·예약 화면에만 적용된다. 고른 값은 브라우저에 기억해 둔다. */
const KEY = 'lucia-theme'
const read = () => { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark' } catch { return 'dark' } }
let mode = read()
const subs = new Set()
export const setTheme = next => {
  mode = next
  try { localStorage.setItem(KEY, next) } catch { /* 저장이 막혀 있어도 계속 */ }
  subs.forEach(fn => fn())
}
export const useTheme = () => useSyncExternalStore(fn => { subs.add(fn); return () => subs.delete(fn) }, () => mode, () => 'dark')
/** 현재 모드에 맞는 그림 경로 */
export const themed = (name, theme) => (theme === 'dark' ? `/images/dark/${name}` : `/images/${name}`)
