import React, { useEffect, useRef } from 'react'
import styled, { css, keyframes } from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'
import { color } from '../styles/theme.js'

/*
 * 타임라인 (1단위 = UNIT초, 전체 10단위)
 *   001 → 005  아치가 위에서 아래로 내려온다
 *   003 → 007  재생 전 커튼 영상(과 그 뒤의 천사상)이 위에서 내려온다
 *   007 이후   커튼 영상이 재생되고, 다 열리면 재생 전 상태의 천사상이 드러난다
 */
const UNIT = 0.25
const ARCH = { from: 1, to: 5 }
const CURTAIN = { from: 3, to: 7 }
const EASE = 'cubic-bezier(.22, .7, .2, 1)'

const drop = keyframes`from { transform: translateY(-100%); } to { transform: translateY(0); }`
const anim = ({ from, to }) => css`${drop} ${(to - from) * UNIT}s ${EASE} ${from * UNIT}s both`

const Section = styled.section`position: relative; height: 100vh; height: 100svh; overflow: hidden; background: ${color.brand};`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%;
`
const Layer = styled.div`
  position: absolute; inset: 0; z-index: ${p => p.$z};
  animation: ${p => anim(p.$range)};
  @media (prefers-reduced-motion: reduce) { animation: none; }
`
const Fill = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; user-select: none;`
const Curtain = styled.video`
  position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; pointer-events: none;
  @media (prefers-reduced-motion: reduce) { display: none; }
`

export default function ArchScene() {
  const section = useRef(null)
  const video = useRef(null)
  useCoverScale(section)

  // 커튼이 다 내려온 뒤(007) 재생 시작
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => video.current?.play().catch(() => {}), (CURTAIN.to * UNIT + 0.3) * 1000)
    return () => clearTimeout(timer)
  }, [])

  return <Section id="arch" ref={section}>
    <Stage>
      <Layer $z={2} $range={CURTAIN}>
        <Fill src="/images/statue.webp" alt="" draggable="false" />
        <Curtain ref={video} muted playsInline preload="auto" poster="/images/curtain-first.webp" aria-hidden="true">
          <source src="/video/curtain.webm" type="video/webm" />
        </Curtain>
      </Layer>
      <Layer $z={3} $range={ARCH}>
        <Fill src="/images/arch.webp" alt="" draggable="false" />
      </Layer>
    </Stage>
  </Section>
}
