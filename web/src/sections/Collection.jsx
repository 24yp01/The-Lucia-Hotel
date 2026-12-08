import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import MenuBar from '../components/MenuBar.jsx'
import Night from '../components/Night.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { themed, useTheme } from '../lib/theme.js'
import EdgeFill from '../components/EdgeFill.jsx'
import { color, font } from '../styles/theme.js'

/**
 * 컬렉션 — 미술관 벽에 걸린 릴스 한 점.
 * 배경(유화)에는 조명을 굽지 않고, 핀 조명은 코드로 얹는다.
 * 영상은 액자 속 캔버스 자리에 좌표로 맞춰 올린다(1920×1080 기준).
 */
const CANVAS = { x: 792.3, y: 233.9, w: 335.5, h: 511.4 } // 배경 이미지 안 캔버스 영역
const LIGHT = { x: 50, y: 45.3 } // 조명 기본 중심(%) = 캔버스 중심
// 다크 모드: 액자 3점의 캔버스 자리(1920×1080 기준). 영상이 왼쪽부터 차례로 한 편씩 재생된다
const NIGHT_FRAMES = [
  { x: 284.3, y: 279.5, w: 259.9, h: 395.5 },
  { x: 826.3, y: 280.9, w: 266, h: 393.5 },
  { x: 1375.2, y: 281.5, w: 264, h: 392.8 },
]

const Root = styled.main`
  position: fixed; inset: 0; z-index: 5; overflow: hidden; background: ${color.brand};
  --lx: ${LIGHT.x}%; --ly: ${LIGHT.y}%;
`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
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
const NightReel = styled.video`
  position: absolute; left: ${p => p.$f.x}px; top: ${p => p.$f.y}px; width: ${p => p.$f.w}px; height: ${p => p.$f.h}px;
  object-fit: cover; background: #23262d; opacity: ${p => (p.$on ? 1 : .55)}; transition: opacity 1.2s ease;
  box-shadow: inset 0 0 16px rgba(0, 0, 0, .55);
`
const Sound = styled.button`
  position: absolute; z-index: 20; right: 36px; bottom: 30px; width: 46px; height: 46px; padding: 0; border: 1px solid rgba(245, 245, 243, .6); border-radius: 50%;
  background: rgba(143, 169, 186, .35); color: ${color.white}; display: flex; align-items: center; justify-content: center; cursor: pointer;
  transition: background .2s; &:hover { background: rgba(143, 169, 186, .55); }
`
const speaker = on => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z" fill="currentColor" />
  {on ? <><path d="M16 9.2a4 4 0 0 1 0 5.6" /><path d="M18.6 6.6a7.7 7.7 0 0 1 0 10.8" /></> : <path d="M16.5 9.5l5 5m0-5l-5 5" />}
</svg>
export default function Collection({ onLobby, onAbout, onReservation }) {
  const theme = useTheme()
  const root = useRef(null)
  const video = useRef(null)
  const [ready, setReady] = useState(false)
  const [sound, setSound] = useState(false)
  const reels = useRef([])
  const [cur, setCur] = useState(0)
  const soundRef = useRef(false)
  const tried = useRef(false)
  const night = theme === 'dark'
  const activeEl = () => (night ? reels.current[cur] : video.current)
  const toggle = () => { const el = activeEl(); if (!el) return; el.muted = sound; soundRef.current = !sound; setSound(!sound) }
  useFitScale(root)

  // 이 화면에서는 로고 워터마크를 숨기고, 스크롤은 잠근다
  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    scrollTo(0, 0)
    return () => html.style.removeProperty('--wm')
  }, [])

  // 다크: 액자 3점의 영상이 순서대로 한 편씩 자동 재생된다(끝나면 다음 액자, 마지막 뒤에는 처음으로)
  useEffect(() => {
    if (!night) return
    reels.current.forEach((v, i) => { if (v && i !== cur) { v.pause(); v.muted = true } })
    const el = reels.current[cur]
    if (!el) return
    el.currentTime = 0
    if (tried.current) { el.muted = !soundRef.current; el.play().catch(() => {}); return }
    tried.current = true
    el.muted = false
    el.play().then(() => { soundRef.current = true; setSound(true) }).catch(() => {
      el.muted = true; soundRef.current = false; setSound(false)
      el.play().catch(() => {})
      const unlock = () => { const now = reels.current[cur]; if (now) { now.muted = false; soundRef.current = true; setSound(true); now.play().catch(() => {}) } }
      window.addEventListener('pointerdown', unlock, { once: true })
    })
  }, [night, cur])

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
    <EdgeFill src={themed('collection-bg.webp', theme)} />
    <Stage>
      <Wall src={themed('collection-bg.webp', theme)} alt="" draggable="false" />
      {night
        ? NIGHT_FRAMES.map((f, i) => <NightReel key={i} ref={el => { reels.current[i] = el }} $f={f} $on={i === cur} playsInline preload="auto"
            poster={`/images/night-poster-${i + 1}.webp`} onEnded={() => { if (i === cur) setCur((i + 1) % NIGHT_FRAMES.length) }}
            aria-label={`전시 중인 릴스 ${i + 1}`}><source src={`/video/night-${i + 1}.mp4`} type="video/mp4" /></NightReel>)
        : <Reel ref={video} $ready={ready} loop autoPlay playsInline preload="auto"
            onCanPlay={() => setReady(true)} aria-label="전시 중인 릴스">
            <source src="/video/reel.mp4" type="video/mp4" />
          </Reel>}
    </Stage>
    {!night && <><Dim /><Dark /><Glow /></>}
    <Sound type="button" onClick={toggle} aria-label={sound ? '소리 끄기' : '소리 켜기'} aria-pressed={sound}>{speaker(sound)}</Sound>
    {night && <Night />}
    <ThemeToggle />
    <MenuBar current="collection" onLobby={onLobby} onAbout={onAbout} onReservation={onReservation} />
  </Root>
}
