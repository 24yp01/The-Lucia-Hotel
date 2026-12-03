import React, { useState } from 'react'
import styled from 'styled-components'
import { color, reducedMotion, ringBell } from '../theme.js'

const Section = styled.section`
  position: relative; isolation: isolate; min-height: 100svh; overflow: hidden;
  display: grid; place-items: center; text-align: center; padding: 90px 20px 60px;
  color: ${color.white};
  background:
    radial-gradient(ellipse at 30% 20%, #ffffff30, transparent 45%),
    radial-gradient(ellipse at 75% 80%, #254b9130, transparent 50%),
    ${color.brand};
  &::before {
    content: ''; position: absolute; inset: 0; z-index: -2; opacity: .5; mix-blend-mode: multiply;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='4' seed='7'/><feColorMatrix values='0 0 0 0 .35  0 0 0 0 .5  0 0 0 0 .66  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
  }
  &::after { content: ''; position: absolute; inset: 14px; z-index: -1; border: 1px solid #f5f5f347; pointer-events: none; }
`
const Video = styled.video`
  position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; object-fit: cover; opacity: .9;
  @media (hover: hover) and (pointer: fine) { display: none; }
`
const Title = styled.h1`
  font-family: 'Noto Serif KR', serif; font-weight: 600; margin: 8px 0 0;
  font-size: clamp(46px, 9vw, 128px); line-height: .98; letter-spacing: -.06em;
  text-shadow: 0 6px 30px #254b9166;
`
const Small = styled.div`font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .4em; text-transform: uppercase; opacity: .85;`
const Sub = styled.p`margin: 16px 0 6px; font-size: 14px; letter-spacing: .08em;`

/* 호텔 데스크의 은빛 벨 (탑뷰). 꼭지는 누르면 내려간다. */
const Bell = styled.button`
  position: relative; display: block; margin: 34px auto 16px; width: clamp(150px, 21vw, 240px); aspect-ratio: 1;
  border: 0; border-radius: 50%; padding: 0; touch-action: manipulation;
  background:
    radial-gradient(ellipse at 36% 24%, #fff 0 4%, #ffffffa0 12%, transparent 40%),
    repeating-conic-gradient(from -9deg, #f2f7fa 0deg, #7d8a92 22deg, #e3edf1 52deg, #3a4a53 86deg, #f2f7fa 120deg);
  box-shadow: 0 40px 50px #254b9166, 0 0 0 9px #cfdce3, 0 0 0 10px #ffffff80, inset 0 0 26px #1a292f99;
  transition: transform .15s, box-shadow .3s;
  &:hover { box-shadow: 0 40px 56px #254b9188, 0 0 0 9px #dfeaf0, 0 0 46px #ffffffaa; }
  &:focus-visible { outline: 2px solid ${color.white}; outline-offset: 10px; }
  &::after {
    content: ''; position: absolute; inset: 37%; border-radius: 50%;
    background: radial-gradient(circle at 34% 28%, #fff 2%, #b7c9d1 26%, #f1f6f8 40%, #5b6a73 76%);
    box-shadow: 2px 6px 9px #15212a99, 0 0 0 1px #fff;
    transform: translateY(${p => p.$pressed ? '5px' : '0'}) scale(${p => p.$pressed ? .8 : 1}); transition: transform .14s;
  }
  &::before {
    content: ''; position: absolute; left: 50%; top: 18%; width: 4px; height: 22%; translate: -50% 0;
    background: linear-gradient(#fff, #9fb0b8); border-radius: 2px;
  }
`
const Hint = styled.span`font-size: 13px; letter-spacing: .12em; opacity: .9;`

export default function Reception({ onEnter }) {
  const [pressed, setPressed] = useState(false)

  function press() {
    if (pressed) return
    setPressed(true)
    window.dispatchEvent(new Event('lucia:press'))
    try { ringBell() } catch { /* 소리 없이도 전환은 진행된다 */ }
    onEnter(() => setPressed(false))
  }

  return <Section id="reception">
    <Video src="/intro.mp4" autoPlay muted loop playsInline aria-hidden="true" />
    <div>
      <Small>Reception</Small>
      <Title>루시아 호텔</Title>
      <Sub>The Lucia Hotel — 베일 너머, 온전히 당신의 시간.</Sub>
      <Bell type="button" aria-label="벨을 눌러 입장" $pressed={pressed} onClick={press} />
      <Hint>벨을 눌러 입장</Hint>
    </div>
  </Section>
}
