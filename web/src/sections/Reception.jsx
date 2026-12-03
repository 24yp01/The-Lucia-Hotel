import React, { useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'
import { PRESS_EVENT } from '../components/HandCursor.jsx'
import { prefersReducedMotion, ringBell } from '../lib/sound.js'
import { color } from '../styles/theme.js'

/* 좌표는 모두 피그마 프레임 733:166 (1920×1080) 기준 */
const BELL = { x: 735, y: 290, w: 455, h: 500 }   // 벨 클릭 영역
const SWORD = { x: 946, y: 50, w: 27, h: 100 }     // 십자가(검) 아이콘, 피그마 Group 19 위치
const CENTER = { x: 962, base: 705, body: 540, cross: 325 }

const ring = keyframes`
  0% { transform: translate(-50%, -50%) scale(.55); opacity: .9; }
  100% { transform: translate(-50%, -50%) scale(2.5); opacity: 0; }
`
const flash = keyframes`0% { opacity: 0; } 18% { opacity: 1; } 100% { opacity: 0; }`
const glint = keyframes`
  0% { transform: translate(-50%, -50%) scale(0) rotate(0); opacity: 0; }
  35% { transform: translate(-50%, -50%) scale(1) rotate(25deg); opacity: 1; }
  100% { transform: translate(-50%, -50%) scale(.2) rotate(70deg); opacity: 0; }
`

const Section = styled.section`
  position: relative; height: 100vh; height: 100svh; overflow: hidden; background: ${color.brand};
`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%;
`
const Scene = styled.div`position: absolute; inset: 0;`
const Background = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; user-select: none;`
const Sword = styled.img`
  position: absolute; left: ${SWORD.x}px; top: ${SWORD.y}px; width: ${SWORD.w}px; height: ${SWORD.h}px; user-select: none;
`
const Ring = styled.span`
  position: absolute; left: ${CENTER.x}px; top: ${CENTER.base}px; width: 520px; height: 170px; border-radius: 50%;
  border: 3px solid rgba(245, 245, 243, .85); box-shadow: 0 0 24px rgba(255, 255, 255, .55), inset 0 0 24px rgba(255, 255, 255, .35);
  animation: ${ring} 1.5s ease-out ${p => p.$delay}s both; pointer-events: none;
`
const Flash = styled.span`
  position: absolute; left: ${CENTER.x}px; top: ${CENTER.body}px; width: 820px; height: 820px; translate: -50% -50%;
  background: radial-gradient(circle, rgba(255, 255, 255, .6), rgba(255, 255, 255, 0) 62%);
  animation: ${flash} 1s ease-out both; pointer-events: none;
`
const Glint = styled.span`
  position: absolute; left: ${CENTER.x}px; top: ${CENTER.cross}px; width: 150px; height: 150px; pointer-events: none;
  background:
    linear-gradient(90deg, transparent 46%, #fff 50%, transparent 54%),
    linear-gradient(0deg, transparent 46%, #fff 50%, transparent 54%);
  filter: drop-shadow(0 0 10px #fff);
  animation: ${glint} .9s ease-out both;
`
/* 보이지 않는 벨 버튼: 위에 올리면 은은하게 빛난다 */
const BellButton = styled.button`
  position: absolute; left: ${BELL.x}px; top: ${BELL.y}px; width: ${BELL.w}px; height: ${BELL.h}px;
  padding: 0; border: 0; background: transparent; border-radius: 50% 50% 46% 46% / 40% 40% 52% 52%;
  &::before {
    content: ''; position: absolute; inset: 6%; border-radius: inherit; opacity: 0; transition: opacity .35s;
    background: radial-gradient(circle at 46% 38%, rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 66%);
  }
  &:hover::before, &:focus-visible::before { opacity: 1; }
  &:focus-visible { outline: 2px solid ${color.white}; outline-offset: 6px; }
`

export default function Reception({ onEnter }) {
  const section = useRef(null)
  const scene = useRef(null)
  const busy = useRef(false)
  const [burst, setBurst] = useState(0)
  useCoverScale(section)

  function press() {
    if (busy.current) return
    busy.current = true
    window.dispatchEvent(new Event(PRESS_EVENT))
    if (!prefersReducedMotion()) {
      try { ringBell() } catch { /* 소리가 안 나도 연출은 계속된다 */ }
      setBurst(count => count + 1)
      // 벨이 울리는 순간 화면이 살짝 흔들린다
      scene.current?.animate([
        { transform: 'translate(0, 0) scale(1)' },
        { transform: 'translate(-5px, 3px) scale(1.012)', offset: .15 },
        { transform: 'translate(4px, -3px) scale(1.008)', offset: .3 },
        { transform: 'translate(-2px, 1px) scale(1.004)', offset: .5 },
        { transform: 'translate(0, 0) scale(1)' },
      ], { duration: 700, easing: 'ease-out' })
    }
    onEnter(() => { busy.current = false })
  }

  return <Section id="reception" ref={section}>
    <Stage>
      <Scene ref={scene}>
        <Background src="/images/reception-bg.webp" alt="" draggable="false" />
        <Sword src="/images/sword.svg" alt="The Lucia Hotel" draggable="false" />
        {burst > 0 && <span key={burst}>
          <Flash />
          <Ring $delay={0} />
          <Ring $delay={.16} />
          <Ring $delay={.32} />
          <Glint />
        </span>}
        <BellButton type="button" aria-label="벨을 눌러 입장" onClick={press} />
      </Scene>
    </Stage>
  </Section>
}
