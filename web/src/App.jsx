import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import GlobalStyle from './styles/GlobalStyle.jsx'
import HandCursor from './components/HandCursor.jsx'
import Reception from './sections/Reception.jsx'
import Lobby from './sections/Lobby.jsx'
import { prefersReducedMotion } from './lib/sound.js'

// 장면 전환용 레이스 베일 (손 커서보다 아래 층)
const Veil = styled.div`
  position: fixed; inset: 0; z-index: 90; pointer-events: none;
  background: url('/images/lace.png') center / 260px, radial-gradient(circle at 50% 45%, #f7fbfc, #cfdde5);
  opacity: ${p => p.$on ? 1 : 0}; transition: opacity .6s ease;
`

export default function App() {
  const lobby = useRef(null)
  const timers = useRef([])
  const [veil, setVeil] = useState(false)

  // 벨을 누르기 전까지 스크롤 잠금
  useEffect(() => {
    document.documentElement.dataset.locked = 'true'
    return () => { delete document.documentElement.dataset.locked; timers.current.forEach(clearTimeout) }
  }, [])

  function goLobby() {
    document.documentElement.dataset.locked = 'false'
    lobby.current?.scrollIntoView({ behavior: 'instant' })
  }

  // 벨 연출(~0.9초) → 베일이 덮임 → 로비로 이동 → 베일이 걷힘
  function enter(done) {
    if (prefersReducedMotion()) { goLobby(); done(); return }
    timers.current = [
      setTimeout(() => setVeil(true), 900),
      setTimeout(goLobby, 1550),
      setTimeout(() => setVeil(false), 1650),
      setTimeout(done, 2300),
    ]
  }

  return <>
    <GlobalStyle />
    <HandCursor />
    <Reception onEnter={enter} />
    <div ref={lobby}><Lobby /></div>
    <Veil aria-hidden="true" $on={veil} />
  </>
}
