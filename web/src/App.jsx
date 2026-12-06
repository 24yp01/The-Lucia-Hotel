import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import GlobalStyle from './styles/GlobalStyle.jsx'
import HandCursor from './components/HandCursor.jsx'
import Watermark from './components/Watermark.jsx'
import Reception from './sections/Reception.jsx'
import ArchScene from './sections/ArchScene.jsx'
import About from './sections/About.jsx'
import Collection from './sections/Collection.jsx'
import Reservation from './sections/Reservation.jsx'
import { prefersReducedMotion } from './lib/sound.js'
import { color } from './styles/theme.js'

// 벨 화면이 사라질 때 뒤에 깔리는 배경 (벨 배경과 같은 브랜드 컬러)
const Back = styled.div`position: fixed; inset: 0; background: ${color.brand};`
// 벨 화면은 아치가 내려오는 동안에도 뒤에 그대로 보인다
const Under = styled.div`position: fixed; inset: 0; z-index: 1;`

export default function App() {
  const timers = useRef([])
  const [scene, setScene] = useState('reception') // reception → arch
  const [run, setRun] = useState(0) // 로비로 돌아올 때마다 올라가는 번호(처음 상태로 다시 시작)

  // 입장 전에는 스크롤하지 않는다
  useEffect(() => {
    document.documentElement.dataset.locked = 'true'
    return () => { delete document.documentElement.dataset.locked; timers.current.forEach(clearTimeout) }
  }, [])

  // 벨을 누르면 벨 화면이 부드럽게 사라지고 아치 장면이 시작된다
  function enter() {
    if (prefersReducedMotion()) { setScene('arch'); return }
    timers.current = [setTimeout(() => setScene('arch'), 600)]
  }

  // 메뉴의 '로비': 벨 온보딩을 처음부터 다시 시작한다
  function lobby() {
    timers.current.forEach(clearTimeout)
    document.documentElement.dataset.locked = 'true'
    scrollTo(0, 0)
    setScene('reception')
    setRun(value => value + 1)
  }

  // 메뉴의 '컬렉션' / '예약': 화면 전환
  function go(name) {
    timers.current.forEach(clearTimeout)
    setScene(name)
  }
  const about = () => go('about')
  const collection = () => go('collection')
  const reservation = () => go('reservation')

  return <>
    <GlobalStyle />
    <Back aria-hidden="true" />
    <HandCursor key={run} />
    <Watermark />
    <Under><Reception key={run} onEnter={enter} /></Under>
    {scene === 'about' && <About onLobby={lobby} onCollection={collection} onReservation={reservation} />}
    {scene === 'collection' && <Collection onLobby={lobby} onAbout={about} onReservation={reservation} />}
    {scene === 'reservation' && <Reservation onLobby={lobby} onAbout={about} onCollection={collection} />}
    {scene === 'arch' && <ArchScene onLobby={lobby} onAbout={about} onCollection={collection} onReservation={reservation} />}
  </>
}
