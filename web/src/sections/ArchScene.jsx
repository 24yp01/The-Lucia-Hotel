import React, { useEffect, useRef, useState } from 'react'
import styled, { css, keyframes } from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'
import useFitScale from '../hooks/useFitScale.js'
import { color, font } from '../styles/theme.js'

/*
 * 입장 타임라인 (1단위 = UNIT초)
 *   001 → 005  아치가 위에서 아래로 내려온다
 *   003 → 007  재생 전 커튼 영상(과 그 뒤의 조각상 영상)이 위에서 내려온다
 * 내려온 뒤부터는 전부 스크롤로 진행된다.
 *   0% → 20%    커튼이 열린다
 *   17% → 45%   조각상 영상
 *   45% → 55%   커튼이 다시 닫힌다(열리는 영상을 역재생)
 *   55% → 68%   커튼이 먼저, 이어서 아치가 올라가며 시작 화면이 드러난다(내려올 때의 역재생)
 *   70% → 98%   포즈 변화 영상 + 로고 확대 → 끝 화면
 *   98% →       마지막 프레임은 영상이 아닌 고화질 이미지
 */
const UNIT = 0.25
const ARCH = { from: 1, to: 5 }
const CURTAIN = { from: 3, to: 7 }
const EASE = 'cubic-bezier(.22, .7, .2, 1)'
const SCROLL_VH = 1100         // 전체 스크롤 길이
const OPEN = 0.2
const STATUE = { from: 0.17, to: 0.45 }
const CLOSE = { from: 0.45, to: 0.55 }
// 올라갈 때는 내려올 때의 역재생: 커튼이 먼저 올라가고, 중간부터 아치가 따라 올라간다
const LIFT_CURTAIN = { from: 0.55, to: 0.637 }
const LIFT_ARCH = { from: 0.593, to: 0.68 }
const POSE = { from: 0.7, to: 0.98 }

// 시작 화면(770:10) → 끝 화면(819:4) 배치 (1920×1080 기준)
const LOGO = { w: 1599, h: 854, from: { x: 216, y: 353, s: 701 / 1599 }, to: { x: 161, y: 127, s: 1 } }
// 포즈 영상(720×990으로 잘라낸 것) 안에서 조각상의 중심과 높이
const POSE_SRC = { w: 720, h: 990, first: { cx: 361, cy: 491.5, h: 929 }, last: { cx: 388, cy: 534.5, h: 865 } }
const POSE_TO = { start: { cx: 1458, cy: 540, h: 755 }, end: { cx: 960, cy: 694.5, h: 843 } }
const KNEEL = { x: 643, y: 273, w: 635, h: 807 }

const drop = keyframes`from { transform: translateY(-100%); } to { transform: translateY(0); }`
const anim = ({ from, to }) => css`${drop} ${(to - from) * UNIT}s ${EASE} ${from * UNIT}s both`

/* 처음 한 번만 보이는 스크롤 안내: 커튼이 다 내려온 뒤 슬며시 나타나고, 스크롤하면 사라진다 */
const bob = keyframes`0%, 100% { transform: translateY(0); } 50% { transform: translateY(7px); }`
const Hint = styled.div`
  position: absolute; left: 50%; bottom: 34px; z-index: 6; display: flex; flex-direction: column; align-items: center; gap: 6px;
  transform: translateX(-50%); pointer-events: none; color: ${color.white}; opacity: ${p => (p.$on ? 0.85 : 0)}; transition: opacity .7s ease;
  font-family: ${font.bookk}; font-weight: 700; font-size: 13px; letter-spacing: 3px; text-shadow: 0 1px 8px rgba(40, 62, 82, .55);
  svg { filter: drop-shadow(0 1px 6px rgba(40, 62, 82, .55)); animation: ${bob} 2.2s ease-in-out infinite; }
`
/* 건너뛰기: 소리 버튼과 같은 모양으로 오른쪽 아래에 떠 있고, 누르면 스크롤 끝(시작 화면)으로 바로 간다 */
const Skip = styled.button`
  position: absolute; right: 36px; bottom: 30px; z-index: 7; height: 46px; padding: 0 18px 0 20px; border: 1px solid rgba(245, 245, 243, .75); border-radius: 23px;
  background: rgba(106, 134, 152, .5); color: ${color.white}; display: flex; align-items: center; gap: 6px; cursor: pointer;
  font-family: ${font.bookk}; font-weight: 700; font-size: 13px; letter-spacing: 2px; text-shadow: 0 1px 6px rgba(40, 62, 82, .5);
  opacity: ${p => (p.$on ? 1 : 0)}; pointer-events: ${p => (p.$on ? 'auto' : 'none')}; transition: opacity .6s ease, background .2s;
  &:hover { background: rgba(106, 134, 152, .72); }
`
let hinted = false // 한 번 보여 준 뒤에는 로비로 돌아와도 다시 보이지 않는다

