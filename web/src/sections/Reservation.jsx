import React, { useEffect, useMemo, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import MenuBar from '../components/MenuBar.jsx'
import EdgeFill from '../components/EdgeFill.jsx'
import { prefersReducedMotion } from '../lib/sound.js'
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
  0%, 100% { transform: rotate(-1.6deg); }
  50% { transform: rotate(1.6deg); }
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
  display: block; width: 100%; height: 100%; transform-origin: 50% 0;
  animation: ${sway} 5.2s ease-in-out infinite; animation-delay: -${p => p.$d}s;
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
const Veil = styled.div`
  position: absolute; inset: 0; z-index: 6; background: rgba(143, 169, 186, .74); backdrop-filter: blur(5px);
  animation: ${keyframes`from { opacity: 0; } to { opacity: 1; }`} .4s ease both;
`
const fadeOut = keyframes`to { opacity: 0; }`
const leave = keyframes`to { transform: translate(-50%, calc(-50% - 228px)) scale(.45); }`
/* 초대장: 실제 레이스 천 사진(투명 배경). 얇은 천 안쪽에 흰 글씨로 쓴다 */
const Invite = styled.form`
  position: absolute; left: 50%; top: 50%; width: 600px; aspect-ratio: 1190 / 1575; box-sizing: border-box;
  transform: translate(-50%, -50%); animation: ${p => (p.$leaving ? leave : rise)} ${p => (p.$leaving ? '.55s' : '.55s')} cubic-bezier(.2, .8, .2, 1) both;
  pointer-events: ${p => (p.$leaving ? 'none' : 'auto')}; opacity: ${p => (p.$hidden ? 0 : 1)};
  background: url(/images/invitation-lace.webp) center / 100% 100% no-repeat; filter: drop-shadow(0 26px 28px rgba(40, 62, 82, .38));
  font-family: ${font.bookk}; font-weight: 700; color: ${color.white};
`
const Tint = styled.span`position: absolute; left: 10%; right: 10%; top: 30%; bottom: 14%; background: radial-gradient(ellipse 62% 56% at 50% 50%, rgba(94, 124, 146, .42), rgba(94, 124, 146, 0) 100%); pointer-events: none; animation: ${p => (p.$leaving ? fadeOut : 'none')} .3s ease forwards;`
const Paper = styled.div`
  position: absolute; left: 18%; right: 18%; top: 34%; bottom: 20%; display: flex; flex-direction: column;
  animation: ${p => (p.$leaving ? fadeOut : 'none')} .3s ease forwards;
`
const Room = styled.p`margin: 0 0 10px; text-align: center; font-size: 14px; letter-spacing: 2px; color: rgba(245, 245, 243, .85);`
const Row = styled.div`display: grid; grid-template-columns: 1fr 1fr; gap: 16px;`
const Field = styled.label`
  display: block; margin-bottom: 9px; font-size: 12px; letter-spacing: .5px; color: rgba(245, 245, 243, .8);
  input, textarea {
    display: block; width: 100%; box-sizing: border-box; margin-top: 3px; padding: 5px 2px; border: 0; border-bottom: 1px solid rgba(245, 245, 243, .7);
    background: transparent; font: inherit; font-size: 15px; color: ${color.white}; outline: none; border-radius: 0; cursor: text; color-scheme: dark;
  }
  input::placeholder, textarea::placeholder { color: rgba(245, 245, 243, .55); }
  textarea { resize: none; height: 34px; }
  input:focus, textarea:focus { border-bottom-color: #fff; }
`
const Stepper = styled.div`
  display: flex; align-items: center; gap: 16px; margin-top: 3px; font-size: 15px; color: ${color.white};
  button { width: 28px; height: 28px; border: 1px solid rgba(245, 245, 243, .8); border-radius: 50%; background: transparent; color: ${color.white}; font: inherit; font-size: 15px; cursor: pointer; }
  button:hover { background: rgba(245, 245, 243, .2); }
`
const Submit = styled.button`
  display: block; width: 100%; margin-top: auto; padding: 11px 0; border: 0; border-radius: 999px; cursor: pointer;
  background: ${color.white}; color: rgba(19, 19, 19, .8); font-family: ${font.bookk}; font-weight: 700; font-size: 15px; letter-spacing: 2px;
  transition: opacity .2s; &:disabled { opacity: .5; cursor: default; }
`
const Close = styled.button`
  position: absolute; right: 19%; top: 22%; width: 28px; height: 28px; border: 0; background: none; cursor: pointer; color: ${color.white}; font-size: 22px; line-height: 1; z-index: 2;
`
const KeyOnPaper = styled.img`
  position: absolute; right: -30px; top: -34px; height: 120px; transform: rotate(18deg); z-index: 3; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(143, 169, 186, .5));
`
/* 봉투: 편지가 열린 봉투 속으로 들어가고 → 덮개가 닫히고 → 왁스가 찍힌다 (에셋: envelope-open/closed, wax-seal) */
const FLAP = 'polygon(3% 0, 97% 0, 94% 14%, 50% 66.5%, 6% 14%)'
const BODY = 'polygon(0 0, 3% 0, 6% 14%, 50% 66.5%, 94% 14%, 97% 0, 100% 0, 100% 100%, 0 100%)'
const Env = styled.div`
  position: absolute; left: 50%; top: 50%; width: 560px; height: 392px; margin: -170px 0 0 -280px; z-index: 12; perspective: 1500px; pointer-events: none;
  opacity: ${p => (p.$phase === 'fade' ? 0 : 1)}; transition: opacity 1.2s ease;
`
const OpenImg = styled.img`
  position: absolute; left: 0; top: -250px; width: 560px; user-select: none;
  opacity: ${p => (p.$on ? 1 : 0)}; transition: opacity .35s ease;
  animation: ${keyframes`from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; }`} .5s ease backwards;
  filter: drop-shadow(0 22px 22px rgba(52, 84, 110, .3));
`
const Slot = styled.div`position: absolute; left: 0; top: -250px; width: 560px; height: 370px; overflow: hidden;`
const slide = keyframes`from { transform: translateY(0); } to { transform: translateY(380px); }`
const Letter = styled.img`position: absolute; left: 145px; top: 14px; width: 270px; animation: ${slide} .85s cubic-bezier(.5, 0, .75, .6) both;`
const Closed = styled.div`
  position: absolute; inset: 0; opacity: ${p => (p.$on ? 1 : 0)}; transition: opacity .3s ease;
  filter: drop-shadow(0 22px 22px rgba(52, 84, 110, .3));
`
const Inside = styled.div`position: absolute; inset: 0; clip-path: ${FLAP}; background: linear-gradient(#d9d9db, #efefef);`
const Body = styled.img`position: absolute; inset: 0; width: 100%; height: 100%; clip-path: ${BODY}; user-select: none;`
const Flap = styled.div`
  position: absolute; inset: 0; z-index: 3; transform-origin: 50% 0;
  transform: rotateX(${p => (p.$closed ? 0 : 180)}deg); transition: transform .95s cubic-bezier(.45, .05, .25, 1);
  img { width: 100%; height: 100%; clip-path: ${FLAP}; display: block; user-select: none; }
`
const Wax = styled.img`
  position: absolute; left: 50%; top: 261px; width: 112px; margin: -56px 0 0 -56px; z-index: 4; user-select: none;
  opacity: ${p => (p.$on ? 1 : 0)}; transform: scale(${p => (p.$on ? 1 : 1.6)});
  transition: transform .42s cubic-bezier(.2, 1.5, .4, 1), opacity .22s ease;
  filter: drop-shadow(0 8px 6px rgba(52, 84, 110, .4));
`
const Toast = styled.p`
  position: absolute; left: 50%; bottom: 64px; margin: 0; padding: 12px 26px; transform: translateX(-50%); white-space: nowrap; z-index: 6;
  border-radius: 999px; background: rgba(245, 245, 243, .9); box-shadow: 0 0 0 1px rgba(143, 169, 186, .5);
  font-family: ${font.bookk}; font-weight: 700; font-size: 16px; color: rgba(19, 19, 19, .72);
  animation: ${keyframes`0% { opacity: 0; transform: translate(-50%, 10px); } 8%, 82% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; }`} 6s ease both;
`

