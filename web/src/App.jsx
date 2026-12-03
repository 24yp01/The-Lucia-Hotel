import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import GlobalStyle from './styles/GlobalStyle.jsx'
import HandCursor from './components/HandCursor.jsx'
import Watermark from './components/Watermark.jsx'
import Reception from './sections/Reception.jsx'
import ArchScene from './sections/ArchScene.jsx'
import { prefersReducedMotion } from './lib/sound.js'
import { color } from './styles/theme.js'

// 벨 화면이 사라질 때 뒤에 깔리는 배경 (벨 배경과 같은 브랜드 컬러)
const Back = styled.div`position: fixed; inset: 0; background: ${color.brand};`

export default function App() {
  const timers = useRef([])
  const [scene, setScene] = useState('reception') // reception → arch
  const [leaving, setLeaving] = useState(false)

  // 입장 전에는 스크롤하지 않는다
  useEffect(() => {
    document.documentElement.dataset.locked = 'true'
    return () => { delete document.documentElement.dataset.locked; timers.current.forEach(clearTimeout) }
  }, [])

  // 벨을 누르면 벨 화면이 부드럽게 사라지고 아치 장면이 시작된다
  function enter() {
    if (prefersReducedMotion()) { setScene('arch'); return }
    timers.current = [
      setTimeout(() => setLeaving(true), 700),
      setTimeout(() => setScene('arch'), 1400),
    ]
  }

  return <>
    <GlobalStyle />
    <Back aria-hidden="true" />
    <HandCursor />
    <Watermark />
    {scene === 'reception' && <Reception onEnter={enter} leaving={leaving} />}
    {scene === 'arch' && <ArchScene />}
  </>
}
