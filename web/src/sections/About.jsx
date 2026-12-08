import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import { flipSound, preloadFlipSound } from '../lib/sound.js'
import MenuBar from '../components/MenuBar.jsx'
import Night from '../components/Night.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { themed, useTheme } from '../lib/theme.js'
import EdgeFill from '../components/EdgeFill.jsx'
import { PAGES } from '../data/luciaPages.js'
import { NIGHT_PAGES } from '../data/luciaNovel.js'
import { color, font } from '../styles/theme.js'

/**
 * 소개 — 북 스탠드 위의 『루시아 호텔』.
 * 가만히 두면 2초마다 한 장씩 저절로 넘어가고, 누르면 책 쪽으로 확대되면서 그 쪽에서 멈춘다.
 * 종이는 세로 조각으로 나눠 조금씩 꺾어 휘어지게 넘기고, 확대한 뒤에는 종이를 잡고 끌어서 넘길 수도 있다.
 * 배경 그림 두 장(멀리/가까이)은 2560×1440이고, 책은 코드로 그려서 두 그림의 책 받침(판) 위에 맞춘다.
 */
const K = 1920 / 2560 // 그림 → 무대 배율
// 책 받침 윗면의 네 꼭짓점(그림 좌표): 왼위, 오른위, 오른아래, 왼아래
const BOARD_FAR = [[1032, 436], [1528, 436], [1580, 590], [978, 590]]
const BOARD_NEAR = [[712, 362], [1848, 362], [1960, 1005], [602, 1005]]

// 책(펼침면) 한 장의 크기: 한 쪽 660×840
const SW = 1320, SH = 840
const LIFT = 0.5 // 넘어가는 종이가 판에서 떠오를 때 화면에서 위로 올라가는 정도
const AUTO_MS = 2000
const STRIPS = 22 // 넘어가는 종이를 세로로 잘게 나눈 조각 수(휘어지는 정도를 만든다)
const BEND = 90 // 한창 넘어갈 때 종이 끝이 뒤처지는 최대 각도(도)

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
const chaptersOf = pages => {
  let now = 1
  return pages.map(items => {
    const first = items[0].c || now
    items.forEach(item => { if (item.c) now = item.c })
    return [first, now]
  })
}
// 낮: 성경 형식의 『루시아 호텔』(20쪽 = 종이 10장) · 밤: 에세이 소설 『Vigil』(표제면 + 본문 → 종이 장수는 쪽 수에 맞춘다)
const titlesOf = pages => { const t = {}; pages.forEach(items => items.forEach(item => { if (item.c) t[item.c] = item.t })); return t }
const makeBook = (pages, night) => ({ pages, night, chapters: chaptersOf(pages), titles: titlesOf(pages), lastNo: pages.length + 1, leaves: night ? Math.ceil((pages.length + 1) / 2) : 10 })
const DAY_BOOK = makeBook(PAGES, false)
const NIGHT_BOOK = makeBook(NIGHT_PAGES, true)
const BookContext = createContext(DAY_BOOK)

