import React, { useEffect, useMemo, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import MenuBar from '../components/MenuBar.jsx'
import Night from '../components/Night.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'
import { themed, useTheme } from '../lib/theme.js'
import EdgeFill from '../components/EdgeFill.jsx'
import { color, font } from '../styles/theme.js'

/**
 * 예약 — 열쇠판에서 열쇠를 고르면 초대장이 펼쳐진다(프론트엔드 전용).
 * 배경 그림(2816×1584)의 고리 위치에 맞춰 열쇠 18개를 걸고, 좌표는 1920×1080 무대 기준으로 옮긴다.
 */
const SRC_W = 2816
const K = 1920 / SRC_W // 그림 → 무대 배율
const HOOK_X0 = 866, HOOK_DX = 215.2 // 첫 고리 x, 칸 간격
const RING_Y0 = 420, ROW_DY = [0, 280, 557] // 첫 줄 고리 아래 y, 줄 간격
const PLATE_X0 = 861, PLATE_DX = 218.2, PLATE_Y = [629, 909, 1186] // 이름판 중심

const ROOMS = []
;[4, 3, 2].forEach((floor, row) => {
  for (let col = 0; col < 6; col++) {
    ROOMS.push({
      no: `${floor}0${col + 1}`,
      hx: (HOOK_X0 + HOOK_DX * col) * K,
      hy: (RING_Y0 + ROW_DY[row]) * K,
      px: (PLATE_X0 + PLATE_DX * col) * K,
      py: PLATE_Y[row] * K,
      delay: ((row * 6 + col) * 0.37) % 2.4,
    })
  }
})

const today = () => new Date().toISOString().slice(0, 10)
const addDay = (iso, n) => { const d = new Date(iso); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }

const sway = keyframes`
  0%, 100% { transform: rotate(-1.1deg) translateZ(0); }
  50% { transform: rotate(1.1deg) translateZ(0); }
`
const rise = keyframes`from { opacity: 0; transform: translate(-50%, -48%) scale(.96); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); }`

const Root = styled.main`position: fixed; inset: 0; z-index: 5; overflow: hidden; background: ${color.mist};`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
const Overlay = styled(Stage)`z-index: 7; pointer-events: none; > form { pointer-events: auto; }`
const Wall = styled.img`position: absolute; inset: 0; width: 1920px; height: 1080px; user-select: none;`

const Plate = styled.span`
  position: absolute; width: 56px; margin-left: -28px; margin-top: -9px; text-align: center; pointer-events: none;
  font-family: ${font.bookk}; font-weight: 700; font-size: 11px; line-height: 18px; letter-spacing: .5px;
  color: rgba(19, 19, 19, .5);
`
const Swing = styled.span`
  display: block; width: 100%; height: 100%; transform-origin: 50% 0; will-change: transform; backface-visibility: hidden;
  animation: ${sway} 6.4s ease-in-out infinite; animation-delay: -${p => p.$d}s;
`
const KeyBtn = styled.button`
  position: absolute; width: 56px; height: 116px; margin: 0 0 0 -28px; padding: 0; border: 0; background: none; cursor: pointer;
  transform-origin: 50% 0; transition: transform .35s cubic-bezier(.2, .8, .2, 1), opacity .4s ease, filter .35s;
  opacity: ${p => (p.$taken ? 0 : 1)}; pointer-events: ${p => (p.$taken ? 'none' : 'auto')};
  &:hover, &:focus-visible { transform: scale(1.22); z-index: 4; filter: drop-shadow(0 8px 10px rgba(143, 169, 186, .55)); outline: none; }
  &:hover ${Swing}, &:focus-visible ${Swing} { animation-play-state: paused; }
  img { position: absolute; left: 50%; top: 10px; height: 100px; transform: translateX(-50%); pointer-events: none; user-select: none;
    filter: contrast(1.1) saturate(1.25) drop-shadow(0 0 .6px rgba(52, 84, 110, .95)) drop-shadow(1px 3px 2.5px rgba(52, 84, 110, .5)); }
  svg { position: absolute; left: 50%; top: -2px; margin-left: -8px; pointer-events: none; }
`
/* 블러는 backdrop-filter 대신 미리 흐려 둔 그림으로 깐다(브라우저 창 크기를 바꿀 때 배경이 깨져 보이는 일을 막는다) */
const Veil = styled.div`
  position: absolute; inset: 0; z-index: 6; overflow: hidden; background: #9fb6c5;
  animation: ${keyframes`from { opacity: 0; } to { opacity: 1; }`} .4s ease both;
`
const fadeOut = keyframes`to { opacity: 0; }`
const leave = keyframes`to { opacity: 0; transform: translate(-50%, -50%) scale(.92); }`
/* 초대장: 실제 레이스 천 사진(투명 배경). 얇은 천 안쪽에 흰 글씨로 쓴다 */
const Invite = styled.form`
  position: absolute; left: 50%; top: 50%; width: 600px; aspect-ratio: 1190 / 1575; box-sizing: border-box;
  transform: translate(-50%, -50%); animation: ${p => (p.$leaving ? leave : rise)} ${p => (p.$leaving ? '.45s' : '.55s')} cubic-bezier(.2, .8, .2, 1) both;
  pointer-events: ${p => (p.$leaving ? 'none' : 'auto')};   background: url(${p => p.$bg}) center / 100% 100% no-repeat; filter: drop-shadow(0 26px 28px rgba(40, 62, 82, .38));
  font-family: ${font.bookk}; font-weight: 700; color: ${color.white};
`
const Tint = styled.span`position: absolute; left: 10%; right: 10%; top: 30%; bottom: 14%; background: radial-gradient(ellipse 62% 56% at 50% 50%, rgba(94, 124, 146, .42), rgba(94, 124, 146, 0) 100%); pointer-events: none; animation: ${p => (p.$leaving ? fadeOut : 'none')} .3s ease forwards;`
const Paper = styled.div`
  position: absolute; left: 22%; right: 22%; top: 34%; bottom: 20%; display: flex; flex-direction: column;
  animation: ${p => (p.$leaving ? fadeOut : 'none')} .3s ease forwards;
`
const Room = styled.p`margin: 0 0 10px; text-align: center; font-size: 14px; letter-spacing: 2px; color: rgba(245, 245, 243, .85);`
const Row = styled.div`display: grid; grid-template-columns: 1fr 1fr; gap: 14px;`
const Field = styled.label`
  display: block; margin-bottom: 17px; font-size: 12px; line-height: 16px; letter-spacing: .5px; color: rgba(245, 245, 243, .8);
  input, textarea {
    display: block; width: 100%; box-sizing: border-box; margin-top: 3px; padding: 0 2px; height: 32px; border: 0; border-bottom: 1px solid rgba(245, 245, 243, .7);
    background: transparent; font: inherit; font-size: 15px; line-height: 22px; color: ${color.white}; outline: none; border-radius: 0; cursor: text; color-scheme: dark;
  }
  input::placeholder, textarea::placeholder { color: rgba(245, 245, 243, .55); }
  input:focus, textarea:focus { border-bottom-color: #fff; }
  input[type='date']::-webkit-inner-spin-button, input[type='date']::-webkit-clear-button { display: none; -webkit-appearance: none; }
`
const Submit = styled.button`
  display: block; width: 100%; margin-top: auto; padding: 11px 0; border: 0; border-radius: 999px; cursor: pointer;
  background: ${p => (p.$dark ? '#2A2E2F' : color.white)}; color: ${p => (p.$dark ? 'rgba(245, 245, 243, .92)' : 'rgba(19, 19, 19, .8)')}; font-family: ${font.bookk}; font-weight: 700; font-size: 15px; letter-spacing: 2px;
  transition: opacity .2s; &:disabled { opacity: .5; cursor: default; }
`
/* 봉투: 덮개(문)가 닫히고 → 왁스가 찍힌다. 덮개가 있던 자리를 조금 넉넉하게 비워 원래 덮개 흔적이 안 남게 한다 */
const HOLE = 'polygon(0 0, 100% 0, 97.5% 14.5%, 50.5% 68.5%, 2.5% 14.5%)'
const BODY = 'polygon(0 0, 2.5% 14.5%, 50.5% 68.5%, 97.5% 14.5%, 100% 0, 100% 100%, 0 100%)'
const Env = styled.div`
  position: absolute; left: 50%; top: 50%; width: 560px; height: 392px; margin: -196px 0 0 -280px; z-index: 12; perspective: 1500px; pointer-events: none;
  opacity: ${p => (p.$phase === 'fade' ? 0 : 1)}; transition: opacity 1.2s ease;
  animation: ${keyframes`from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; }`} .5s ease backwards;
  filter: drop-shadow(0 22px 22px rgba(52, 84, 110, .3));
`
const Open = styled.img`position: absolute; inset: 0; width: 100%; height: 100%; user-select: none; opacity: ${p => (p.$closed ? 0 : 1)}; transition: opacity .2s linear ${p => (p.$closed ? '.8s' : '0s')};`
const Body = styled.img`position: absolute; inset: 0; width: 100%; height: 100%; clip-path: ${BODY}; user-select: none; opacity: ${p => (p.$closed ? 1 : 0)}; transition: opacity .2s linear ${p => (p.$closed ? '.7s' : '0s')};`
const Flap = styled.div`
  position: absolute; inset: 0; z-index: 3; transform-origin: 50% 0;
  transform: rotateX(${p => (p.$closed ? 0 : 180)}deg); transition: transform .95s cubic-bezier(.45, .05, .25, 1);
  img { width: 100%; height: 100%; clip-path: ${HOLE}; display: block; user-select: none; }
`
const Wax = styled.img`
  position: absolute; left: 50%; top: 261px; width: 112px; margin: -56px 0 0 -56px; z-index: 4; user-select: none;
  opacity: ${p => (p.$on ? 1 : 0)}; transform: scale(${p => (p.$on ? 1 : 1.6)});
  transition: transform .42s cubic-bezier(.2, 1.5, .4, 1), opacity .22s ease;
  filter: drop-shadow(0 8px 6px rgba(52, 84, 110, .4));
`
const Toast = styled.p`
  position: absolute; left: 50%; bottom: 96px; margin: 0; padding: 20px 44px; transform: translateX(-50%); white-space: nowrap; z-index: 6;
  border-radius: 999px; background: rgba(110, 140, 160, .96); border: 1px solid rgba(245, 245, 243, .75);
  box-shadow: 0 14px 34px rgba(52, 84, 110, .45); text-align: center;
  font-family: ${font.bookk}; font-weight: 700; font-size: 22px; letter-spacing: .5px; color: ${color.white};
  animation: ${keyframes`0% { opacity: 0; transform: translate(-50%, 16px); } 8%, 86% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; transform: translate(-50%, 0); }`} 6s ease both;
`

