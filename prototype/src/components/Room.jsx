import React from 'react'
import styled, { keyframes } from 'styled-components'
import { color } from '../theme.js'

const fade = keyframes`from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; }`

const Section = styled.section`
  position: relative; isolation: isolate; min-height: 100svh; overflow: hidden;
  display: grid; align-items: center; padding: clamp(26px, 8vw, 115px);
  color: ${p => p.$night ? '#fff1dc' : '#142733'};
  background: ${p => p.$night ? color.black : '#b4c8d2'};
  transition: background .8s, color .8s;
  &::before { content: ''; position: absolute; inset: 0; z-index: -3; background: url('/room.webp') center/cover;
    opacity: ${p => p.$night ? .12 : .8}; transition: opacity .8s; }
  &::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
    background: ${p => p.$night
      ? 'radial-gradient(circle 240px at var(--x, 65%) var(--y, 52%), #e9a15440, transparent 100%)'
      : 'linear-gradient(90deg, #dfe8edf7, #e6eff1b8 33%, #e6eff100 86%)'}; }
`
const Copy = styled.div`
  width: min(460px, 100%); animation: ${fade} .6s ease both;
  small { font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .4em; text-transform: uppercase; opacity: .8; }
  h2 { font-family: 'Noto Serif KR', serif; font-weight: 500; font-size: clamp(47px, 8vw, 108px); line-height: .95; margin: 12px 0 20px; letter-spacing: -.05em; }
  p { max-width: 34ch; margin: 0 0 24px; }
`
const Switch = styled.button`
  background: ${p => p.$night ? '#211914' : color.black}; color: ${color.white}; border: 1px solid #ffffff55;
  padding: 12px 26px; border-radius: 30px; font: inherit; transition: background .3s, border-color .3s;
  &:hover { background: ${p => p.$night ? '#3a2a1c' : color.secondary}; border-color: #fff; }
  &:focus-visible { outline: 2px solid #e9b989; outline-offset: 6px; }
`
/* 촛불 커서가 비추는 곳에서만 보이는 숨은 이야기 */
const Hidden = styled.div`
  position: absolute; inset: 0; z-index: -2; padding: clamp(26px, 8vw, 115px); pointer-events: none;
  display: grid; align-content: center; justify-items: end; gap: 7vh; text-align: right;
  color: #ffd9a3;
  -webkit-mask-image: radial-gradient(circle 210px at var(--x, 65%) var(--y, 52%), #000 0, #000 38%, transparent 100%);
  mask-image: radial-gradient(circle 210px at var(--x, 65%) var(--y, 52%), #000 0, #000 38%, transparent 100%);
  h3 { font-family: 'Noto Serif KR', serif; font-weight: 400; font-size: clamp(24px, 3.4vw, 46px); margin: 0; letter-spacing: -.03em; }
  p { margin: 0; max-width: 40ch; font-size: 14px; line-height: 1.9; opacity: .9; }
  small { font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .35em; text-transform: uppercase; opacity: .75; }
  @media (max-width: 700px) { justify-items: start; text-align: left; align-content: end; }
`

export default function Room({ sectionRef, night, onToggle }) {
  function track(event) {
    if (!night) return
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--x', (event.clientX - rect.left) + 'px')
    event.currentTarget.style.setProperty('--y', (event.clientY - rect.top) + 'px')
  }

  return <Section id="vigil" ref={sectionRef} $night={night} onPointerMove={track}>
    {night && <Hidden aria-label="숨겨진 이야기">
      <div><small>Vigil</small><h3>“당신이 잠든 동안, Lucia가 깨어 있다.”</h3></div>
      <p>Vigil에는 ‘깨어 지켜본다’는 뜻이 있습니다. 투숙객이 잠들기 전, 다른 조명은 모두 꺼지고 아주 작은 불빛 하나만 남아 서서히 사라집니다.</p>
      <p>루치아는 악령 들림에 시달리는 사람들을 돕던 전구자로 전해집니다. 이 방의 불빛은 그 보호를 설명하지 않고, 하룻밤의 경험으로 보여줍니다.</p>
    </Hidden>}
    <Copy>
      <small>{night ? 'Vigil · Night' : 'The Room'}</small>
      <h2>{night ? '밤의 기록' : 'Vigil'}</h2>
      <p>{night
        ? '어둠 속에서 촛불을 움직여 숨겨진 이야기를 찾아보세요.'
        : '바깥의 소음에서 잠시 멀어지는 방. 천천히 불을 끄세요.'}</p>
      <Switch type="button" $night={night} onClick={onToggle}>{night ? '불 켜기' : '소등하기'}</Switch>
    </Copy>
  </Section>
}
