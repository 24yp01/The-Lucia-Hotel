import React from 'react'
import styled from 'styled-components'
import { color } from '../theme.js'

const Section = styled.section`
  min-height: 90svh; display: grid; place-items: center; text-align: center; padding: 12vh 24px;
  background: linear-gradient(180deg, #dce6ec, ${color.brand}); color: #142733;
`
const Card = styled.div`
  position: relative; width: min(300px, 70vw); aspect-ratio: 5/7; margin: 0 auto 40px; border-radius: 18px;
  background: url('/lace.png') center/150px, linear-gradient(160deg, #fff, #dbe6ec);
  box-shadow: 0 30px 60px #254b9155, inset 0 0 0 10px #ffffffcc, inset 0 0 0 11px #8fa9ba88;
  transform: rotate(-4deg); transition: transform .6s;
  &:hover { transform: rotate(0) translateY(-8px); }
  &::before, &::after { content: ''; position: absolute; top: 50%; width: 46%; height: 12%; background: ${color.white};
    border-radius: 50% 10% 50% 10%; box-shadow: 0 6px 14px #254b9144; }
  &::before { left: 50%; transform-origin: 0 50%; transform: rotate(-24deg); }
  &::after { right: 50%; transform-origin: 100% 50%; transform: rotate(24deg) scaleX(-1); }
`
const Text = styled.div`
  small { font: 11px/1.4 'Cormorant Garamond', serif; letter-spacing: .4em; text-transform: uppercase; opacity: .7; }
  h2 { font-family: 'Noto Serif KR', serif; font-weight: 500; font-size: clamp(30px, 5vw, 60px); margin: 10px 0 14px; letter-spacing: -.04em; }
  p { max-width: 40ch; margin: 0 auto 36px; }
  footer { font: italic 15px 'Cormorant Garamond', serif; opacity: .8; }
`

export default function Key() {
  return <Section id="key">
    <div>
      <Card role="img" aria-label="레이스 커버와 리본으로 감싼 객실 카드키" />
      <Text>
        <small>The Veiled Key</small>
        <h2>베일에 싸인 열쇠</h2>
        <p>객실 카드키를 미사보에서 영감을 받은 레이스와 리본으로 감쌌습니다. 보호받는 공간으로 들어서는 경계입니다.</p>
        <footer>@theluciahotel · in the name of what was, what is, and what shall be.</footer>
      </Text>
    </div>
  </Section>
}
