import React, { useEffect, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'

const flicker = keyframes`
  0%, 100% { transform: scale(1) rotate(-2deg); opacity: 1; }
  35% { transform: scale(.92, 1.06) rotate(2deg); opacity: .9; }
  70% { transform: scale(1.05, .96) rotate(-1deg); opacity: 1; }
`

const Root = styled.div`
  position: fixed; z-index: 100; top: 0; left: 0; pointer-events: none;
  opacity: 0; transition: opacity .25s; will-change: transform;
  &[data-on='true'] { opacity: 1; }
`
const HandImage = styled.img`
  display: block; width: clamp(110px, 12vw, 170px);
  /* 손끝이 이미지 왼쪽 위 모서리에 오도록 맞춘 이미지라 모서리를 마우스 좌표로 쓴다 */
  translate: -2% -1%; transform-origin: 2% 1%;
  filter: drop-shadow(4px 12px 8px #0009);
`
const Flame = styled.span`
  position: absolute; left: 0; top: 0; translate: -50% -78%;
  width: 14px; height: 30px; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%;
  background: linear-gradient(#fffbe2, #ffd27a 55%, #f0893a);
  box-shadow: 0 0 18px 6px #ffc87699, 0 0 60px 26px #f2894233;
  animation: ${flicker} 1.4s infinite ease-in-out;
`

/** 마우스를 따라다니는 레이스 장갑 손. 어두운 모드에서는 촛불로 바뀐다. */
export default function HandCursor({ night }) {
  const root = useRef(null)
  const hand = useRef(null)
  const [fine, setFine] = useState(false)

  useEffect(() => {
    const query = matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => setFine(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!fine) return
    document.documentElement.classList.add('has-hand')
    const move = event => {
      if (!root.current) return
      root.current.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)'
      root.current.dataset.on = 'true'
    }
    const leave = () => { if (root.current) root.current.dataset.on = 'false' }
    const press = () => {
      hand.current?.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(3px,12px) scale(.86)', offset: .4 },
        { transform: 'translate(0,0) scale(1)' },
      ], { duration: 420, easing: 'ease-out' })
    }
    window.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('lucia:press', press)
    return () => {
      document.documentElement.classList.remove('has-hand')
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('lucia:press', press)
    }
  }, [fine])

  if (!fine) return null
  return <Root ref={root} aria-hidden="true" data-on="false">
    {night ? <Flame /> : <HandImage ref={hand} src="/hand.webp" alt="" />}
  </Root>
}
