import React from 'react'
import styled from 'styled-components'
import { setTheme, useTheme } from '../lib/theme.js'

/** 오른쪽 위의 라이트/다크 버튼 — 누르면 바뀔 쪽의 인장이 보인다. */
const Btn = styled.button`
  position: fixed; top: 22px; right: 26px; z-index: 30; width: 46px; height: 46px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, .4)); transition: transform .3s cubic-bezier(.2, .8, .2, 1);
  &:hover, &:focus-visible { transform: scale(1.1) rotate(-8deg); outline: none; }
  img { display: block; width: 100%; height: 100%; pointer-events: none; user-select: none; }
`
export default function ThemeToggle() {
  const theme = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return <Btn type="button" onClick={() => setTheme(next)} aria-label={next === 'light' ? '라이트 모드로 보기' : '다크 모드로 보기'} title={next === 'light' ? '라이트' : '다크'}>
    <img src={`/images/theme-${next}.webp`} alt="" draggable="false" />
  </Btn>
}
