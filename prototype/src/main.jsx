import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import styled, { createGlobalStyle, keyframes } from 'styled-components'

const Global = createGlobalStyle`
  * { box-sizing: border-box; }
  html { background: #101418; color: #f5f5f3; }
  body { margin: 0; font: 15px/1.65 Georgia, "Noto Serif KR", serif; }
  button, a { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:focus-visible, a:focus-visible { outline: 2px solid #e9b989; outline-offset: 6px; }
  ::selection { color: #101418; background: #b9ceda; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  }
`
const fade = keyframes`from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); }`
const pulse = keyframes`50% { opacity: .65; transform: scale(.96); }`
const Header = styled.header`
  position: fixed; z-index: 5; top: 0; left: 0; right: 0; padding: 23px clamp(18px,5vw,72px);
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  border-bottom: 1px solid #dce5ec26; background: #101418b8; backdrop-filter: blur(14px);
  a { text-decoration: none; }
  nav { display: flex; gap: clamp(9px,3vw,34px); font-size: 12px; color: #e2e9ec; }
  @media(max-width: 480px) { padding: 15px; nav { font-size: 11px; } }
`
const Wordmark = styled.a`font-size: clamp(15px, 2vw, 23px); letter-spacing: -.035em; white-space: nowrap;`
const Label = styled.div`font: 10px/1.4 Arial,sans-serif; letter-spacing: .28em; text-transform: uppercase; color: #afc3ce;`
const Action = styled.button`
  background: #10141888; border: 1px solid #e3edf47a; color: #fff; padding: 11px 22px;
  border-radius: 30px; transition: background .25s, border-color .25s;
  &:hover { background: #253845; border-color: #e3edf4; }
`
const Intro = styled.section`
  position: relative; isolation: isolate; min-height: 100svh; overflow: hidden;
  display: grid; place-items: center; text-align: center; padding: 85px 20px 65px;
  background: radial-gradient(ellipse at 50% 46%, #69869942, transparent 54%), #11181e;
  &::before { content: ''; position: absolute; z-index: -1; inset: 12px; border: 1px solid #b7cbd32e; pointer-events: none; }
  &::after {
    content: ''; position: absolute; z-index: -2; inset: 0; opacity: .27;
    background: url('/lobby.webp') center 43%/cover; filter: brightness(.58) blur(4px);
    transform: scale(1.03);
  }
`
const Title = styled.h1`
  font-weight: 400; margin: 6px 0 0; font-size: clamp(49px, 9vw, 136px); line-height: .93; letter-spacing: -.075em;
`
const Subtitle = styled.p`margin: 16px 0 22px; color: #d4dfe3; font-size: 13px; letter-spacing: .06em;`
const Bell = styled.button`
  position: relative; display: block; margin: 30px auto 17px; width: clamp(136px,20vw,228px); aspect-ratio: 1;
  border: 2px solid #b0c3cb; border-radius: 50%; touch-action: manipulation;
  background:
    radial-gradient(ellipse at 38% 25%, #fff 0 3%, #e4f0f67a 10%, transparent 37%),
    repeating-conic-gradient(from -7deg, #e4eef2 0deg, #606d75 23deg, #d5e3e8 55deg, #2e3e47 88deg, #e4eef2 120deg);
  box-shadow: 0 32px 55px #000c, 0 0 0 9px #1e292f, 0 0 0 10px #b8c7cc4d, inset 0 0 23px #1a292f;
  transition: transform .15s, box-shadow .25s;
  &:hover { box-shadow: 0 28px 60px #000d, 0 0 0 9px #26343c, 0 0 40px #b6d7e66a; }
  &::after {
    content: ''; position: absolute; inset: 36%; border-radius: 50%;
    background: radial-gradient(circle at 34% 29%, #fff 2%, #a6bbc4 24%, #e9f1f5 38%, #52616a 73%);
    box-shadow: 2px 5px 8px #15212a, 0 0 0 1px #e6f3f7;
    transform: scale(${p => p.$pressed ? .78 : 1}); transition: transform .14s;
  }
  &:active { transform: scale(.97); }
  @media (hover:hover) and (pointer:fine) { cursor: none; }
`
const Hand = styled.img`
  position: fixed; z-index: 12; inset: 0 auto auto 0; width: clamp(104px,14vw,185px); pointer-events: none;
  translate: -1% -1%; transform-origin: 1% 1%; display: none;
  filter: drop-shadow(4px 12px 8px #0009);
  &[data-visible='true'] { display: block; }
`
const Curtain = styled.div`
  pointer-events: none; position: fixed; inset: 0; z-index: 15; display: grid; grid-template-columns: 1fr 1fr;
  visibility: ${p => p.$active ? 'visible' : 'hidden'};
  > div {
    background: url('/lace.png') center/250px, linear-gradient(90deg,#718898,#dce9ef 65%,#a6bac8);
    box-shadow: 0 0 58px #eef5f5b3;
    transform: translateX(${p => p.$open ? '-105%' : '0'});
    transition: transform .85s cubic-bezier(.7,0,.2,1);
  }
  > div + div { transform: translateX(${p => p.$open ? '105%' : '0'}); }
`
const Story = styled.section`height: 280svh; position: relative; background: #101418; scroll-margin: 0; @media(prefers-reduced-motion:reduce) { height: auto; }`
const Stage = styled.div`
  position: sticky; top: 0; height: 100svh; overflow: hidden; isolation: isolate;
  background: #192930;
  &::after {
    content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(180deg,#05090c5c,transparent 34%,transparent 53%,#080c10e8);
    pointer-events:none;
  }
  @media(prefers-reduced-motion:reduce) { position: relative; }
`
const LobbyImage = styled.div`
  position: absolute; z-index: -3; inset: 0; background: url('/lobby.webp') center 48%/cover;
  transform: scale(calc(1 + var(--progress, 0) * .55));
  transform-origin: 50% 34%;
  @media(prefers-reduced-motion:reduce) { transform: none; }
`
const VeilCanvas = styled.canvas`position: absolute; z-index: -2; inset: 0; width: 100%; height: 100%; pointer-events:none;`
const StageCopy = styled.div`
  position: absolute; left: clamp(24px,7vw,110px); bottom: clamp(34px,8vh,82px); max-width: min(540px,84vw);
  h2 { font-size: clamp(43px,8vw,104px); line-height: .9; letter-spacing: -.065em; font-weight: 400; margin: 10px 0 16px; }
  p { margin: 0; color: #e1e9ec; }
`
const Progress = styled.div`
  position: absolute; right: clamp(24px,6vw,95px); bottom: 8vh; width: 2px; height: 105px; background: #e1e9ec42;
  &::after { content: ''; position: absolute; inset: 0; transform-origin: top; transform: scaleY(var(--progress,0)); background: #e4eff5; }
`
const Room = styled.section`
  position: relative; min-height: 100svh; isolation: isolate; display: grid; align-items: center; overflow: hidden;
  padding: clamp(26px,8vw,115px);
  color: ${p => p.$night ? '#fff1dc' : '#142733'};
  background: ${p => p.$night ? '#101419' : '#b4c8d2'};
  transition: background .6s, color .6s;
  &::before {
    content: ''; z-index: -2; position: absolute; inset: 0;
    background: url('/room.webp') center/cover;
    opacity: ${p => p.$night ? .2 : .77}; transition: opacity .6s;
  }
  &::after {
    content: ''; z-index: -1; position: absolute; inset: 0; pointer-events: none;
    background: ${p => p.$night
      ? 'radial-gradient(circle 210px at var(--x,65%) var(--y,52%), #e9a15455, #bb74371a 55%, transparent 100%), linear-gradient(90deg,#101419e8,transparent 84%)'
      : 'linear-gradient(90deg,#dfe8edf7, #e6eff1b8 33%, #e6eff100 86%)'};
  }
  ${Label} { color: inherit; opacity: .8; }
  ${Action} { background: ${p => p.$night ? '#211914' : '#213642'}; }
`
const RoomCopy = styled.div`
  width: min(440px,100%); padding: 18px 0; animation: ${fade} .6s ease both;
  h2 { font-size: clamp(47px,8vw,108px); font-weight: 400; line-height: .9; margin: 13px 0 22px; letter-spacing: -.055em; }
  > p { max-width: 33ch; }
`
const Notes = styled.div`
  display: grid; gap: 8px; margin: 22px 0;
  button { display: block; width: 100%; text-align: left; background: #1d1b1abf; color: #f7dfc4; border: 1px solid #c997674d; padding: 10px 14px; }
  p { margin: 6px 4px; font-size: 14px; animation: ${fade} .4s both; }
`
const Flame = styled.span`
  position: absolute; z-index: -1; pointer-events: none; left: var(--x,65%); top: var(--y,52%); translate: -50% -50%;
  height: 25px; width: 12px; border-radius: 70% 40% 60% 50%; background: #fff5c8;
  box-shadow: 0 0 16px 5px #ffc8769c, 0 0 46px 18px #f289423b;
  animation: ${pulse} 1.55s infinite ease-in-out;
`
const clamp = value => Math.min(1, Math.max(0, value))
const mix = (a, b, t) => a + (b - a) * t
const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t) }

