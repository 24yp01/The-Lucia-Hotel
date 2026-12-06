import React, { useEffect, useRef, useState } from 'react'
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

/* 촛불 커서: 불꽃 끝이 클릭 지점이고, 불꽃 둘레만 #8FA9BA 빛으로 은은하게 밝아진다 */
const CANDLE_H = 110 // 화면에 보이는 초 높이(px)
const CANDLE_W = Math.round(CANDLE_H * 75 / 360)
const FLAME = { x: CANDLE_W * 0.5, y: CANDLE_H * 0.07 } // 불꽃 중심(초 그림 안)
const flicker = keyframes`0%, 100% { opacity: 1; } 40% { opacity: .9; } 70% { opacity: .96; }`
/* 불빛: 그 자리의 장면만 라이트 모드처럼 밝게 끌어올린다. 가장자리가 보이지 않게 아주 부드럽게 사라진다 */
const Glow = styled.div`
  position: fixed; left: 0; top: 0; z-index: 16; width: 1100px; height: 1250px; margin: -625px 0 0 -550px; pointer-events: none;
  backdrop-filter: brightness(3.4) contrast(.9) saturate(.85); -webkit-backdrop-filter: brightness(3.4) contrast(.9) saturate(.85);
  -webkit-mask-image: radial-gradient(ellipse closest-side, rgba(0,0,0,.95) 0%, rgba(0,0,0,.86) 10%, rgba(0,0,0,.7) 22%, rgba(0,0,0,.5) 36%, rgba(0,0,0,.32) 50%, rgba(0,0,0,.17) 64%, rgba(0,0,0,.07) 79%, rgba(0,0,0,.02) 91%, rgba(0,0,0,0) 100%);
  mask-image: radial-gradient(ellipse closest-side, rgba(0,0,0,.95) 0%, rgba(0,0,0,.86) 10%, rgba(0,0,0,.7) 22%, rgba(0,0,0,.5) 36%, rgba(0,0,0,.32) 50%, rgba(0,0,0,.17) 64%, rgba(0,0,0,.07) 79%, rgba(0,0,0,.02) 91%, rgba(0,0,0,0) 100%);
  opacity: 0; transition: opacity .4s; will-change: transform;
  &[data-on='true'] { opacity: 1; animation: ${flicker} 3.6s ease-in-out infinite; }
`
const Wick = styled.img`
  position: fixed; left: 0; top: 0; z-index: 100; height: ${CANDLE_H}px; width: auto; pointer-events: none; user-select: none;
  opacity: 0; transition: opacity .3s; will-change: transform; filter: drop-shadow(0 0 6px rgba(143, 169, 186, .4));
  &[data-on='true'] { opacity: 1; }
`

function Candle() {
  const glow = useRef(null)
  const candle = useRef(null)
  const [fine, setFine] = useState(false)
  useEffect(() => { setFine(matchMedia('(hover: hover) and (pointer: fine)').matches) }, [])
  useEffect(() => {
    if (!fine) return
    const root = document.documentElement
    root.classList.add('has-candle')
    const show = on => { [glow.current, candle.current].forEach(node => node && (node.dataset.on = String(on))) }
    const move = event => {
      const { clientX: x, clientY: y } = event
      if (candle.current) candle.current.style.transform = `translate3d(${x - FLAME.x}px, ${y - FLAME.y}px, 0)`
      if (glow.current) { glow.current.style.transform = `translate3d(${x}px, ${y}px, 0)` }
      show(true)
    }
    const out = () => show(false)
    window.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', out)
    return () => { root.classList.remove('has-candle'); window.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', out) }
  }, [fine])
  if (!fine) return null
  return <>
    <Glow ref={glow} aria-hidden="true" />
    <Wick ref={candle} src="/images/candle.webp" alt="" draggable="false" />
  </>
}

export default function Night({ z = 15 }) {
  return <><Shade $z={z} aria-hidden="true" /><Haze $z={z} aria-hidden="true" /><Candle /></>
}
