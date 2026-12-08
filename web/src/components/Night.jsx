import React, { useEffect, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'

/**
 * 다크 모드의 밤 — 화면 전체가 촛불 없이는 보이지 않을 만큼 어둡고,
 * 촛불이 닿는 곳만 어둠이 걷혀 원래 장면이 드러난다(밝기를 덧씌우지 않으니 글자가 하얗게 날아가지 않는다).
 * 클릭은 모두 통과시킨다.
 */
const flicker = keyframes`0%, 100% { opacity: 1; } 35% { opacity: .93; } 60% { opacity: .98; } 80% { opacity: .95; }`
const Wrap = styled.div`
  position: absolute; inset: 0; z-index: ${p => p.$z}; pointer-events: none;
  --cx: 50%; --cy: 46%; --rx: 33vh; --ry: 42vh;
`
/* 촛불이 닿는 곳은 밝히지 않고 대비만 올린다(종이가 날아가지 않고 글자가 또렷하게) */
const Lift = styled.div`
  position: absolute; inset: 0;
  backdrop-filter: brightness(.92) contrast(1.35) saturate(.9); -webkit-backdrop-filter: brightness(.92) contrast(1.35) saturate(.9);
  -webkit-mask-image: radial-gradient(ellipse var(--rx) var(--ry) at var(--cx) var(--cy), #000 0%, rgba(0,0,0,.85) 25%, rgba(0,0,0,.5) 50%, rgba(0,0,0,.18) 75%, transparent 100%);
  mask-image: radial-gradient(ellipse var(--rx) var(--ry) at var(--cx) var(--cy), #000 0%, rgba(0,0,0,.85) 25%, rgba(0,0,0,.5) 50%, rgba(0,0,0,.18) 75%, transparent 100%);
`
const Dark = styled.div`
  position: absolute; inset: 0; animation: ${flicker} 4.2s ease-in-out infinite;
  background: radial-gradient(ellipse var(--rx) var(--ry) at var(--cx) var(--cy),
    rgba(2, 3, 6, 0) 0%, rgba(2, 3, 6, 0) 20%, rgba(2, 3, 6, .1) 36%, rgba(2, 3, 6, .34) 54%, rgba(2, 3, 6, .68) 72%, rgba(2, 3, 6, .91) 88%, rgba(2, 3, 6, .955) 100%);
`

/* 촛불 커서: 불꽃 중심이 클릭 지점이다 */
const CANDLE_H = 110 // 화면에 보이는 초 높이(px)
const CANDLE_W = Math.round(CANDLE_H * 75 / 360)
const FLAME = { x: CANDLE_W * 0.5, y: CANDLE_H * 0.07 } // 불꽃 중심(초 그림 안)
const Wick = styled.img`
  position: fixed; left: 0; top: 0; z-index: 100; height: ${CANDLE_H}px; width: auto; pointer-events: none; user-select: none;
  opacity: 0; transition: opacity .3s; will-change: transform; filter: drop-shadow(0 0 6px rgba(143, 169, 186, .4));
  &[data-on='true'] { opacity: 1; }
`

export default function Night({ z = 15 }) {
  const dark = useRef(null)
  const candle = useRef(null)
  const [fine, setFine] = useState(false)
  useEffect(() => { setFine(matchMedia('(hover: hover) and (pointer: fine)').matches) }, [])

  useEffect(() => {
    const root = document.documentElement
    if (fine) root.classList.add('has-candle')
    let target = null, now = null, frame = 0
    const show = on => candle.current && (candle.current.dataset.on = String(on))
    const move = event => {
      const x = event.clientX, y = event.clientY
      target = { x, y }
      if (!now) now = { x, y }
      if (fine && candle.current) candle.current.style.transform = `translate3d(${x - FLAME.x}px, ${y - FLAME.y}px, 0)`
      show(fine)
    }
    const out = () => show(false)
    // 어둠의 구멍은 촛불을 살짝 늦게 따라와 부드럽게 미끄러진다
    const tick = () => {
      if (target && now && dark.current) {
        now.x += (target.x - now.x) * 0.22
        now.y += (target.y - now.y) * 0.22
        dark.current.style.setProperty('--cx', `${now.x}px`)
        dark.current.style.setProperty('--cy', `${now.y}px`)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    window.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', out)
    return () => {
      root.classList.remove('has-candle')
      window.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', out)
      cancelAnimationFrame(frame)
    }
  }, [fine])

  return <>
    <Wrap ref={dark} $z={z} aria-hidden="true"><Lift /><Dark /></Wrap>
    {fine && <Wick ref={candle} src="/images/candle.webp" alt="" draggable="false" />}
  </>
}
