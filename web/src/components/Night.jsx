import React from 'react'
import styled, { keyframes } from 'styled-components'

/** 컬렉션·소개·예약 화면을 덮는 깜깜한 밤 — 가장자리가 먹처럼 어두워지고, 가운데만 희미하게 남는다. 클릭은 통과시킨다. */
const breathe = keyframes`0%, 100% { opacity: 1; } 50% { opacity: .9; }`
const Shade = styled.div`
  position: absolute; inset: 0; z-index: ${p => p.$z}; pointer-events: none;
  background:
    radial-gradient(ellipse 62% 66% at 50% 52%, rgba(4, 6, 10, 0) 0%, rgba(4, 6, 10, .38) 58%, rgba(2, 3, 6, .86) 100%),
    rgba(6, 9, 15, .34);
  mix-blend-mode: multiply;
  animation: ${breathe} 7s ease-in-out infinite;
`
const Haze = styled.div`position: absolute; inset: 0; z-index: ${p => p.$z}; pointer-events: none; background: radial-gradient(ellipse 80% 80% at 50% 50%, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, .5) 100%);`

export default function Night({ z = 15 }) {
  return <><Shade $z={z} aria-hidden="true" /><Haze $z={z} aria-hidden="true" /></>
}