export default function Reservation({ onLobby, onAbout, onCollection }) {
  const theme = useTheme()
  const root = useRef(null)
  const firstField = useRef(null)
  const [open, setOpen] = useState(null) // 고른 객실
  const [phase, setPhase] = useState('form') // form → fold → close → wax → fade
  const [booked, setBooked] = useState([])
  const [toast, setToast] = useState(null)
  const timers = useRef([])
  const [form, setForm] = useState({ name: '', inDate: today(), outDate: addDay(today(), 1), note: '' })
  useFitScale(root)

  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    scrollTo(0, 0)
    return () => { html.style.removeProperty('--wm'); timers.current.forEach(clearTimeout) }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = event => { if (event.key === 'Escape' && phase === 'form') close() }
    window.addEventListener('keydown', onKey)
    firstField.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open, phase])

  const valid = useMemo(() => form.name.trim() && form.inDate && form.outDate > form.inDate, [form])
  const set = key => event => setForm(value => ({ ...value, [key]: event.target.value }))
  const nights = Math.max(1, Math.round((new Date(form.outDate) - new Date(form.inDate)) / 86400000))

  function pick(room) { setPhase('form'); setOpen(room) }
  function close() { setOpen(null); setPhase('form') }
  function finish() {
    setBooked(list => [...list, open.no])
    setToast({ key: Date.now(), text: `${open.no}호 예약이 접수되었어요 · ${form.inDate.slice(5).replace('-', '.')} → ${form.outDate.slice(5).replace('-', '.')}` })
    setOpen(null); setPhase('form')
  }
  // 편지가 봉투에 들어가고 → 덮개가 닫히고 → 왁스가 찍힌 뒤 → 천천히 사라진다
  function submit(event) {
    event.preventDefault()
    if (!valid || phase !== 'form') return
    setPhase('fold')
    const at = [[800, 'close'], [1950, 'wax'], [3600, 'fade'], [4800, 'done']]
    timers.current = at.map(([ms, name]) => setTimeout(() => (name === 'done' ? finish() : setPhase(name)), ms))
  }

  return <Root ref={root} id="reservation" aria-label="예약">
    <EdgeFill src={themed('reservation-bg.webp', theme)} />
    <Stage>
      <Wall src={themed('reservation-bg.webp', theme)} alt="" draggable="false" />
      {ROOMS.map(room => <React.Fragment key={room.no}>
        <Plate style={{ left: room.px, top: room.py }}>{room.no}</Plate>
        <KeyBtn type="button" style={{ left: room.hx, top: room.hy }} $taken={open?.no === room.no || booked.includes(room.no)}
          aria-label={`${room.no}호 열쇠 — 초대장 쓰기`} onClick={() => pick(room)}>
          <Swing $d={room.delay}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.2" fill="none" stroke="#8FA9BA" strokeOpacity=".55" strokeWidth="3" />
              <circle cx="8" cy="8" r="6.2" fill="none" stroke="#F5F5F3" strokeWidth="1.6" />
            </svg>
            <img src={themed('key.webp', theme)} alt="" draggable="false" />
          </Swing>
        </KeyBtn>
      </React.Fragment>)}
    </Stage>
    {open && <Veil onClick={phase === 'form' ? close : undefined}>
      <EdgeFill src={themed('reservation-veil.webp', theme)} />
      <Stage><Wall src={themed('reservation-veil.webp', theme)} alt="" draggable="false" /></Stage>
    </Veil>}
    <Overlay>
      {open && phase !== 'fade' && <Invite $bg={themed('invitation-lace.webp', theme)} $leaving={phase !== 'form'} onSubmit={submit} onClick={event => event.stopPropagation()} style={{ zIndex: 11 }} aria-label={`${open.no}호 초대장`}>
        <Tint $leaving={phase !== 'form'} />
        <Paper $leaving={phase !== 'form'}>
          <>
            <Room>{open.no}호</Room>
            <Field>성함<input ref={firstField} value={form.name} onChange={set('name')} placeholder="이름을 적어주세요" autoComplete="name" /></Field>
            <Row>
              <Field>체크인<input type="date" min={today()} value={form.inDate} onChange={event => {
                const inDate = event.target.value
                setForm(value => ({ ...value, inDate, outDate: value.outDate > inDate ? value.outDate : addDay(inDate, 1) }))
              }} /></Field>
              <Field>체크아웃<input type="date" min={addDay(form.inDate, 1)} value={form.outDate} onChange={set('outDate')} /></Field>
            </Row>
            <Field>요청사항<input value={form.note} onChange={set('note')} placeholder="전하고 싶은 말이 있다면" autoComplete="off" /></Field>
            <Submit type="submit" $dark={theme === 'dark'} disabled={!valid}>초대장 봉인하기</Submit>
          </>
        </Paper>
      </Invite>}
      {open && phase !== 'form' && <Env $phase={phase} aria-hidden="true">
        <Open src={themed('envelope-open.webp', theme)} alt="" $closed={phase === 'close' || phase === 'wax' || phase === 'fade'} />
        <Body src={themed('envelope-closed.webp', theme)} alt="" $closed={phase === 'close' || phase === 'wax' || phase === 'fade'} />
        <Flap $closed={phase === 'close' || phase === 'wax' || phase === 'fade'}><img src={themed('envelope-closed.webp', theme)} alt="" /></Flap>
        <Wax src={themed('wax-seal.webp', theme)} alt="" $on={phase === 'wax' || phase === 'fade'} />
      </Env>}
      {toast && <Toast key={toast.key} role="status">{toast.text}</Toast>}
    </Overlay>
    {theme === 'dark' && <Night z={5} />}
    <ThemeToggle />
    <MenuBar tone={theme === 'dark' ? undefined : 'dark'} current="reservation" onLobby={onLobby} onAbout={onAbout} onCollection={onCollection} />
  </Root>
}
