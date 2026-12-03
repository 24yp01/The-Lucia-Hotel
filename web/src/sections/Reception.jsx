import React, { useRef } from 'react'
import styled from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'
import { PRESS_EVENT } from '../components/HandCursor.jsx'
import { prefersReducedMotion, ringBell } from '../lib/sound.js'
import { color } from '../styles/theme.js'

/* 좌표는 모두 피그마 프레임 733:166 (1920×1080) 기준 */
const BELL = { x: 735, y: 290, w: 455, h: 500 }   // 벨 클릭 영역


const Section = styled.section`
  position: relative; height: 100vh; height: 100svh; overflow: hidden; background: ${color.brand};
  opacity: ${p => p.$leaving ? 0 : 1}; transition: opacity .7s ease;
`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%;
`
const Scene = styled.div`position: absolute; inset: 0;`
const Background = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; user-select: none;`
/* 보이지 않는 벨 버튼: 위에 올리면 은은하게 빛난다 */
const BellButton = styled.button`
  position: absolute; left: ${BELL.x}px; top: ${BELL.y}px; width: ${BELL.w}px; height: ${BELL.h}px;
  padding: 0; border: 0; background: transparent; border-radius: 50% 50% 46% 46% / 40% 40% 52% 52%;
  &::before {
    content: ''; position: absolute; inset: 6%; border-radius: inherit; opacity: 0; transition: opacity .35s;
    background: radial-gradient(circle at 46% 38%, rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 66%);
  }
  &:hover::before, &:focus-visible::before { opacity: 1; }
  &:focus { outline: none; }
  &:focus-visible::before { opacity: 1; }
`

export default function Reception({ onEnter, leaving }) {
  const section = useRef(null)
  const busy = useRef(false)
  useCoverScale(section)

  function press(event) {
    event.currentTarget.blur()
    if (busy.current) return
    busy.current = true
    window.dispatchEvent(new Event(PRESS_EVENT))
    if (!prefersReducedMotion()) {
      try { ringBell() } catch { /* 소리가 안 나도 전환은 계속된다 */ }
    }
    onEnter()
  }

  return <Section id="reception" ref={section} $leaving={leaving}>
    <Stage>
      <Scene>
        <Background src="/images/reception-bg.webp" alt="" draggable="false" />
        <BellButton type="button" aria-label="벨을 눌러 입장" onClick={press} />
      </Scene>
    </Stage>
  </Section>
}