const Track = styled.section`position: relative; z-index: 2; height: ${100 + SCROLL_VH}vh;`
const Viewport = styled.div`position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden;`
const Stage = styled.div`
  pointer-events: none;
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%;
`
const Layer = styled.div`
  position: absolute; inset: 0; z-index: ${p => p.$z};
  animation: ${p => anim(p.$range)};
  @media (prefers-reduced-motion: reduce) { animation: none; }
`
const Fill = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; user-select: none;`
const Lift = styled.div`position: absolute; inset: 0; z-index: ${p => p.$z}; will-change: transform;`
const Start = styled.div`position: absolute; inset: 0; background: ${color.white}; visibility: hidden; overflow: hidden;`
// 시작·끝 화면은 비율이 다른 화면에서도 잘리지 않게 통째로 맞추고, 바닥에 붙인다(조각상이 프레임 아래로 잘려 있으므로)
const StartStage = styled.div`
  position: absolute; left: 50%; bottom: 0; width: 1920px; height: 1080px;
  transform: translateX(-50%) scale(var(--f, 1)); transform-origin: 50% 100%;
`
const Nav = styled.nav`
  position: absolute; inset: 0; pointer-events: none;
  button {
    position: absolute; top: 50px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; white-space: nowrap;
    font-family: ${font.bookk}; font-weight: 700; font-size: 20px; line-height: normal; letter-spacing: -0.6px; color: ${color.brand};
  }
`
const Wordmark = styled.img`position: absolute; left: 0; top: 0; width: ${LOGO.w}px; height: ${LOGO.h}px; transform-origin: 0 0; user-select: none;`
const Pose = styled.video`position: absolute; left: 0; top: 0; width: ${POSE_SRC.w}px; height: ${POSE_SRC.h}px; transform-origin: 0 0; pointer-events: none;`
const Kneel = styled.img`
  position: absolute; left: ${KNEEL.x}px; top: ${KNEEL.y}px; width: ${KNEEL.w}px; height: ${KNEEL.h}px;
  opacity: 0; transition: opacity .3s ease; user-select: none; pointer-events: none;
`
const Clip = styled.video`
  position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; pointer-events: none;
  opacity: ${p => p.$hidden ? 0 : 1};
