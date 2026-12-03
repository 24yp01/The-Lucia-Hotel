import React, { useEffect, useRef } from 'react'
import styled, { css, keyframes } from 'styled-components'
import useCoverScale from '../hooks/useCoverScale.js'
import { color } from '../styles/theme.js'

/*
 * 입장 타임라인 (1단위 = UNIT초)
 *   001 → 005  아치가 위에서 아래로 내려온다
 *   003 → 007  재생 전 커튼 영상(과 그 뒤의 조각상 영상)이 위에서 내려온다
 * 내려온 뒤부터는 스크롤로 영상이 재생된다.
 *   0% → 40%   커튼 영상이 열린다
 *   35% → 100% 조각상 영상
 */
const UNIT = 0.25
const ARCH = { from: 1, to: 5 }
const CURTAIN = { from: 3, to: 7 }
const EASE = 'cubic-bezier(.22, .7, .2, 1)'
const SCROLL_VH = 600          // 영상 재생에 쓰는 스크롤 길이
const CURTAIN_END = 0.4
const STATUE_START = 0.35

const drop = keyframes`from { transform: translateY(-100%); } to { transform: translateY(0); }`
const anim = ({ from, to }) => css`${drop} ${(to - from) * UNIT}s ${EASE} ${from * UNIT}s both`

const Track = styled.section`position: relative; height: ${100 + SCROLL_VH}vh;`
const Viewport = styled.div`position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; background: ${color.brand};`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--s, 1)); transform-origin: 50% 50%;
`
const Layer = styled.div`
  position: absolute; inset: 0; z-index: ${p => p.$z};
  animation: ${p => anim(p.$range)};
  @media (prefers-reduced-motion: reduce) { animation: none; }
`
const Fill = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; user-select: none;`
const Clip = styled.video`
  position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; pointer-events: none;
  opacity: ${p => p.$hidden ? 0 : 1};
`

const clamp = value => Math.min(1, Math.max(0, value))

export default function ArchScene() {
  const track = useRef(null)
  const viewport = useRef(null)
  const curtain = useRef(null)
  const statue = useRef(null)
  useCoverScale(viewport)

  // 내려오는 동안은 스크롤을 잠그고, 다 내려오면(007) 풀어준다
  useEffect(() => {
    const root = document.documentElement
    root.dataset.locked = 'true'
    window.scrollTo(0, 0)
    const timer = setTimeout(() => { root.dataset.locked = 'false' }, (CURTAIN.to * UNIT + 0.2) * 1000)
    return () => clearTimeout(timer)
  }, [])

  // 스크롤 위치 → 영상 재생 위치 (살짝 부드럽게 따라간다)
  useEffect(() => {
    const state = { curtain: 0, statue: 0 }
    let target = { curtain: 0, statue: 0 }
    let frame = 0

    const read = () => {
      const bounds = track.current.getBoundingClientRect()
      const progress = clamp(-bounds.top / Math.max(1, bounds.height - innerHeight))
      target = {
        curtain: clamp(progress / CURTAIN_END),
        statue: clamp((progress - STATUE_START) / (1 - STATUE_START)),
      }
    }
    const seek = (video, key) => {
      if (!video || !video.duration) return
      state[key] += (target[key] - state[key]) * 0.2
      if (Math.abs(target[key] - state[key]) < 0.0004) state[key] = target[key]
      const time = state[key] * video.duration
      if (Math.abs(video.currentTime - time) > 0.01) video.currentTime = Math.min(time, video.duration - 0.01)
    }
    const tick = () => {
      read()
      seek(curtain.current, 'curtain')
      seek(statue.current, 'statue')
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <Track id="arch" ref={track}>
    <Viewport ref={viewport}>
      <Stage>
        <Layer $z={2} $range={CURTAIN}>
          <Fill src="/images/statue.webp" alt="" draggable="false" />
          <Clip ref={statue} muted playsInline preload="auto" aria-hidden="true">
            <source src="/video/statue.mp4" type="video/mp4" />
          </Clip>
          <Clip ref={curtain} muted playsInline preload="auto" poster="/images/curtain-first.webp" aria-hidden="true">
            <source src="/video/curtain.webm" type="video/webm" />
          </Clip>
        </Layer>
        <Layer $z={3} $range={ARCH}>
          <Fill src="/images/arch.webp" alt="" draggable="false" />
        </Layer>
      </Stage>
    </Viewport>
  </Track>
}
