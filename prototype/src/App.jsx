import React, { useEffect, useRef, useState } from 'react'
import styled, { createGlobalStyle, css } from 'styled-components'
import { color, reducedMotion } from './theme.js'
import HandCursor from './components/HandCursor.jsx'
import Reception from './components/Reception.jsx'
import Lobby from './components/Lobby.jsx'
import Lucia from './components/Lucia.jsx'
import Room from './components/Room.jsx'
import Key from './components/Key.jsx'

const Global = createGlobalStyle`
  * { box-sizing: border-box; }
  html { background: ${color.black}; color: ${color.white}; }
  html.has-hand, html.has-hand * { cursor: none !important; }
  body { margin: 0; font: 15px/1.7 'Noto Serif KR', Georgia, serif; }
  button, a { font: inherit; color: inherit; }
  button { cursor: pointer; }
  ::selection { color: ${color.black}; background: ${color.brand}; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  }
`
const Header = styled.header`
  position: fixed; z-index: 50; top: 0; left: 0; right: 0; padding: 20px clamp(18px, 5vw, 72px);
  display: flex; justify-content: space-between; align-items: center; gap: 12px; mix-blend-mode: difference;
  a { text-decoration: none; color: #fff; }
  nav { display: flex; gap: clamp(10px, 3vw, 34px); font-size: 12px; }
`
const Mark = styled.a`font-family: 'Cormorant Garamond', serif; font-size: clamp(16px, 2vw, 24px); letter-spacing: .02em; white-space: nowrap;`
const Curtain = styled.div`
  pointer-events: none; position: fixed; inset: 0; z-index: 80; display: grid; grid-template-columns: 1fr 1fr;
  visibility: ${p => p.$on ? 'visible' : 'hidden'};
  > div {
    background: url('/lace.png') center/250px, linear-gradient(90deg, #718898, #dce9ef 65%, #a6bac8);
    box-shadow: 0 0 58px #eef5f5b3;
    transition: transform .85s cubic-bezier(.7, 0, .2, 1);
    ${p => p.$closed ? css`transform: translateX(0);` : css`transform: translateX(-105%);`}
  }
  > div + div { ${p => p.$closed ? css`transform: translateX(0);` : css`transform: translateX(105%);`} }
`

export default function App() {
  const lobby = useRef(null)
  const room = useRef(null)
  const timers = useRef([])
  const [curtain, setCurtain] = useState('') // '' | 'closed' | 'open'
  const [night, setNight] = useState(false)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function jump(node, instant) {
    node.scrollIntoView({ behavior: instant || reducedMotion() ? 'instant' : 'smooth' })
  }

  /* 벨을 누르면 레이스 커튼이 닫히고, 로비로 넘어간 뒤 열린다 */
  function enter(done) {
    if (reducedMotion()) { jump(lobby.current, true); done(); return }
    timers.current = [
      setTimeout(() => setCurtain('closed'), 360),
      setTimeout(() => { jump(lobby.current, true); setCurtain('open') }, 1300),
      setTimeout(() => { setCurtain(''); done() }, 2250),
    ]
  }

  function toggleNight() {
    setNight(value => !value)
  }

  return <>
    <Global />
    <HandCursor night={night} />
    <Header>
      <Mark href="#reception">The Lucia Hotel</Mark>
      <nav aria-label="호텔 둘러보기">
        <a href="#lobby">로비</a>
        <a href="#lucia">루치아</a>
        <a href="#vigil">Vigil</a>
        <a href="#key">열쇠</a>
      </nav>
    </Header>
    <Reception onEnter={enter} />
    <Curtain aria-hidden="true" $on={Boolean(curtain)} $closed={curtain === 'closed'}><div /><div /></Curtain>
    <Lobby sectionRef={lobby} />
    <Lucia />
    <Room sectionRef={room} night={night} onToggle={toggleNight} />
    <Key />
  </>
}
