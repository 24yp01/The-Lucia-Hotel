import React, { useRef } from 'react'
import styled from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'

/* 피그마 Group 19: 1920×1080 프레임 기준 (946, 50), 27×100 */
const Wrap = styled.div`position: fixed; inset: 0; z-index: 95; pointer-events: none; overflow: hidden; opacity: var(--wm, 1);`
/* 창이 낮아서 위가 잘려도 로고가 보이도록 위쪽 간격은 최소 20px로 잡는다 */
const Logo = styled.img`
  position: absolute; left: calc(50% - 13.5px * var(--s, 1)); top: max(20px, calc(50% - 490px * var(--s, 1)));
  width: calc(27px * var(--s, 1)); height: calc(100px * var(--s, 1)); user-select: none;
`

/** 온보딩 내내 상단 중앙에 고정되는 로고 워터마크. 기능은 없다. */
export default function Watermark() {
  const wrap = useRef(null)
  useCoverScale(wrap)
  return <Wrap ref={wrap} aria-hidden="true">
    <Logo src="/images/sword.svg" alt="" draggable="false" />
  </Wrap>
}
