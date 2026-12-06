import React, { useRef } from 'react'
import styled from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import { color, font } from '../styles/theme.js'

/** 시작 화면과 같은 위치·서체의 상단 메뉴(1920×1080 기준). 컬렉션·예약 화면이 함께 쓴다. */
const Wrap = styled.div`position: absolute; inset: 0; pointer-events: none; z-index: 20;`
const Bar = styled.nav`
  position: absolute; left: 50%; top: 0; width: 1920px; height: 90px;
  transform: translateX(-50%) scale(var(--f, 1)); transform-origin: 50% 0;
  button {
    position: absolute; top: 50px; margin: 0; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; white-space: nowrap;
    font-family: ${font.bookk}; font-weight: 700; font-size: 20px; line-height: normal; letter-spacing: -0.6px; color: ${p => (p.$dark ? color.black : color.white)};
    opacity: ${p => (p.$dark ? .6 : .85)}; transition: opacity .2s;
  }
  button:hover, button[aria-current='page'] { opacity: 1; }
`

export default function MenuBar({ tone, current, onLobby, onAbout, onCollection, onReservation }) {
  const ref = useRef(null)
  useFitScale(ref)
  const page = name => (current === name ? 'page' : undefined)
  return <Wrap ref={ref}>
    <Bar aria-label="주 메뉴" $dark={tone === 'dark'}>
      <button type="button" style={{ left: 695 }} onClick={onLobby}>로비</button>
      <button type="button" style={{ left: 853 }} aria-current={page('about')} onClick={onAbout}>소개</button>
      <button type="button" style={{ left: 1011 }} aria-current={page('collection')} onClick={onCollection}>컬렉션</button>
      <button type="button" style={{ left: 1188 }} aria-current={page('reservation')} onClick={onReservation}>예약</button>
    </Bar>
  </Wrap>
}
