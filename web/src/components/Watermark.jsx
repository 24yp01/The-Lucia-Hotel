import React, { useRef } from 'react'
import styled from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'

/* 피그마 Group 19: 1920×1080 프레임 기준 (946, 50), 27×100 */
const Wrap = styled.div`position: fixed; inset: 0; z-index: 95; pointer-events: none; overflow: hidden; opacity: var(--wm, 1);`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1));
`
const Logo = styled.img`position: absolute; left: 946px; top: 50px; width: 27px; height: 100px; user-select: none;`

/** 온보딩 내내 상단 중앙에 고정되는 로고 워터마크. 기능은 없다. */
export default function Watermark() {
  const wrap = useRef(null)
  useCoverScale(wrap)
  return <Wrap ref={wrap} aria-hidden="true">
    <Stage><Logo src="/images/sword.svg" alt="" draggable="false" /></Stage>
  </Wrap>
}