`

const clamp = value => Math.min(1, Math.max(0, value))
const range = (p, { from, to }) => clamp((p - from) / (to - from))
const ease = t => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

export default function ArchScene({ onLobby, onAbout, onCollection, onReservation }) {
  const track = useRef(null)
  const viewport = useRef(null)
  const curtain = useRef(null)
  const statue = useRef(null)
  const pose = useRef(null)
  const lift = useRef(null)
  const logo = useRef(null)
  const kneel = useRef(null)
  const start = useRef(null)
  const lift2 = useRef(null)
  const [hint, setHint] = useState(false)
  const [skip, setSkip] = useState(false)
  useCoverScale(viewport)
  useFitScale(start)

  // 내려오는 동안은 스크롤을 잠그고, 다 내려오면(007) 풀어준다
  useEffect(() => {
    const root = document.documentElement
    root.dataset.locked = 'true'
    window.scrollTo(0, 0)
    const timer = setTimeout(() => { root.dataset.locked = 'false' }, (CURTAIN.to * UNIT + 0.2) * 1000)
    return () => clearTimeout(timer)
  }, [])

  // 스크롤 안내: 처음 한 번만, 아치와 커튼이 다 내려오자마자 나타나고 첫 스크롤에 사라진다
  useEffect(() => {
    if (hinted) return undefined
    const hide = () => { hinted = true; setHint(false) }
    const show = setTimeout(() => { if (!hinted && scrollY < 10) setHint(true) }, CURTAIN.to * UNIT * 1000)
    const off = setTimeout(hide, CURTAIN.to * UNIT * 1000 + 9000)
    const onScroll = () => { if (scrollY > 10) hide() }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { clearTimeout(show); clearTimeout(off); window.removeEventListener('scroll', onScroll) }
  }, [])

  // 건너뛰기 버튼: 커튼이 다 내려오면 나타나고, 끝 화면 근처에 도착하면 사라진다
  useEffect(() => {
    const maxScroll = () => document.documentElement.scrollHeight - innerHeight
    const check = () => setSkip(scrollY < maxScroll() * 0.95)
    const show = setTimeout(() => { check(); window.addEventListener('scroll', check, { passive: true }) }, (CURTAIN.to * UNIT + 0.3) * 1000)
    return () => { clearTimeout(show); window.removeEventListener('scroll', check) }
  }, [])
  const skipToEnd = () => { setSkip(false); scrollTo({ top: document.documentElement.scrollHeight, behavior: 'auto' }) }

  // 스크롤 위치 → 영상 재생 위치 / 화면 배치 (살짝 부드럽게 따라간다)
  useEffect(() => {
    const state = { curtain: 0, statue: 0, pose: 0, p: 0 }
    let target = { ...state }
    let frame = 0

    const read = () => {
      const bounds = track.current.getBoundingClientRect()
      const p = clamp(-bounds.top / Math.max(1, bounds.height - innerHeight))
      target = {
        p,
        curtain: p < CLOSE.from ? range(p, { from: 0, to: OPEN }) : 1 - range(p, CLOSE),
        statue: range(p, STATUE),
        pose: range(p, POSE),
      }
    }
    const seek = (video, key) => {
      state[key] += (target[key] - state[key]) * 0.2
      if (Math.abs(target[key] - state[key]) < 0.0004) state[key] = target[key]
      if (!video || !video.duration) return
      const time = state[key] * video.duration
      if (Math.abs(video.currentTime - time) > 0.01) video.currentTime = Math.min(time, video.duration - 0.01)
    }
    const layout = () => {
      state.p += (target.p - state.p) * 0.2
      if (Math.abs(target.p - state.p) < 0.0004) state.p = target.p
      const p = state.p
      if (lift.current) lift.current.style.transform = `translateY(${-ease(range(p, LIFT_CURTAIN)) * 105}%)`
      if (lift2.current) lift2.current.style.transform = `translateY(${-ease(range(p, LIFT_ARCH)) * 105}%)`
      if (start.current) start.current.style.visibility = p >= CLOSE.to - 0.02 ? 'visible' : 'hidden'
      // 시작·끝 화면에는 로고 워터마크가 없다
      document.documentElement.style.setProperty('--wm', String(1 - range(p, { from: LIFT_CURTAIN.from, to: LIFT_CURTAIN.from + 0.04 })))
      const t = ease(state.pose)
      if (logo.current) {
        const s = mix(LOGO.from.s, LOGO.to.s, t)
        logo.current.style.transform = `translate(${mix(LOGO.from.x, LOGO.to.x, t)}px, ${mix(LOGO.from.y, LOGO.to.y, t)}px) scale(${s})`
      }
      if (pose.current) {
        const s = mix(POSE_TO.start.h / POSE_SRC.first.h, POSE_TO.end.h / POSE_SRC.last.h, t)
        const cx = mix(POSE_SRC.first.cx, POSE_SRC.last.cx, t)
        const cy = mix(POSE_SRC.first.cy, POSE_SRC.last.cy, t)
        const x = mix(POSE_TO.start.cx, POSE_TO.end.cx, t) - cx * s
        const y = mix(POSE_TO.start.cy, POSE_TO.end.cy, t) - cy * s
        pose.current.style.transform = `translate(${x}px, ${y}px) scale(${s})`
        const done = target.pose >= 0.999
        pose.current.style.opacity = done ? 0 : 1
        if (kneel.current) kneel.current.style.opacity = done ? 1 : 0
      }
    }
    const tick = () => {
      read()
      seek(curtain.current, 'curtain')
      seek(statue.current, 'statue')
      seek(pose.current, 'pose')
      layout()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); document.documentElement.style.removeProperty('--wm') }
  }, [])

  return <Track id="arch" ref={track}>
    <Viewport ref={viewport}>
        <Start ref={start}>
          <StartStage>
          <Nav aria-label="주 메뉴">
            <button type="button" style={{ left: 695 }} onClick={onLobby}>로비</button>
            <button type="button" style={{ left: 853 }} onClick={onAbout}>소개</button>
            <button type="button" style={{ left: 1011 }} onClick={onCollection}>컬렉션</button>
            <button type="button" style={{ left: 1188 }} onClick={onReservation}>예약</button>
          </Nav>
          <Wordmark ref={logo} src="/images/wordmark.webp" alt="루시아 호텔" draggable="false" />
          <Pose ref={pose} muted playsInline preload="auto" aria-hidden="true">
            <source src="/video/pose.webm" type="video/webm" />
          </Pose>
          <Kneel ref={kneel} src="/images/statue-kneel.webp" alt="" draggable="false" />
          </StartStage>
        </Start>
      <Stage>
        <Lift ref={lift} $z={2}>
        <Layer $z={2} $range={CURTAIN}>
          <Fill src="/images/statue.webp" alt="" draggable="false" />
          <Clip ref={statue} muted playsInline preload="auto" aria-hidden="true">
            <source src="/video/statue.mp4" type="video/mp4" />
          </Clip>
          <Clip ref={curtain} muted playsInline preload="auto" poster="/images/curtain-first.webp" aria-hidden="true">
            <source src="/video/curtain.webm" type="video/webm" />
          </Clip>
        </Layer>
        </Lift>
        <Lift ref={lift2} $z={3}>
        <Layer $z={3} $range={ARCH}>
          <Fill src="/images/arch.webp" alt="" draggable="false" />
        </Layer>
        </Lift>
      </Stage>
      <Skip type="button" $on={skip} onClick={skipToEnd} aria-label="건너뛰고 시작 화면으로" tabIndex={skip ? 0 : -1}>
        SKIP
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l6 6-6 6" /><path d="M13 6l6 6-6 6" /></svg>
      </Skip>
      <Hint $on={hint} aria-hidden="true">
        <span>SCROLL</span>
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8l6 6 6-6" /></svg>
      </Hint>
    </Viewport>
  </Track>
}
