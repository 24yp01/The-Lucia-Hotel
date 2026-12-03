import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import styled from 'styled-components'

/**
 * hand.webp 안에서 손가락 끝의 위치 (이미지 가로·세로 비율).
 * 이미지 높이를 화면 높이(100vh)와 같게 두므로,
 * 손끝이 화면 맨 위에 닿으면 팔 끝이 화면 맨 아래에 닿는다.
 */
const TIP = { x: 0.692, y: 0.002 }

const Root = styled.div`
  position: fixed; top: 0; left: 0; z-index: 100; height: 100vh;
  pointer-events: none; opacity: 0; transition: opacity .35s; will-change: transform;
  &[data-on='true'] { opacity: 1; }
`
const Hand = styled.img`
  display: block; height: 100%; width: auto; user-select: none;
  transform-origin: ${TIP.x * 100}% 0;
  filter: drop-shadow(14px 22px 16px rgba(20, 42, 64, .32));
`

export const PRESS_EVENT = 'lucia:press'

/** 레이스 장갑 손이 마우스 커서가 된다. 손끝이 클릭 지점이다. */
export default function HandCursor() {
  const root = useRef(null)
  const hand = useRef(null)
  const [fine, setFine] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const query = matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => setFine(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  const last = useRef(null) // 마지막 손끝 좌표. null이면 시안 위치

  const place = (x, y) => {
    const node = root.current
    if (!node) return
    last.current = [x, y]
    node.style.transform = `translate3d(${x - node.offsetWidth * TIP.x}px, ${y - node.offsetHeight * TIP.y}px, 0)`
  }

  // 마우스가 움직이기 전에는 피그마 시안 위치(손끝 x≈29%)에 둔다
  const home = () => place(innerWidth * 0.29, 0)
  useLayoutEffect(() => {
    if (fine) { home(); root.current.dataset.on = 'true'; last.current = null }
  }, [fine])

  useEffect(() => {
    if (!fine || gone) return
    document.documentElement.classList.add('has-hand')
    const move = event => place(event.clientX, event.clientY)
    // 화면 크기가 바뀌면 손 너비도 바뀌므로 다시 맞춘다
    const resize = () => (last.current ? place(...last.current) : (home(), (last.current = null)))
        const leave = () => { root.current.dataset.on = 'false' }
    const enter = () => { root.current.dataset.on = 'true' }
    // 클릭하면 손끝이 아래로 눌렸다 돌아온다
    const press = () => {
      // 누른 뒤 손은 조용히 사라지고 기본 커서가 돌아온다
      setTimeout(() => { if (root.current) root.current.dataset.on = 'false' }, 500)
      setTimeout(() => setGone(true), 900)
      hand.current?.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(22px) scale(.985)', offset: .38 },
        { transform: 'translateY(0) scale(1)' },
      ], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('resize', resize)
    window.addEventListener(PRESS_EVENT, press)
    document.documentElement.addEventListener('pointerleave', leave)
    document.documentElement.addEventListener('pointerenter', enter)
    return () => {
      document.documentElement.classList.remove('has-hand')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', resize)
      window.removeEventListener(PRESS_EVENT, press)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.documentElement.removeEventListener('pointerenter', enter)
    }
  }, [fine, gone])

  if (!fine || gone) return null
  return <Root ref={root} aria-hidden="true" data-on="false">
    <Hand ref={hand} src="/images/hand.webp" alt="" draggable="false"
      onLoad={() => (last.current ? place(...last.current) : (home(), (last.current = null)))} />
  </Root>
}
