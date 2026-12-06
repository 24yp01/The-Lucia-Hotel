import { createGlobalStyle } from 'styled-components'
import { color, font } from './theme.js'

export default createGlobalStyle`
  @font-face { font-family: 'Bookk Myungjo'; src: url('/fonts/BookkMyungjo-Lt.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
  @font-face { font-family: 'Bookk Myungjo'; src: url('/fonts/BookkMyungjo-Bd.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; }
  * { box-sizing: border-box; }
  html { background: ${color.black}; color: ${color.white}; }
  /* 손 커서가 켜진 환경에서는 기본 커서를 숨긴다 */
  html.has-hand, html.has-hand * { cursor: none !important; }
  /* 벨을 누르기 전에는 스크롤을 잠근다 */
  html[data-locked='true'], html[data-locked='true'] body { overflow: hidden; }
  body { margin: 0; font: 15px/1.7 ${font.serif}; -webkit-font-smoothing: antialiased; }
  button { font: inherit; color: inherit; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  }
`
