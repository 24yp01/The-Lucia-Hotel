import React, { useEffect, useRef } from 'react'
import styled from 'styled-components'
import { color } from '../theme.js'

const Section = styled.section`
  position: relative; isolation: isolate; padding: clamp(80px, 16vh, 180px) clamp(24px, 7vw, 110px);
  background: ${color.black}; color: ${color.white};
  &::before { content: ''; position: absolute; inset: 0; z-index: -1; opacity: .16;
    background: url('/lobby.webp') center/cover fixed; filter: grayscale(.7) blur(2px); }
`
const Head = styled.header`
  margin-bottom: 14vh;
  small { font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .4em; text-transform: uppercase; color: ${color.brand}; }
  h2 { font-family: 'Noto Serif KR', serif; font-weight: 500; font-size: clamp(36px, 6vw, 80px); margin: 12px 0 0; letter-spacing: -.05em; }
`
const Step = styled.article`
  display: grid; gap: 6px; margin: 0 0 22vh; max-width: 560px;
  margin-left: ${p => p.$offset}%;
  opacity: 0; transform: translateY(40px); transition: opacity 1s, transform 1s;
  &[data-in='true'] { opacity: 1; transform: none; }
  h3 { font: italic 400 clamp(54px, 9vw, 130px)/.95 'Cormorant Garamond', serif; margin: 0; color: ${color.white}; letter-spacing: -.02em; }
  p { margin: 0; font-size: 15px; color: ${color.brand}; letter-spacing: .04em; }
  @media (max-width: 700px) { margin-left: 0; }
  @media (prefers-reduced-motion: reduce) { opacity: 1; transform: none; transition: none; }
`
const Quote = styled.p`
  margin: 0; max-width: 520px; font-size: 14px; line-height: 1.9; opacity: .75;
`

const steps = [
  ['Veil', '성스러운 영역과 세속적인 영역의 경계', 0],
  ['Lace', '그 경계를 눈에 보이게 만드는 물질적 표현', 24],
  ['Cathedral', '보호받는 영역을 공간으로 구현', 48],
]

export default function Lucia() {
  const root = useRef(null)
  useEffect(() => {
    const items = root.current.querySelectorAll('[data-step]')
    const watcher = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) entry.target.dataset.in = 'true'
    }, { threshold: .35 })
    items.forEach(item => watcher.observe(item))
    return () => watcher.disconnect()
  }, [])

  return <Section id="lucia" ref={root}>
    <Head>
      <small>The Blessed Lucia · 보호의 서사</small>
      <h2>악령 들림에 대항하는 이들을 돕던 전구자, 루치아.</h2>
    </Head>
    {steps.map(([word, line, offset]) => <Step key={word} data-step $offset={offset}>
      <h3>{word}</h3>
      <p>{line}</p>
    </Step>)}
    <Quote>In the name of what was, what is, and what shall be.</Quote>
  </Section>
}
