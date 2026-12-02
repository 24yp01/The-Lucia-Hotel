import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import styled from 'styled-components'
import { Global, OilFilter } from './ui.jsx'
import Reception from './Reception.jsx'
import Unveil from './Unveil.jsx'
import { Concept, Walk, Lucia, ObjectsSection, FilmsSection, VigilSection, Candle, Footer } from './Sections.jsx'

const Header = styled.header`
  position: fixed; z-index: 40; top: 0; left: 0; right: 0; padding: 16px clamp(16px, 5vw, 56px);
  display: flex; justify-content: space-between; align-items: center; gap: 12px;
  color: var(--ink); background: color-mix(in srgb, var(--paper) 72%, transparent); backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
  transition: translate .5s ease, opacity .5s ease, background .8s;
  &[data-show='false'] { translate: 0 -100%; opacity: 0; pointer-events: none; }
  a { text-decoration: none; }
  nav { display: flex; align-items: center; gap: clamp(10px, 2.4vw, 28px); font: 500 12px var(--serif); letter-spacing: .16em; text-transform: uppercase; }
  @media (max-width: 760px) { nav a { display: none; } }
`
const Mark = styled.a`font: 600 17px/1 var(--kr); letter-spacing: .12em; white-space: nowrap;`
const Mode = styled.button`
  border: 1px solid var(--line); background: transparent; border-radius: 30px; padding: 7px 14px;
  font: 500 11px var(--serif); letter-spacing: .16em; text-transform: uppercase;
`
const Whiteout = styled.div`position: fixed; inset: 0; z-index: 50; pointer-events: none; opacity: 0; background: #f7fafc;`

function App() {
  const reception = useRef(null)
  const sanctuary = useRef(null)
  const unveil = useRef(null)
  const white = useRef(null)
  const [dark, setDark] = useState(false)
  const [header, setHeader] = useState(false)

  useEffect(() => { document.documentElement.dataset.mode = dark ? 'dark' : 'light' }, [dark])
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setHeader(entry.intersectionRatio < .35), { threshold: [0, .35, 1] })
    observer.observe(reception.current)
    return () => observer.disconnect()
  }, [])

  const whiteout = useCallback(duration => white.current.animate(
    [{ opacity: 0 }, { opacity: 1 }], { duration, easing: 'ease-in', fill: 'forwards' }).finished, [])

  // 벨 → 빛 속으로 → 하늘에서 베일이 내려오는 조각상
  const enter = useCallback(() => {
    window.scrollTo({ top: sanctuary.current.offsetTop, behavior: 'instant' })
    unveil.current?.play()
    white.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, easing: 'ease-out', fill: 'forwards' })
  }, [])

  return <>
    <Global />
    <OilFilter />
    <Header data-show={String(header)}>
      <Mark href="#reception">루시아 호텔</Mark>
      <nav aria-label="호텔 둘러보기">
        <a href="#sanctuary">Sanctuary</a>
        <a href="#lucia">Lucia</a>
        <a href="#objects">Objects</a>
        <a href="#films">Films</a>
        <a href="#vigil">Vigil</a>
        <Mode type="button" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? 'Light' : 'Dark'}</Mode>
      </nav>
    </Header>
    <main>
      <Reception sectionRef={reception} onWhiteout={whiteout} onEnter={enter} />
      <Unveil sectionRef={sanctuary} controlRef={unveil} />
      <Concept />
      <Walk />
      <Lucia />
      <ObjectsSection />
      <FilmsSection />
      <VigilSection dark={dark} setDark={setDark} />
    </main>
    <Footer />
    {dark && <Candle />}
    <Whiteout ref={white} aria-hidden="true" />
  </>
}

createRoot(document.getElementById('root')).render(<App />)
