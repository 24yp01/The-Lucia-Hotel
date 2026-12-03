import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import GlobalStyle from './styles/GlobalStyle.jsx'
import HandCursor from './components/HandCursor.jsx'
import Watermark from './components/Watermark.jsx'
import Reception from './sections/Reception.jsx'
import ArchScene from './sections/ArchScene.jsx'
import { prefersReducedMotion } from './lib/sound.js'

// 장면 전환용 레이스 베일 (워터마크·손 커서보다 아래 층)
const Veil = styled.div`
  position: fixed; inset: 0; z-index: 90; pointer-events: none;
  background: url('/images/lace.png') center / 260px, radial-gradient(circle at 50% 45%, #f7fbfc, #cfdde5);
  opacity: ${p => p.$on ? 1 : 0}; transition: opacity .6s ease;
`

export default function App() {
  const timers = useRef([])
  const [scene, setScene] = useState('reception') // reception → arch
  const [veil, setVeil] = useState(false)

  // 온보딩 동안은 스크롤하지 않는다
  useEffect(() => {
    document.documentElement.dataset.locked = 'true'
    return () => { delete document.documentElement.dataset.locked; timers.current.forEach(clearTimeout) }
  }, [])

  // 벨 연출(~0.9초) → 베일이 덮임 → 아치 장면으로 교체 → 베일이 걷힘
  function enter(done) {
    if (prefersReducedMotion()) { setScene('arch'); done(); return }
    timers.current = [
      setTimeout(() => setVeil(true), 900),
      setTimeout(() => setScene('arch'), 1550),
      setTimeout(() => setVeil(false), 1650),
      setTimeout(done, 2300),
    ]
  }

  return <>
    <GlobalStyle />
    <HandCursor />
    <Watermark />
    {scene === 'reception' && <Reception onEnter={enter} />}
    {scene === 'arch' && <ArchScene />}
    <Veil aria-hidden="true" $on={veil} />
  </>
}