export default function Reservation({ onLobby, onCollection }) {
  const root = useRef(null)
  const firstField = useRef(null)
  const [open, setOpen] = useState(null) // 고른 객실
  const [phase, setPhase] = useState('form') // form → fold → close → wax → fade
  const [booked, setBooked] = useState([])
  const [toast, setToast] = useState(null)
  const timers = useRef([])
  const [form, setForm] = useState({ name: '', inDate: today(), outDate: addDay(today(), 1), guests: 2, note: '' })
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
    setToast({ key: Date.now(), text: `${open.no}호 · ${form.inDate.slice(5).replace('-', '.')} → ${form.outDate.slice(5).replace('-', '.')} · ${form.guests}명 — 초대장이 봉인되었습니다` })
    setOpen(null); setPhase('form')
  }
  // 편지가 봉투에 들어가고 → 덮개가 닫히고 → 왁스가 찍힌 뒤 → 천천히 사라진다
  function submit(event) {
    event.preventDefault()
    if (!valid || phase !== 'form') return
    if (prefersReducedMotion()) { finish(); return }
    setPhase('fold')
    const at = [[520, 'slide'], [1450, 'close'], [2600, 'wax'], [4300, 'fade'], [5500, 'done']]
    timers.current = at.map(([ms, name]) => setTimeout(() => (name === 'done' ? finish() : setPhase(name)), ms))
  }

  return <Root ref={root} id="reservation" aria-label="예약">
    <EdgeFill src="/images/reservation-bg.webp" />
    <Stage>
      <Wall src="/images/reservation-bg.webp" alt="" draggable="false" />
      {ROOMS.map(room => <React.Fragment key={room.no}>
        <Plate style={{ left: room.px, top: room.py }}>{room.no}</Plate>
        <KeyBtn type="button" style={{ left: room.hx, top: room.hy }} $taken={open?.no === room.no || booked.includes(room.no)}
          aria-label={`${room.no}호 열쇠 — 초대장 쓰기`} onClick={() => pick(room)}>
          <Swing $d={room.delay}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.2" fill="none" stroke="#8FA9BA" strokeOpacity=".55" strokeWidth="3" />
              <circle cx="8" cy="8" r="6.2" fill="none" stroke="#F5F5F3" strokeWidth="1.6" />
            </svg>
            <img src="/images/key.webp" alt="" draggable="false" />
          </Swing>
        </KeyBtn>
      </React.Fragment>)}
    </Stage>
    {open && <Veil onClick={phase === 'form' ? close : undefined} />}
    <Overlay>
      {open && phase !== 'fade' && <Invite $leaving={phase !== 'form'} $hidden={phase === 'slide' || phase === 'close' || phase === 'wax'} onSubmit={submit} onClick={event => event.stopPropagation()} style={{ zIndex: 11 }} aria-label={`${open.no}호 초대장`}>
        <KeyOnPaper src="/images/key.webp" alt="" />
        <Tint $leaving={phase !== 'form'} />
        <Close type="button" onClick={close} aria-label="닫기">×</Close>
        <Paper $leaving={phase !== 'form'}>
          <>
            <Room>{open.no}호 · 귀하를 초대합니다</Room>
            <Field>성함<input ref={firstField} value={form.name} onChange={set('name')} placeholder="이름을 적어주세요" autoComplete="name" /></Field>
            <Row>
              <Field>체크인<input type="date" min={today()} value={form.inDate} onChange={event => {
                const inDate = event.target.value
                setForm(value => ({ ...value, inDate, outDate: value.outDate > inDate ? value.outDate : addDay(inDate, 1) }))
              }} /></Field>
              <Field>체크아웃<input type="date" min={addDay(form.inDate, 1)} value={form.outDate} onChange={set('outDate')} /></Field>
            </Row>
            <Field as="div">인원
              <Stepper>
                <button type="button" aria-label="인원 줄이기" onClick={() => setForm(v => ({ ...v, guests: Math.max(1, v.guests - 1) }))}>−</button>
                <span aria-live="polite">{form.guests}명</span>
                <button type="button" aria-label="인원 늘리기" onClick={() => setForm(v => ({ ...v, guests: Math.min(4, v.guests + 1) }))}>+</button>
              </Stepper>
            </Field>
            <Field>요청사항<textarea value={form.note} onChange={set('note')} placeholder="전하고 싶은 말이 있다면" /></Field>
            <Submit type="submit" disabled={!valid}>초대장 봉인하기</Submit>
          </>
        </Paper>
      </Invite>}
      {open && phase !== 'form' && <Env $phase={phase} aria-hidden="true">
        <OpenImg src="/images/envelope-open.webp" alt="" $on={phase === 'fold' || phase === 'slide'} />
        {(phase === 'slide') && <Slot><Letter src="/images/invitation-lace.webp" alt="" /></Slot>}
        <Closed $on={phase === 'close' || phase === 'wax' || phase === 'fade'}>
          <Inside />
          <Body src="/images/envelope-closed.webp" alt="" />
          <Flap $closed={phase === 'close' || phase === 'wax' || phase === 'fade'}><img src="/images/envelope-closed.webp" alt="" /></Flap>
          <Wax src="/images/wax-seal.webp" alt="" $on={phase === 'wax' || phase === 'fade'} />
        </Closed>
      </Env>}
      {toast && <Toast key={toast.key} role="status">{toast.text}</Toast>}
    </Overlay>
    <MenuBar tone="dark" current="reservation" onLobby={onLobby} onCollection={onCollection} />
  </Root>
}
