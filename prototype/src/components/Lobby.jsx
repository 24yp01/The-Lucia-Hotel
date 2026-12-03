import React, { useEffect, useRef } from 'react'
import styled from 'styled-components'
import { clamp, mix, smooth } from '../theme.js'

const Section = styled.section`height: 300svh; position: relative; background: #101418; @media (prefers-reduced-motion: reduce) { height: auto; }`
const Stage = styled.div`
  position: sticky; top: 0; height: 100svh; overflow: hidden; isolation: isolate; background: #192930;
  &::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: linear-gradient(180deg, #05090c66, transparent 34%, transparent 55%, #080c10e8); }
  @media (prefers-reduced-motion: reduce) { position: relative; }
`
const Image = styled.div`
  position: absolute; inset: 0; z-index: -3; background: url('/lobby.webp') center 48%/cover;
  transform: scale(calc(1 + var(--progress, 0) * .6)); transform-origin: 50% 34%;
  @media (prefers-reduced-motion: reduce) { transform: none; }
`
const Canvas = styled.canvas`position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; pointer-events: none;`
const Copy = styled.div`
  position: absolute; left: clamp(24px, 7vw, 110px); bottom: clamp(34px, 8vh, 82px); max-width: min(540px, 84vw); color: #f5f5f3;
  small { font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .4em; text-transform: uppercase; opacity: .8; }
  h2 { font-family: 'Noto Serif KR', serif; font-weight: 500; font-size: clamp(43px, 8vw, 104px); line-height: .95; letter-spacing: -.06em; margin: 10px 0 16px; }
  p { margin: 0; opacity: .88; }
`
const Progress = styled.div`
  position: absolute; right: clamp(24px, 6vw, 95px); bottom: 8vh; width: 2px; height: 105px; background: #e1e9ec42;
  &::after { content: ''; position: absolute; inset: 0; transform-origin: top; transform: scaleY(var(--progress, 0)); background: #e4eff5; }
`

/** 스크롤 진행도에 맞춰 레이스 베일이 화면을 가로질러 천사상 앞에 내려앉는다. (영상 프레임 시퀀스로 교체할 자리) */
function useVeil(section, canvas) {
  useEffect(() => {
    const scene = section.current
    const surface = canvas.current
    const stage = surface.parentElement
    const context = surface.getContext('2d')
    const texture = new window.Image()
    texture.src = '/lace.png'
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function draw() {
      frame = 0
      const bounds = scene.getBoundingClientRect()
      const progress = clamp(-bounds.top / Math.max(1, bounds.height - stage.clientHeight))
      stage.style.setProperty('--progress', progress.toFixed(4))
      const width = stage.clientWidth
      const height = stage.clientHeight
      const scale = Math.min(devicePixelRatio, 2)
      if (surface.width !== Math.round(width * scale) || surface.height !== Math.round(height * scale)) {
        surface.width = Math.round(width * scale)
        surface.height = Math.round(height * scale)
      }
      context.setTransform(scale, 0, 0, scale, 0, 0)
      context.clearRect(0, 0, width, height)
      const time = motion.matches ? 1 : clamp((progress - .08) / .73)
      if ((!motion.matches && progress < .08) || !texture.naturalWidth) return
      const flight = smooth(time / .83)
      const settle = smooth((time - .65) / .35)
      const size = Math.min(width * .7, 710)
      context.globalAlpha = mix(.94, .66, settle) * (motion.matches ? 1 : smooth((progress - .08) / .1))
      const strips = 44
      for (let index = 0; index < strips; index++) {
        const column = index / strips
        const x = mix(-.19, .503, flight) * width + (column - .5) * size * mix(1, .54, settle)
        const arc = Math.sin(Math.PI * flight) * height * .24
        const ripple = Math.sin(column * 15 - time * 12) * mix(42, 5, settle)
        const drape = Math.pow(Math.abs(column - .51) * 2, 1.6) * mix(7, height * .24, settle)
        const y = mix(.78, .28, flight) * height - arc + ripple + drape + (column - .5) * mix(-90, 0, settle)
        context.drawImage(texture, column * texture.width, 0, texture.width / strips, texture.height,
          x, y, size / strips * mix(1, .54, settle) + 1, height * mix(.23, .21, settle))
      }
      context.globalAlpha = 1
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw) }
    texture.onload = schedule
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [section, canvas])
}

export default function Lobby({ sectionRef }) {
  const canvas = useRef(null)
  useVeil(sectionRef, canvas)
  return <Section id="lobby" ref={sectionRef}>
    <Stage>
      <Image />
      <Canvas ref={canvas} aria-hidden="true" />
      <Copy>
        <small>Lobby</small>
        <h2>베일 너머</h2>
        <p>스크롤을 내려 계단 너머로.</p>
      </Copy>
      <Progress aria-hidden="true" />
    </Stage>
  </Section>
}