function useVeil(section, canvas) {
  useEffect(() => {
    const scene = section.current
    const surface = canvas.current
    const stage = surface.parentElement
    const context = surface.getContext('2d')
    if (!context) return
    const texture = new Image()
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
      const pixelsWide = Math.round(width * scale)
      const pixelsHigh = Math.round(height * scale)
      if (surface.width !== pixelsWide || surface.height !== pixelsHigh) {
        surface.width = pixelsWide
        surface.height = pixelsHigh
      }
      context.setTransform(scale, 0, 0, scale, 0, 0)
      context.clearRect(0, 0, width, height)
      const time = motion.matches ? 1 : clamp((progress - .08) / .73)
      if ((!motion.matches && progress < .08) || !texture.naturalWidth) return
      const flight = smooth(time / .83)
      const settle = smooth((time - .65) / .35)
      const size = Math.min(width * .7, 710)
      const landing = .503
      context.globalAlpha = mix(.94, .66, settle) * (motion.matches ? 1 : smooth((progress - .08) / .10))
      const strips = 44
      for (let index = 0; index < strips; index++) {
        const column = index / strips
        const x = mix(-.19, landing, flight) * width + (column - .5) * size * mix(1, .54, settle)
        const arc = Math.sin(Math.PI * flight) * height * .24
        const ripple = Math.sin(column * 15 - time * 12) * mix(42, 5, settle)
        const drape = Math.pow(Math.abs(column - .51) * 2, 1.6) * mix(7, height * .24, settle)
        const y = mix(.78, .28, flight) * height - arc + ripple + drape + (column - .5) * mix(-90, 0, settle)
        context.drawImage(texture, column * texture.width, 0, texture.width / strips, texture.height,
          x, y, size / strips * mix(1, .54, settle) + 1, height * mix(.23, .21, settle))
      }
      context.globalAlpha = 1
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(draw) }
    texture.onload = schedule
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      texture.onload = null
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [section, canvas])
}

