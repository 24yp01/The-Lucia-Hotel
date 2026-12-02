import React from 'react'
import styled, { createGlobalStyle } from 'styled-components'

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t) }
export const easeIn = t => t * t * t
export const easeOut = t => 1 - Math.pow(1 - t, 3)
export const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export const Global = createGlobalStyle`
  :root {
    --mist: #8FA9BA; --blue: #254B91; --white: #F5F5F3; --black: #131313;
    --paper: var(--white); --ink: var(--black); --accent: var(--blue); --line: #13131322; --soft: #13131399;
    --serif: 'Cormorant Garamond', 'Noto Serif KR', Georgia, serif;
    --kr: 'Bookk Myungjo', 'Noto Serif KR', Georgia, serif;
  }
  html[data-mode='dark'] {
    --paper: #0d0d0f; --ink: var(--white); --accent: var(--mist); --line: #f5f5f322; --soft: #f5f5f399;
  }
  * { box-sizing: border-box; }
  html { background: var(--paper); color: var(--ink); scroll-behavior: auto; }
  body { margin: 0; font: 16px/1.75 var(--kr); word-break: keep-all; background: var(--paper); transition: background .8s, color .8s; overflow-x: hidden; }
  img, video { display: block; max-width: 100%; }
  button, a { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:focus-visible, a:focus-visible { outline: 2px solid var(--mist); outline-offset: 5px; }
  ::selection { color: var(--white); background: var(--blue); }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  }
`

export const Label = styled.div`
  font: 500 11px/1.4 var(--serif); letter-spacing: .32em; text-transform: uppercase; color: var(--accent);
`

export const Section = styled.section`
  position: relative; padding: clamp(72px, 12vw, 160px) clamp(16px, 6vw, 96px);
  border-top: 1px solid var(--line);
`

export const Heading = styled.h2`
  font: 400 clamp(40px, 7vw, 96px)/.95 var(--serif); letter-spacing: -.03em; margin: 14px 0 28px;
  span { display: block; font: 400 clamp(18px, 2.2vw, 26px)/1.4 var(--kr); letter-spacing: 0; margin-top: 14px; color: var(--soft); }
`

const Frame = styled.figure`
  position: relative; margin: 0; aspect-ratio: ${p => p.$ratio}; overflow: hidden; border-radius: 2px;
  background: ${p => p.$filled ? 'transparent' : 'color-mix(in srgb, var(--mist) 14%, transparent)'};
  border: ${p => p.$filled ? '0' : '1px dashed color-mix(in srgb, var(--accent) 55%, transparent)'};
  img, video { width: 100%; height: 100%; object-fit: cover; }
  figcaption {
    position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 4px; padding: 12px;
    font: 400 15px/1.4 var(--kr); color: var(--soft);
    small { font: 500 10px/1.4 var(--serif); letter-spacing: .24em; text-transform: uppercase; color: var(--accent); }
  }
`

/** 에셋이 있으면 보여 주고, 없으면 빈칸(점선 자리)을 남깁니다. */
export function Slot({ src, video = false, ratio = '4 / 5', label, hint = '준비 중', oil = false, className }) {
  const style = oil ? { filter: 'url(#oil)' } : undefined
  return <Frame $ratio={ratio} $filled={Boolean(src)} className={className}>
    {src
      ? video
        ? <video src={src} muted loop playsInline autoPlay preload="metadata" style={style} />
        : <img src={src} alt={label} loading="lazy" style={style} />
      : <figcaption><small>{hint}</small>{label}</figcaption>}
  </Frame>
}

/** 오일 페인팅 질감용 SVG 필터. 다크모드 그림에 적용됩니다. */
export function OilFilter() {
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <filter id="oil" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" result="brush" />
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" result="grain" />
      <feColorMatrix in="grain" type="saturate" values="0" result="mono" />
      <feBlend in="brush" in2="mono" mode="soft-light" />
    </filter>
  </svg>
}

export function ringBell() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  const audio = new Audio()
  audio.resume().catch(() => {})
  const now = audio.currentTime
  const master = audio.createGain()
  master.gain.value = .55
  master.connect(audio.destination)
  for (const [frequency, volume, decay] of [[1046, .2, 2.4], [2510, .09, 1.5], [3920, .05, .9], [5230, .025, .6]]) {
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.type = 'sine'
    tone.frequency.value = frequency
    envelope.gain.setValueAtTime(0, now)
    envelope.gain.linearRampToValueAtTime(volume, now + .004)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + decay)
    tone.connect(envelope).connect(master)
    tone.start(now)
    tone.stop(now + decay + .05)
  }
  setTimeout(() => audio.close().catch(() => {}), 2800)
}
