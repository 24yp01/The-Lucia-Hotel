import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import { color, font } from '../styles/theme.js'

/**
 * 컬렉션 — 미술관 벽에 걸린 릴스 한 점.
 * 배경(유화)에는 조명을 굽지 않고, 핀 조명은 코드로 얹는다.
 * 영상은 액자 속 캔버스 자리에 좌표로 맞춰 올린다(1920×1080 기준).
 */
const CANVAS = { x: 792.3, y: 233.9, w: 335.5, h: 511.4 } // 배경 이미지 안 캔버스 영역
const LIGHT = { x: 50, y: 45.3 } // 조명 기본 중심(%) = 캔버스 중심

const Root = styled.main`
  position: fixed; inset: 0; z-index: 5; overflow: hidden; background: ${color.brand};
  --lx: ${LIGHT.x}%; --ly: ${LIGHT.y}%;
`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
// 16:9가 아닌 화면에서 남는 가장자리는 같은 벽을 흐리게 깔아 이어 보이게 한다
const Fill = styled.img`position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; filter: blur(18px); user-select: none;`
const Wall = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; user-select: none;`
const Reel = styled.video`
  position: absolute; left: ${CANVAS.x}px; top: ${CANVAS.y}px; width: ${CANVAS.w}px; height: ${CANVAS.h}px;
  object-fit: cover; background: ${color.mist};
  opacity: ${p => (p.$ready ? 1 : 0)}; transition: opacity 1.2s ease;
  box-shadow: inset 0 0 18px rgba(143, 169, 186, .45);
`
/* 핀 조명: 주변은 #8FA9BA로 곱해 어둡게, 액자 주변은 #E4EDF4 빛을 얹는다 */
const Dim = styled.div`
  position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply;
  background: radial-gradient(ellipse 34% 52% at var(--lx) var(--ly), #fff 0%, #fff 30%, ${color.brand} 100%);
`
const Dark = styled.div`
  position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse 40% 60% at var(--lx) var(--ly), transparent 20%, rgba(19, 19, 19, .34) 100%);
`
const Glow = styled.div`
  position: absolute; inset: 0; pointer-events: none; mix-blend-mode: soft-light;
  background: radial-gradient(ellipse 24% 40% at var(--lx) var(--ly), rgba(228, 237, 244, .9), transparent 70%);
`
const Sound = styled.button`
  position: absolute; right: 36px; bottom: 30px; padding: 8px 14px; border: 1px solid rgba(245, 245, 243, .6); border-radius: 999px;
  background: rgba(143, 169, 186, .35); color: ${color.white}; font-family: ${font.bookk}; font-weight: 700; font-size: 14px; cursor: pointer;
`
const NavWrap = styled.nav`
  position: absolute; left: 50%; top: 0; width: 1920px; height: 90px; pointer-events: none;
  transform: translateX(-50%) scale(var(--f, 1)); transform-origin: 50% 0;
  button {
    position: absolute; top: 50px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; white-space: nowrap;
    font-family: ${font.bookk}; font-weight: 700; font-size: 20px; line-height: normal; letter-spacing: -0.6px; color: ${color.white};
    opacity: .85; transition: opacity .2s;
  }
  button:hover, button[aria-current='page'] { opacity: 1; }
`

export default function Collection({ onLobby }) {
  const root = useRef(null)
  const fit = useRef(null)
  const video = useRef(null)
  const [ready, setReady] = useState(false)
  const [sound, setSound] = useState(false)
  const toggle = () => { const el = video.current; el.muted = sound; setSound(!sound) }
  useFitScale(root)
  useFitScale(fit)

  // 이 화면에서는 로고 워터마크를 숨기고, 스크롤은 잠근다
  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    scrollTo(0, 0)
    return () => html.style.removeProperty('--wm')
  }, [])

  // 입장하면 릴스가 바로 자동 재생된다(소리 없음·반복)
  useEffect(() => {
    const el = video.current
    if (!el) return
    // 메뉴를 눌러 들어왔으니 소리와 함께 재생을 시도하고, 막히면 무음으로 재생한 뒤 첫 클릭에 소리를 켠다
    el.muted = false
    el.play().then(() => setSound(true)).catch(() => {
      el.muted = true
      setSound(false)
      el.play().catch(() => {})
      const unlock = () => { el.muted = false; setSound(true); el.play().catch(() => {}) }
      window.addEventListener('pointerdown', unlock, { once: true })
    })
  }, [])

  // 핀 조명은 마우스를 아주 살짝만 따라 움직인다(그림 위를 비추는 느낌)
  useEffect(() => {
    const node = root.current
    let target = { x: 0, y: 0 }, now = { x: 0, y: 0 }, frame = 0
    const move = event => {
      target = { x: (event.clientX / innerWidth - 0.5), y: (event.clientY / innerHeight - 0.5) }
    }
    const tick = () => {
      now.x += (target.x - now.x) * 0.06
      now.y += (target.y - now.y) * 0.06
      node.style.setProperty('--lx', `${LIGHT.x + now.x * 10}%`)
      node.style.setProperty('--ly', `${LIGHT.y + now.y * 8}%`)
      frame = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', move)
    frame = requestAnimationFrame(tick)
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame) }
  }, [])

  return <Root ref={root} id="collection" aria-label="컬렉션">
    <Fill src="/images/collection-bg.webp" alt="" draggable="false" />
    <Stage>
      <Wall src="/images/collection-bg.webp" alt="" draggable="false" />
      <Reel ref={video} $ready={ready} loop autoPlay playsInline preload="auto"
        onCanPlay={() => setReady(true)} aria-label="전시 중인 릴스">
        <source src="/video/reel.mp4" type="video/mp4" />
      </Reel>
    </Stage>
    <Dim /><Dark /><Glow />
    <Sound type="button" onClick={toggle}>{sound ? '소리 끄기' : '소리 켜기'}</Sound>
    <div ref={fit} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <NavWrap aria-label="주 메뉴">
        <button type="button" style={{ left: 695 }} onClick={onLobby}>로비</button>
        <button type="button" style={{ left: 853 }}>소개</button>
        <button type="button" style={{ left: 1011 }} aria-current="page">컬렉션</button>
        <button type="button" style={{ left: 1188 }}>예약</button>
      </NavWrap>
    </div>
  </Root>
}
