import React from 'react'
import styled from 'styled-components'
import { color } from '../styles/theme.js'

// 다음 장면 자리표시. 로비 스크롤 연출을 여기에 만든다.
const Section = styled.section`
  min-height: 100svh; display: grid; place-items: center; text-align: center; background: ${color.black}; color: ${color.white};
  h2 { margin: 0 0 8px; font-weight: 500; font-size: clamp(34px, 6vw, 80px); letter-spacing: -.05em; }
  p { margin: 0; opacity: .6; }
`

export default function Lobby() {
  return <Section id="lobby">
    <div>
      <h2>루시아 호텔</h2>
      <p>로비 · 다음 장면</p>
    </div>
  </Section>
}