const paper = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .28  0 0 0 0 .3  0 0 0 0 .32  0 0 0 .075 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`
const ink = 'rgba(19, 19, 19, .86)'


const Root = styled.main`position: fixed; inset: 0; z-index: 5; overflow: hidden; background: ${color.mist}; user-select: none; -webkit-user-select: none;`
const Fade = styled.div`position: absolute; inset: 0; pointer-events: none;`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
const Bg = styled.img`position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; user-select: none; pointer-events: none; will-change: transform, opacity;`
const BookBox = styled.div`
  position: absolute; left: 0; top: 0; width: ${SW}px; height: ${SH}px; transform-origin: 0 0; transform-style: preserve-3d;
  cursor: ${p => (p.$zoomed ? 'grab' : 'pointer')}; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-user-drag: none;
  &:active { cursor: ${p => (p.$zoomed ? 'grabbing' : 'pointer')}; }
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
const Half = styled.div`position: absolute; top: 0; width: ${SW / 2}px; height: ${SH}px; overflow: hidden; ${p => (p.$left ? 'left: 0;' : 'left: ' + SW / 2 + 'px;')}`
// 종이 한 장(뼈대): 한가운데(책등)에서 바깥쪽으로 펼쳐진 쪽
const LeafBox = styled.div`
  position: absolute; left: ${SW / 2}px; top: 0; width: ${SW / 2}px; height: ${SH}px; transform-origin: 0 50%; transform-style: preserve-3d;
`
// 종이 조각: 앞 조각의 끝에 이어 붙고, 앞 조각을 기준으로 조금씩 꺾인다
const Strip = styled.div`position: absolute; top: 0; height: ${SH}px; transform-origin: 0 50%; transform-style: preserve-3d;`
const Side = styled.div`
  position: absolute; inset: 0; overflow: hidden; backface-visibility: hidden;
  ${p => p.$back && 'transform: rotateY(180deg);'}
`
const Sheet = styled.div`
  position: absolute; top: 0; width: ${SW / 2}px; height: ${SH}px; background: ${color.white} ${paper};
  &::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(${p => (p.$back ? '270deg' : '90deg')}, rgba(60, 74, 86, .3), rgba(60, 74, 86, .08) 4%, transparent 11%); }
`
const Shade = styled.div`position: absolute; inset: 0; pointer-events: none; background: rgb(30, 42, 52); opacity: 0;`
const Head = styled.div`
  position: absolute; top: 34px; left: ${p => (p.$left ? '62px' : 'auto')}; right: ${p => (p.$left ? 'auto' : '62px')};
  font-family: ${font.bookk}; font-weight: ${p => (p.$essay ? 400 : 700)}; font-size: 15px; letter-spacing: ${p => (p.$essay ? '.06em' : '.12em')}; color: rgba(19, 19, 19, .6);
  ${p => p.$essay && 'font-style: italic;'}
`
const Foot = styled.div`
  position: absolute; bottom: 30px; left: ${p => (p.$left ? '62px' : 'auto')}; right: ${p => (p.$left ? 'auto' : '62px')};
  font-family: ${font.bookk}; font-weight: 700; font-size: 14px; color: rgba(19, 19, 19, .5);
`
const Text = styled.div`
  position: absolute; top: 78px; left: ${p => (p.$left ? '62px' : '50px')}; width: 548px; height: 680px;
  ${p => (p.$novel ? '' : 'column-count: 2; column-gap: 26px; column-fill: auto;')} overflow: hidden;
  font-family: ${font.bookk}; font-weight: 400; font-size: ${p => (p.$novel ? 23 : 26)}px; line-height: 40px; color: ${ink}; word-break: keep-all; letter-spacing: ${p => (p.$novel ? '-.01em' : '-.02em')};
  p { margin: 0; ${p => (p.$novel ? 'text-indent: 1em;' : '')} }
  p.k { text-indent: 0; }
  sup { font-family: ${font.bookk}; font-weight: 700; font-size: 14px; line-height: 0; vertical-align: 8px; margin-right: 4px; color: rgba(19, 19, 19, .55); }
`
const Chapter = styled.div`
  break-inside: avoid; break-after: avoid; margin: 0 0 4px;
  b { display: block; font-family: ${font.bookk}; font-weight: 700; font-size: 28px; line-height: 40px; letter-spacing: .3em; padding-bottom: 2px; border-bottom: 1px solid ${color.brand}; }
  strong { display: block; font-family: ${font.bookk}; font-weight: 700; font-size: 24px; line-height: 40px; margin-top: 4px; }
  i { display: block; font-size: 16px; line-height: 26px; color: rgba(19, 19, 19, .6); margin-bottom: 10px; }
`
// 에세이식 장 머리: 작은 번호 · 큰 제목 · 가는 부제 (성경식 '제 N 장' 없이)
const EssayChapter = styled.div`
  margin: 44px 0 20px; break-inside: avoid;
  &:first-child { margin-top: 6px; }
  em { display: block; font-style: normal; font-family: ${font.bookk}; font-weight: 400; font-size: 17px; line-height: 24px; letter-spacing: .2em; color: rgba(19, 19, 19, .5); }
  strong { display: block; font-family: ${font.bookk}; font-weight: 700; font-size: 31px; line-height: 44px; margin-top: 4px; letter-spacing: -.02em; }
  i { display: block; font-size: 16px; line-height: 26px; margin-top: 6px; color: rgba(19, 19, 19, .6); }
  &::after { content: ''; display: block; width: 36px; margin-top: 18px; border-top: 1px solid rgba(19, 19, 19, .45); }
`
// 나이트 표제면의 십자(검)는 #131313 — 그림의 투명도만 따서 단색으로 채운다
const Mark = styled.div`
  width: 120px; aspect-ratio: 90 / 332; background: #131313; opacity: .92;
  -webkit-mask: url(/images/logo-mark.png) center / contain no-repeat; mask: url(/images/logo-mark.png) center / contain no-repeat;
`
const Title = styled.div`
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  font-family: ${font.bookk}; font-weight: 700; color: ${ink};
  img { width: 120px; opacity: .88; }
  p { margin: 0; font-family: ${font.bookk}; font-weight: 400; font-size: 24px; line-height: 40px; color: rgba(19, 19, 19, .75); letter-spacing: -.01em; }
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

const chevron = right => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', margin: 'auto' }} aria-hidden="true"><path d={right ? 'M8 4l7 7-7 7' : 'M14 4l-7 7 7 7'} /></svg>

function Content({ no, left }) {
  const { pages, chapters, titles, lastNo, night } = useContext(BookContext)
  if (no === 1) {
    return <Title>
      {night ? <Mark aria-hidden="true" /> : <img src="/images/logo-mark.png" alt="" />}
    </Title>
  }
  if (no < 1 || no > lastNo) return null
  const items = pages[no - 2]
  const [first, last] = chapters[no - 2]
  return <>
    <Head $left={left} $essay={night}>{night ? (left ? 'Vigil' : titles[last]) : left ? `루시아 호텔 · 제${first}장` : `제${last}장 · 루시아 호텔`}</Head>
    <Text $left={left} $novel={night}>
      {items.map((item, index) => item.c
        ? night
          ? <EssayChapter key={index}><em>{String(item.c).padStart(2, '0')}</em><strong>{item.t}</strong><i>{item.s}</i></EssayChapter>
          : <Chapter key={index}><b>제 {item.c} 장</b><strong>{item.t}</strong><i>{item.s}</i></Chapter>
        : <p key={index} className={item.k ? 'k' : undefined}>{item.v ? <sup>{item.v}</sup> : null}{item.x}</p>)}
    </Text>
    {no === lastNo && <End>{night ? 'Vigil — 밤을 새워 지키는 기도' : 'In the name of what was, what is, and what shall be.'}</End>}
    <Foot $left={left}>{no}</Foot>
  </>
}

// 종이 한 장. curl이면 세로 조각 여러 개로 나눠 휘어지게 하고, 아니면 한 조각(평평한 종이)으로 그린다.
const Leaf = React.memo(function Leaf({ index, curl, register }) {
  const n = curl ? STRIPS : 1
  const half = SW / 2
  const w = half / n
  const build = j => {
    const width = w + (j < n - 1 ? 1 : 0) // 조각 사이에 실금이 생기지 않게 살짝 겹친다
    return <Strip key={j} data-s={j} style={{ left: j === 0 ? 0 : w, width }}>
      <Side><Sheet style={{ left: -j * w }}><Content no={2 * index + 1} left={false} /></Sheet><Shade /></Side>
      <Side $back><Sheet $back style={{ left: -(half - (j * w + width)) }}><Content no={2 * index + 2} left /></Sheet><Shade /></Side>
      {j < n - 1 && build(j + 1)}
    </Strip>
  }
  return <LeafBox ref={el => register(index, el)}>{build(0)}</LeafBox>
})

const rad = Math.PI / 180
// 종이의 각도(0=오른쪽에 펼쳐짐, 180=왼쪽에 펼쳐짐)에 맞춰 조각들을 꺾고 음영을 입힌다
function paintLeaf(el, index, theta, leaves) {
  if (!el) return
  el.style.transform = `translateZ(${(theta > 90 ? index : leaves - index) * 0.3}px) rotateY(${-theta}deg)`
  const strips = el.querySelectorAll('[data-s]')
  const n = strips.length
  const bend = BEND * Math.sin(theta * rad)
  let angle = theta
  strips.forEach((strip, j) => {
    if (j > 0) {
      const turn = (bend * (0.25 + 0.75 * (j / (n - 1)))) / n
      angle -= turn
      strip.style.transform = `rotateY(${turn}deg)`
    }
    const s = Math.sin(Math.min(Math.max(angle, 0), 180) * rad)
    strip.children[0].lastChild.style.opacity = (0.34 * Math.pow(s, 1.2)).toFixed(3)
    strip.children[1].lastChild.style.opacity = (0.16 * s).toFixed(3)
  })
}

export default function About(props) {
  const theme = useTheme()
  const book = theme === 'dark' ? NIGHT_BOOK : DAY_BOOK
  // 낮/밤을 바꾸면 다른 책이 처음부터 펼쳐지도록 통째로 새로 그린다
  return <BookContext.Provider value={book}><AboutScene key={theme} leaves={book.leaves} {...props} /></BookContext.Provider>
}

function AboutScene({ leaves, onLobby, onCollection, onReservation }) {
  const theme = useTheme()
  const root = useRef(null)
  const book = useRef(null)
  const far = useRef(null)
  const near = useRef(null)
  const edgeFar = useRef(null)
  const edgeNear = useRef(null)
  const progress = useRef(0)
  const frame = useRef(0)
  const leafEls = useRef([])
  const angles = useRef(Array(leaves).fill(0)) // 종이마다 지금 각도
  const motions = useRef([]) // 진행 중인 넘김 {leaf, from, to, start, delay, dur}
  const drag = useRef(null)
  const loop = useRef(0)
  const spreadRef = useRef(0)
  const [spread, setSpread] = useState(0) // 0~10: 지금 펼쳐진 면
  const [curl, setCurl] = useState(() => new Set()) // 지금 휘어지는 종이(조각으로 나눠 그리는 종이)
  const [zoomed, setZoomed] = useState(false)
  const still = false
  useFitScale(root)

  // 이 화면에서는 로고 워터마크를 숨기고 스크롤을 잠근다
  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    preloadFlipSound()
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
  useEffect(() => () => { cancelAnimationFrame(frame.current); cancelAnimationFrame(loop.current) }, [])

  const register = useCallback((i, el) => { leafEls.current[i] = el }, [])
  const paint = leaf => paintLeaf(leafEls.current[leaf], leaf, angles.current[leaf], leaves)
  // 조각 구조가 바뀌면(휘어지는 종이가 바뀌면) 다시 그린다
  useLayoutEffect(() => { for (let i = 0; i < leaves; i++) paint(i) })

  const needCurl = (leaf, on) => setCurl(set => {
    if (set.has(leaf) === on) return set
    const next = new Set(set)
    if (on) next.add(leaf); else next.delete(leaf)
    return next
  })

  // 종이를 움직이는 반복(넘김이 있는 동안만 돈다)
  const tick = useCallback(now => {
    loop.current = 0
    const list = motions.current
    list.forEach(m => {
      const t = now - m.start - m.delay
      if (t < 0) return
      const k = Math.min(1, t / m.dur)
      angles.current[m.leaf] = m.from + (m.to - m.from) * ease(k)
      paint(m.leaf)
      if (k >= 1) m.done = true
    })
    const finished = list.filter(m => m.done)
    if (finished.length) {
      motions.current = list.filter(m => !m.done)
      finished.forEach(m => { if (!motions.current.some(o => o.leaf === m.leaf) && !(drag.current && drag.current.leaf === m.leaf)) needCurl(m.leaf, false) })
    }
    if (motions.current.length) loop.current = requestAnimationFrame(tick)
  }, [])
  const turnLeaf = useCallback((leaf, to, { delay = 0, dur = 950 } = {}) => {
    motions.current = motions.current.filter(m => m.leaf !== leaf)
    needCurl(leaf, true)
    motions.current.push({ leaf, from: angles.current[leaf], to, start: performance.now(), delay, dur: still ? 1 : dur })
    if (!loop.current) loop.current = requestAnimationFrame(tick)
  }, [tick, still])

  const move = useCallback(to => { spreadRef.current = to; setSpread(to) }, [])
  const flip = useCallback(dir => {
    const now = spreadRef.current
    const leaf = dir > 0 ? now : now - 1
    if (leaf < 0 || leaf >= leaves) return
    turnLeaf(leaf, dir > 0 ? 180 : 0)
    flipSound()
    move(now + dir)
  }, [move, turnLeaf])
  const rewind = useCallback(() => {
    flipSound(0.8)
    for (let i = 0; i < spreadRef.current; i++) turnLeaf(i, 0, { delay: (spreadRef.current - 1 - i) * 90, dur: 750 })
    move(0)
  }, [move, turnLeaf])

  // 가만히 두면 2초마다 한 장씩 넘어가고, 끝에 닿으면 처음으로 되감는다
  useEffect(() => {
    if (zoomed || still) return undefined
    const id = setInterval(() => { if (spreadRef.current >= leaves) rewind(); else flip(1) }, AUTO_MS)
    return () => clearInterval(id)
  }, [zoomed, still, flip, rewind])

  // 확대 중에는 방향키로 넘기고 Esc로 돌아간다
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape' && zoomed) zoomTo(0)
      if (zoomed && event.key === 'ArrowRight') flip(1)
      if (zoomed && event.key === 'ArrowLeft') flip(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomed, zoomTo, flip])

  // 책을 누르면 확대, 확대한 뒤에는 쪽을 누르거나 종이를 잡고 끌어서 넘긴다
  const unit = event => {
    const box = book.current.getBoundingClientRect()
    return (event.clientX - box.left) / box.width // 0(책 왼쪽 끝) ~ 1(오른쪽 끝)
  }
  const onDown = event => {
    event.stopPropagation()
    const u = unit(event)
    const side = u >= 0.5 ? 1 : -1
    const now = spreadRef.current
    const leaf = side > 0 ? now : now - 1
    drag.current = { x: event.clientX, u0: u, side, leaf: leaf >= 0 && leaf < leaves ? leaf : -1, active: false, last: u, lastT: performance.now(), v: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onMove = event => {
    const d = drag.current
    if (!d || !zoomed || d.leaf < 0) return
    if (!d.active) {
      if (Math.abs(event.clientX - d.x) < 6) return
      d.active = true
      motions.current = motions.current.filter(m => m.leaf !== d.leaf)
      needCurl(d.leaf, true)
    }
    const u = unit(event)
    const grab = Math.max(0.18, Math.abs(d.u0 - 0.5) * 2) // 종이를 잡은 곳이 한가운데에서 얼마나 먼지(0~1)
    const cos = Math.min(1, Math.max(-1, ((u - 0.5) * 2) / grab))
    angles.current[d.leaf] = Math.acos(cos) / rad
    paint(d.leaf)
    const t = performance.now()
    if (t > d.lastT) d.v = (d.v * 0.5) + (((u - d.last) / (t - d.lastT)) * 1000) * 0.5
    d.last = u; d.lastT = t
  }
  const onUp = event => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!zoomed) { zoomTo(1); return }
    if (!d.active) { // 그냥 눌렀다 뗀 것: 눌린 쪽 방향으로 한 장 넘긴다
      flip(d.side > 0 ? 1 : -1)
      return
    }
    const theta = angles.current[d.leaf]
    const forward = d.v * -d.side // 종이를 넘기는 방향으로 빠르게 쳤는지(+) 되돌렸는지(-)
    let done = d.side > 0 ? theta > 90 : theta < 90
    if (forward > 1.8) done = true
    else if (forward < -1.8) done = false
    const to = done ? (d.side > 0 ? 180 : 0) : (d.side > 0 ? 0 : 180)
    turnLeaf(d.leaf, to, { dur: 220 + 520 * (Math.abs(to - theta) / 180) })
    flipSound(done ? 1 : 0.6)
    if (done) move(d.side > 0 ? d.leaf + 1 : d.leaf)
  }

  return <Root ref={root} aria-label="소개 — 루시아 호텔">
    <Fade ref={edgeFar}><EdgeFill src={themed('about-bg.webp', theme)} /></Fade>
    <Fade ref={edgeNear} style={{ opacity: 0 }}><EdgeFill src={themed('about-bg-near.webp', theme)} /></Fade>
    <Stage onClick={() => zoomed && zoomTo(0)}>
      <Bg ref={far} src={themed('about-bg.webp', theme)} alt="" draggable="false" />
      <Bg ref={near} src={themed('about-bg-near.webp', theme)} alt="" draggable="false" style={{ opacity: 0 }} />
      <BookBox ref={book} $zoomed={zoomed} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClick={event => event.stopPropagation()} onDragStart={event => event.preventDefault()}>
        <Cover />
        <Stack $left $n={spread} />
        <Stack $n={leaves - spread} />
        <Half $left><Sheet $back /></Half>
        <Half><Sheet /></Half>
        {Array.from({ length: leaves }, (_, i) => <Leaf key={i} index={i} curl={curl.has(i)} register={register} />)}
      </BookBox>
      <Arrow type="button" style={{ left: 96 }} $on={zoomed} disabled={spread <= 0} aria-label="이전 쪽" onClick={event => { event.stopPropagation(); flip(-1) }}>{chevron(false)}</Arrow>
      <Arrow type="button" style={{ right: 96 }} $on={zoomed} disabled={spread >= leaves} aria-label="다음 쪽" onClick={event => { event.stopPropagation(); flip(1) }}>{chevron(true)}</Arrow>
    </Stage>
    {theme === 'dark' && <Night />}
    <ThemeToggle />
    <MenuBar tone={theme === 'dark' ? undefined : 'dark'} current="about" onLobby={onLobby} onCollection={onCollection} onReservation={onReservation} />
  </Root>
}