function ringBell() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  const audio = new Audio()
  audio.resume().catch(() => {})
  const now = audio.currentTime
  for (const [frequency, volume] of [[891, .14], [1390, .09], [2237, .035]]) {
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.frequency.value = frequency
    envelope.gain.setValueAtTime(volume, now)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + 1.05)
    tone.connect(envelope).connect(audio.destination)
    tone.start(now)
    tone.stop(now + 1.08)
    if (frequency === 891) tone.onended = () => audio.close().catch(() => {})
  }
}

const records = [
  ['베일', '레이스의 틈으로 빛이 지나갑니다. 루시아에서 베일은 바깥의 소음이 멎는 경계입니다.'],
  ['객실 키', '레이스에 싸인 열쇠는 온전히 당신의 시간으로 들어가는 문을 엽니다.'],
]

function App() {
  const hand = useRef(null)
  const lobby = useRef(null)
  const canvas = useRef(null)
  const room = useRef(null)
  const timers = useRef([])
  const [pressed, setPressed] = useState(false)
  const [curtain, setCurtain] = useState('')
  const [night, setNight] = useState(false)
  const [found, setFound] = useState([])
  useVeil(lobby, canvas)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function go(node, instant = false) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    node.scrollIntoView({ behavior: instant || reduced ? 'instant' : 'smooth' })
  }

  function moveHand(event) {
    if (event.pointerType !== 'mouse') return
    hand.current.dataset.visible = 'true'
    hand.current.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)'
  }

  function enter(event) {
    if (pressed || curtain) return
    setPressed(true)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const element = hand.current
    if (!reduced && element.complete && element.naturalWidth) {
      const bounds = event.currentTarget.getBoundingClientRect()
      const x = event.detail ? event.clientX : bounds.x + bounds.width / 2
      const y = event.detail ? event.clientY : bounds.y + bounds.height / 2
      const position = 'translate3d(' + x + 'px,' + y + 'px,0)'
      element.style.transform = position
      element.dataset.visible = 'true'
      element.animate([
        { transform: event.pointerType === 'mouse' ? position : position + ' translate(55px,70px)', opacity: .55 },
        { transform: position + ' scale(.84)', opacity: 1, offset: .54 },
        { transform: position, opacity: 1 },
      ], { duration: 370, easing: 'ease-out' })
    }
    try { ringBell() } catch { /* The transition can run without audio. */ }
    if (reduced) {
      go(lobby.current, true)
      setPressed(false)
      return
    }
    timers.current = [
      setTimeout(() => { element.dataset.visible = 'false'; setCurtain('closed') }, 360),
      setTimeout(() => { go(lobby.current, true); setCurtain('open') }, 500),
      setTimeout(() => { setCurtain(''); setPressed(false); timers.current = [] }, 1390),
    ]
  }

  function openNight() {
    setNight(true)
    go(room.current)
  }

  function reveal(index) {
    setFound(current => current.includes(index) ? current : [...current, index])
  }

  return <>
    <Global />
    <Header>
      <Wordmark href="#reception">The Lucia Hotel</Wordmark>
      <nav aria-label="호텔 둘러보기">
        <a href="#lobby">로비</a>
        <a href="#vigil" onClick={() => setNight(false)}>Vigil 객실</a>
        <a href="#vigil" onClick={event => { event.preventDefault(); openNight() }}>밤의 기록</a>
      </nav>
    </Header>
    <Intro id="reception" onPointerLeave={() => { hand.current.dataset.visible = 'false' }}>
      <div>
        <Label>Reception</Label>
        <Title>The Lucia<br />Hotel</Title>
        <Subtitle>베일 너머, 온전히 당신의 시간.</Subtitle>
        <Bell aria-label="벨을 눌러 입장" $pressed={pressed} onClick={enter} onPointerMove={moveHand}
          onPointerLeave={() => { if (!pressed) hand.current.dataset.visible = 'false' }} />
        <span>벨을 눌러 입장</span>
      </div>
    </Intro>
    <Hand ref={hand} src="/hand.webp" alt="" aria-hidden="true" />
    <Curtain aria-hidden="true" $active={Boolean(curtain)} $open={curtain !== 'closed'}><div /><div /></Curtain>
    <Story id="lobby" ref={lobby}>
      <Stage>
        <LobbyImage />
        <VeilCanvas ref={canvas} aria-hidden="true" />
        <StageCopy>
          <Label>Lobby</Label>
          <h2>베일 너머</h2>
          <p>스크롤을 내려 계단 너머로.</p>
        </StageCopy>
        <Progress aria-hidden="true" />
      </Stage>
    </Story>
    <Room ref={room} id="vigil" $night={night} onPointerMove={event => {
      if (!night) return
      const rect = event.currentTarget.getBoundingClientRect()
      event.currentTarget.style.setProperty('--x', (event.clientX - rect.left) + 'px')
      event.currentTarget.style.setProperty('--y', (event.clientY - rect.top) + 'px')
    }}>
      {night && <Flame aria-hidden="true" />}
      <RoomCopy>
        <Label>{night ? 'Vigil · Night' : 'The Room'}</Label>
        <h2>{night ? '밤의 기록' : 'Vigil'}</h2>
        {night ? <>
          <p>촛불로 오브제를 비춰 이야기를 열어보세요.</p>
          <Notes>{records.map(([title, body], index) => <div key={title}>
            <button type="button" aria-expanded={found.includes(index)} aria-controls={'record-' + index}
              onPointerEnter={event => { if (event.pointerType === 'mouse') reveal(index) }}
              onClick={() => reveal(index)}>{title}</button>
            <p hidden={!found.includes(index)} id={'record-' + index}>{body}</p>
          </div>)}</Notes>
        </> : <p>바깥의 소음에서 잠시 멀어지는 방. 레이스에 감싼 객실 키를 내려놓고, 천천히 불을 끄세요.</p>}
        <Action type="button" onClick={() => setNight(!night)}>{night ? '불 켜기' : '소등하기'}</Action>
      </RoomCopy>
    </Room>
  </>
}

createRoot(document.getElementById('root')).render(<App />)
