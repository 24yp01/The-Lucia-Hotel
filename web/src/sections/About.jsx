import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import styled, { css, keyframes } from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import MenuBar from '../components/MenuBar.jsx'
import EdgeFill from '../components/EdgeFill.jsx'
import { PAGES } from '../data/luciaPages.js'
import { prefersReducedMotion } from '../lib/sound.js'
import { color, font } from '../styles/theme.js'

/**
 * 소개 — 북 스탠드 위의 『루시아기』.
 * 가만히 두면 5초마다 한 장씩 저절로 넘어가고, 누르면 책 쪽으로 확대되면서 그 쪽에서 멈춘다.
 * 배경 그림 두 장(멀리/가까이)은 2560×1440이고, 책은 코드로 그려서 두 그림의 책 받침(판) 위에 맞춘다.
 */
const K = 1920 / 2560 // 그림 → 무대 배율
// 책 받침 윗면의 네 꼭짓점(그림 좌표): 왼위, 오른위, 오른아래, 왼아래
const BOARD_FAR = [[1032, 436], [1528, 436], [1580, 590], [978, 590]]
const BOARD_NEAR = [[712, 362], [1848, 362], [1960, 1005], [602, 1005]]

// 책(펼침면) 한 장의 크기: 한 쪽 660×840
const SW = 1320, SH = 840
const LEAVES = 10 // 20쪽 = 종이 10장
const LIFT = 0.5 // 넘어가는 종이가 판에서 떠오를 때 화면에서 위로 올라가는 정도
const AUTO_MS = 5000

const place = (quad, [u0, u1, v0, v1]) => {
  const [tl, tr, br, bl] = quad
  const at = (u, v) => [0, 1].map(i => (1 - v) * ((1 - u) * tl[i] + u * tr[i]) + v * ((1 - u) * bl[i] + u * br[i]))
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map(([x, y]) => [x * K, y * K])
}
const FAR = place(BOARD_FAR, [0.035, 0.965, 0.05, 0.95])
const NEAR = place(BOARD_NEAR, [0.05, 0.95, 0.05, 0.95])
const centroid = quad => [0, 1].map(i => quad.reduce((sum, p) => sum + p[i], 0) / 4)
const width = quad => (Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]) + Math.hypot(quad[2][0] - quad[3][0], quad[2][1] - quad[3][1])) / 2
const C1 = centroid(BOARD_FAR).map(v => v * K)
const C2 = centroid(BOARD_NEAR).map(v => v * K)
const ZOOM = width(BOARD_NEAR) / width(BOARD_FAR) // 멀리 그림을 이만큼 키우면 가까이 그림의 판과 같은 크기

// 사각형(SW×SH)을 네 점으로 옮기는 변환(원근 포함) → CSS matrix3d
function matrixFor(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dy1 * dx2
  const g = (dx3 * dy2 - dy3 * dx2) / det
  const h = (dx1 * dy3 - dy1 * dx3) / det
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3
  const lift = LIFT * Math.hypot(x1 - x0, y1 - y0) / SW // 책이 작게 보일 때는 떠오르는 높이도 같이 작아진다
  return `matrix3d(${a / SW},${d / SW},0,${g / SW},${b / SH},${e / SH},0,${h / SH},0,${-lift},1,0,${x0},${y0},0,1)`
}
const smooth = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) }
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

// 쪽 머리말에 쓸 장 번호(쪽의 처음·마지막 장)
const CHAPTERS = (() => {
  let now = 1
  return PAGES.map(items => {
    const first = items[0].c || now
    items.forEach(item => { if (item.c) now = item.c })
    return [first, now]
  })
})()
const LAST_NO = PAGES.length + 1 // 마지막 쪽(1쪽은 표제면)

const paper = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .28  0 0 0 0 .3  0 0 0 0 .32  0 0 0 .075 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`
const body = `'Noto Serif KR', 'Noto Serif CJK KR', ${font.serif}`
const ink = 'rgba(19, 19, 19, .86)'

const shade = keyframes`0% { opacity: 0; } 45% { opacity: .5; } 100% { opacity: 0; }`
const shadeB = keyframes`0% { opacity: 0; } 45% { opacity: .5; } 100% { opacity: 0; }`

const Root = styled.main`position: fixed; inset: 0; z-index: 5; overflow: hidden; background: ${color.mist};`
const Fade = styled.div`position: absolute; inset: 0; pointer-events: none;`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
const Bg = styled.img`position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; user-select: none; pointer-events: none; will-change: transform, opacity;`
const BookBox = styled.div`
  position: absolute; left: 0; top: 0; width: ${SW}px; height: ${SH}px; transform-origin: 0 0; transform-style: preserve-3d;
  cursor: ${p => (p.$zoomed ? 'default' : 'pointer')};
`
const Cover = styled.div`
  position: absolute; left: -26px; top: -26px; width: ${SW + 52}px; height: ${SH + 52}px; border-radius: 10px;
  background: linear-gradient(#8fa9ba, #7b97aa); box-shadow: 0 26px 40px rgba(52, 84, 110, .34), inset 0 0 0 2px rgba(228, 237, 244, .35);
`
const Stack = styled.div`
  position: absolute; top: 6px; height: ${SH - 12}px; width: ${p => p.$n * 2}px; transition: width .9s cubic-bezier(.45, .05, .25, 1);
  background: repeating-linear-gradient(90deg, #f3f3f0 0 1px, #d5d7d3 1px 2px);
  ${p => (p.$left ? 'left: 0; transform: translateX(-100%);' : 'left: ' + SW + 'px;')}
`
const Half = styled.div`position: absolute; top: 0; width: ${SW / 2}px; height: ${SH}px; ${p => (p.$left ? 'left: 0;' : 'left: ' + SW / 2 + 'px;')}`
const Leaf = styled.div`
  position: absolute; left: ${SW / 2}px; top: 0; width: ${SW / 2}px; height: ${SH}px; transform-origin: 0 50%; transform-style: preserve-3d;
  transform: translateZ(${p => (p.$flipped ? p.$i * 0.3 : (LEAVES - p.$i) * 0.3)}px) rotateY(${p => (p.$flipped ? -180 : 0)}deg);
  transition: transform ${p => (p.$fast ? 0.7 : 0.95)}s cubic-bezier(.45, .05, .25, 1) ${p => p.$delay}s;
  ${p => p.$instant && 'transition: none;'}
`
const Face = styled.div`
  position: absolute; inset: 0; overflow: hidden; backface-visibility: hidden; background: ${color.white} ${paper};
  ${p => p.$back && 'transform: rotateY(180deg);'}
  &::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(${p => (p.$back || p.$right ? '270deg' : '90deg')}, rgba(60, 74, 86, .3), rgba(60, 74, 86, .08) 4%, transparent 11%); }
  &::after {
    content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0;
    background: linear-gradient(${p => (p.$back || p.$right ? '270deg' : '90deg')}, rgba(40, 52, 62, .55), rgba(40, 52, 62, 0) 70%);
    ${p => p.$turn > 0 && css`animation: ${p.$turn % 2 ? shade : shadeB} ${p.$fast ? 0.7 : 0.95}s ease-in-out ${p.$delay}s both;`}
  }
`
const Head = styled.div`
  position: absolute; top: 34px; left: ${p => (p.$left ? '62px' : 'auto')}; right: ${p => (p.$left ? 'auto' : '62px')};
  font-family: ${font.bookk}; font-weight: 700; font-size: 15px; letter-spacing: .12em; color: rgba(19, 19, 19, .6);
`
const Foot = styled.div`
  position: absolute; bottom: 30px; left: ${p => (p.$left ? '62px' : 'auto')}; right: ${p => (p.$left ? 'auto' : '62px')};
  font-family: ${font.bookk}; font-weight: 700; font-size: 14px; color: rgba(19, 19, 19, .5);
`
const Text = styled.div`
  position: absolute; top: 78px; left: ${p => (p.$left ? '62px' : '50px')}; width: 548px; height: 680px;
  column-count: 2; column-gap: 26px; column-fill: auto; overflow: hidden;
  font-family: ${body}; font-weight: 400; font-size: 26px; line-height: 40px; color: ${ink}; word-break: keep-all; letter-spacing: -.02em;
  p { margin: 0; }
  sup { font-family: ${font.bookk}; font-weight: 700; font-size: 14px; line-height: 0; vertical-align: 8px; margin-right: 4px; color: rgba(19, 19, 19, .55); }
`
const Chapter = styled.div`
  break-inside: avoid; break-after: avoid; margin: 0 0 4px;
  b { display: block; font-family: ${font.bookk}; font-weight: 700; font-size: 28px; line-height: 40px; letter-spacing: .3em; padding-bottom: 2px; border-bottom: 1px solid ${color.brand}; }
  strong { display: block; font-family: ${font.bookk}; font-weight: 700; font-size: 24px; line-height: 40px; margin-top: 4px; }
  i { display: block; font-size: 16px; line-height: 26px; color: rgba(19, 19, 19, .6); margin-bottom: 10px; }
`
const Title = styled.div`
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  font-family: ${font.bookk}; font-weight: 700; color: ${ink};
  img { width: 62px; opacity: .85; margin-bottom: 38px; }
  h1 { margin: 0; font-size: 66px; line-height: 1.1; letter-spacing: .22em; padding-left: .22em; }
  small { margin-top: 18px; font-size: 14px; letter-spacing: .5em; padding-left: .5em; color: rgba(19, 19, 19, .6); }
  hr { width: 120px; border: 0; border-top: 1px solid ${color.brand}; margin: 44px 0 36px; }
  p { margin: 0; font-family: ${body}; font-weight: 400; font-size: 19px; line-height: 32px; color: rgba(19, 19, 19, .72); letter-spacing: -.01em; }
`
const End = styled.div`
  position: absolute; left: 50px; width: 548px; bottom: 74px; text-align: center; font-size: 15px; line-height: 26px; color: rgba(19, 19, 19, .6); font-style: italic;
  &::before { content: ''; display: block; width: 90px; margin: 0 auto 14px; border-top: 1px solid ${color.brand}; }
`
const Arrow = styled.button`
  position: absolute; top: 504px; width: 58px; height: 58px; padding: 0; border-radius: 50%; border: 1px solid rgba(19, 19, 19, .35);
  background: rgba(245, 245, 243, .55); color: ${color.black}; display: flex; cursor: pointer;
  opacity: ${p => (p.$on ? 0.85 : 0)}; pointer-events: ${p => (p.$on ? 'auto' : 'none')}; transition: opacity .4s, background .2s;
  &:hover:not(:disabled) { opacity: 1; background: rgba(245, 245, 243, .85); }
  &:disabled { opacity: ${p => (p.$on ? 0.25 : 0)}; cursor: default; }
`
const Back = styled.button`
  position: absolute; left: 50%; bottom: 36px; transform: translateX(-50%); margin: 0; padding: 8px 18px; border: 0; background: none; cursor: pointer;
  font-family: ${font.bookk}; font-weight: 700; font-size: 16px; letter-spacing: .08em; color: ${color.black};
  opacity: ${p => (p.$on ? 0.6 : 0)}; pointer-events: ${p => (p.$on ? 'auto' : 'none')}; transition: opacity .4s;
  &:hover { opacity: 1; }
`

const chevron = right => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: 'auto' }} aria-hidden="true"><path d={right ? 'M8 4l7 7-7 7' : 'M14 4l-7 7 7 7'} /></svg>

function Content({ no, left }) {
  if (no === 1) {
    return <Title>
      <img src="/images/logo-mark.png" alt="" />
      <h1>루시아기</h1>
      <small>THE BOOK OF LUCIA</small>
      <hr />
      <p>호텔 루시아의 시작과<br />그 집의 규례를 기록한 책</p>
    </Title>
  }
  if (no < 1 || no > LAST_NO) return null
  const items = PAGES[no - 2]
  const [first, last] = CHAPTERS[no - 2]
  return <>
    <Head $left={left}>{left ? `루시아기 · 제${first}장` : `제${last}장 · 루시아기`}</Head>
    <Text $left={left}>
      {items.map((item, index) => item.c
        ? <Chapter key={index}><b>제 {item.c} 장</b><strong>{item.t}</strong><i>{item.s}</i></Chapter>
        : <p key={index}><sup>{item.v}</sup>{item.x}</p>)}
    </Text>
    {no === LAST_NO && <End>In the name of what was, what is, and what shall be.</End>}
    <Foot $left={left}>{no}</Foot>
  </>
}

export default function About({ onLobby, onCollection, onReservation }) {
  const root = useRef(null)
  const book = useRef(null)
  const far = useRef(null)
  const near = useRef(null)
  const edgeFar = useRef(null)
  const edgeNear = useRef(null)
  const progress = useRef(0)
  const frame = useRef(0)
  const [spread, setSpread] = useState(0) // 0~10: 지금 펼쳐진 면
  const [rewind, setRewind] = useState(false)
  const [turns, setTurns] = useState(() => Array(LEAVES).fill(0))
  const [zoomed, setZoomed] = useState(false)
  const still = useMemo(() => prefersReducedMotion(), [])
  useFitScale(root)

  // 이 화면에서는 로고 워터마크를 숨기고 스크롤을 잠근다
  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    scrollTo(0, 0)
    return () => html.style.removeProperty('--wm')
  }, [])

  // 확대 정도(0~1)에 맞춰 책·두 배경을 한꺼번에 움직인다
  const apply = useCallback(t => {
    progress.current = t
    const quad = FAR.map((p, i) => [p[0] + (NEAR[i][0] - p[0]) * t, p[1] + (NEAR[i][1] - p[1]) * t])
    if (book.current) book.current.style.transform = matrixFor(quad)
    if (far.current) {
      far.current.style.transformOrigin = `${C1[0]}px ${C1[1]}px`
      far.current.style.transform = `translate(${(C2[0] - C1[0]) * t}px, ${(C2[1] - C1[1]) * t}px) scale(${1 + (ZOOM - 1) * t})`
      far.current.style.opacity = 1 - smooth(0.5, 0.95, t)
    }
    if (near.current) {
      near.current.style.opacity = smooth(0.35, 0.8, t)
      near.current.style.transform = `scale(${1.04 - 0.04 * t})`
    }
    if (edgeFar.current) edgeFar.current.style.opacity = 1 - smooth(0.4, 0.9, t)
    if (edgeNear.current) edgeNear.current.style.opacity = smooth(0.4, 0.9, t)
  }, [])
  useLayoutEffect(() => { apply(0) }, [apply])

  const zoomTo = useCallback(target => {
    cancelAnimationFrame(frame.current)
    const from = progress.current
    const duration = still ? 1 : 1300 * Math.abs(target - from)
    const start = performance.now()
    const step = now => {
      const k = duration <= 1 ? 1 : Math.min(1, (now - start) / duration)
      apply(from + (target - from) * ease(k))
      if (k < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
    setZoomed(target === 1)
  }, [apply, still])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const spreadRef = useRef(0)
  const move = useCallback(to => { spreadRef.current = to; setSpread(to) }, [])
  const flip = useCallback(dir => {
    const now = spreadRef.current
    const leaf = dir > 0 ? now : now - 1
    if (leaf < 0 || leaf >= LEAVES) return
    setTurns(list => list.map((n, i) => (i === leaf ? n + 1 : n)))
    move(now + dir)
  }, [move])
  const next = useCallback(() => flip(1), [flip])
  const prev = useCallback(() => flip(-1), [flip])

  // 가만히 두면 5초마다 한 장씩 넘어가고, 끝에 닿으면 처음으로 되감는다
  useEffect(() => {
    if (zoomed || still) return undefined
    let reset
    const id = setInterval(() => {
      if (spreadRef.current >= LEAVES) {
        setRewind(true)
        move(0)
        reset = setTimeout(() => setRewind(false), 1700)
      } else flip(1)
    }, AUTO_MS)
    return () => { clearInterval(id); clearTimeout(reset) }
  }, [zoomed, still, flip, move])

  // 확대 중에는 방향키로 넘기고 Esc로 돌아간다
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape' && zoomed) zoomTo(0)
      if (zoomed && event.key === 'ArrowRight') next()
      if (zoomed && event.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomed, zoomTo, next, prev])

  const onBook = event => {
    event.stopPropagation()
    if (!zoomed) { zoomTo(1); return }
    const box = book.current.getBoundingClientRect()
    if (event.clientX < box.left + box.width / 2) prev()
    else next()
  }

  return <Root ref={root} aria-label="소개 — 루시아기">
    <Fade ref={edgeFar}><EdgeFill src="/images/about-bg.webp" /></Fade>
    <Fade ref={edgeNear} style={{ opacity: 0 }}><EdgeFill src="/images/about-bg-near.webp" /></Fade>
    <Stage onClick={() => zoomed && zoomTo(0)}>
      <Bg ref={far} src="/images/about-bg.webp" alt="" draggable="false" />
      <Bg ref={near} src="/images/about-bg-near.webp" alt="" draggable="false" style={{ opacity: 0 }} />
      <BookBox ref={book} $zoomed={zoomed} onClick={onBook}>
        <Cover />
        <Stack $left $n={spread} />
        <Stack $n={LEAVES - spread} />
        <Half $left><Face $right /></Half>
        <Half><Face /></Half>
        {Array.from({ length: LEAVES }, (_, i) => {
          const flipped = i < spread
          const delay = rewind ? (LEAVES - 1 - i) * 0.07 : 0
          return <Leaf key={i} $i={i} $flipped={flipped} $delay={delay} $fast={rewind} $instant={still}>
            <Face $turn={turns[i]} $fast={rewind} $delay={delay}><Content no={2 * i + 1} left={false} /></Face>
            <Face $back $turn={turns[i]} $fast={rewind} $delay={delay}><Content no={2 * i + 2} left /></Face>
          </Leaf>
        })}
      </BookBox>
      <Arrow type="button" style={{ left: 96 }} $on={zoomed} disabled={spread <= 0} aria-label="이전 쪽" onClick={event => { event.stopPropagation(); prev() }}>{chevron(false)}</Arrow>
      <Arrow type="button" style={{ right: 96 }} $on={zoomed} disabled={spread >= LEAVES} aria-label="다음 쪽" onClick={event => { event.stopPropagation(); next() }}>{chevron(true)}</Arrow>
      <Back type="button" $on={zoomed} onClick={event => { event.stopPropagation(); zoomTo(0) }}>돌아가기</Back>
    </Stage>
    <MenuBar tone="dark" current="about" onLobby={onLobby} onCollection={onCollection} onReservation={onReservation} />
  </Root>
}
