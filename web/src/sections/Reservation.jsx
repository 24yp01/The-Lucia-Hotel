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
  position: absolute; inset: 0; z-index: 6; background: rgba(228, 237, 244, .5); backdrop-filter: blur(4px);
  animation: ${keyframes`from { opacity: 0; } to { opacity: 1; }`} .4s ease both;
`
/* 초대장: 레이스 느낌의 구멍 테두리 위에 종이를 얹는다 */
const leave = keyframes`to { opacity: 0; transform: translate(-50%, -42%) scale(.6); }`
const fade = keyframes`to { opacity: 0; }`
const Invite = styled.form`
  position: absolute; left: 50%; top: 50%; width: 560px; padding: 22px; box-sizing: border-box;
  transform: translate(-50%, -50%); animation: ${p => (p.$leaving ? leave : rise)} ${p => (p.$leaving ? '.6s' : '.55s')} cubic-bezier(.2, .8, .2, 1) both;
  pointer-events: ${p => (p.$leaving ? 'none' : 'auto')};
  background: ${color.white}; border-radius: 14px;
  background-image: radial-gradient(circle, transparent 0 2.6px, ${color.mist} 3px);
  background-size: 11px 11px;
  box-shadow: 0 30px 60px rgba(19, 19, 19, .16), 0 0 0 1px rgba(143, 169, 186, .5);
  font-family: ${font.bookk}; font-weight: 700; color: rgba(19, 19, 19, .78);
`
const Paper = styled.div`
  position: relative; padding: 38px 44px 34px; background: ${color.white}; border-radius: 6px;
  box-shadow: inset 0 0 0 1px rgba(143, 169, 186, .6), inset 0 0 0 6px ${color.white}, inset 0 0 0 7px rgba(143, 169, 186, .35);
`
const Brand = styled.p`margin: 0; text-align: center; font-size: 12px; letter-spacing: 5px; color: ${color.brand};`
const Title = styled.h2`margin: 10px 0 0; text-align: center; font-size: 34px; letter-spacing: -1px; font-weight: 700; color: ${color.brand};`
const Room = styled.p`margin: 6px 0 22px; text-align: center; font-size: 15px; letter-spacing: 2px; color: rgba(19, 19, 19, .6);`
const Row = styled.div`display: grid; grid-template-columns: 1fr 1fr; gap: 16px;`
const Field = styled.label`
  display: block; margin-bottom: 16px; font-size: 13px; letter-spacing: .5px; color: ${color.brand};
  input, textarea {
    display: block; width: 100%; box-sizing: border-box; margin-top: 6px; padding: 8px 2px; border: 0; border-bottom: 1px solid ${color.brand};
    background: transparent; font: inherit; font-size: 16px; color: rgba(19, 19, 19, .78); outline: none; border-radius: 0; cursor: text;
  }
  textarea { resize: none; height: 60px; }
  input:focus, textarea:focus { border-bottom-color: ${color.black}; }
`
const Stepper = styled.div`
  display: flex; align-items: center; gap: 18px; margin-top: 6px; padding: 2px 0; font-size: 16px;
  button { width: 30px; height: 30px; border: 1px solid ${color.brand}; border-radius: 50%; background: transparent; color: ${color.brand}; font: inherit; font-size: 16px; cursor: pointer; }
  button:hover { background: ${color.mist}; }
`
const Submit = styled.button`
  display: block; width: 100%; margin-top: 8px; padding: 13px 0; border: 0; border-radius: 999px; cursor: pointer;
  background: ${color.brand}; color: ${color.white}; font-family: ${font.bookk}; font-weight: 700; font-size: 16px; letter-spacing: 2px;
  transition: opacity .2s, background .2s;
  &:disabled { opacity: .45; cursor: default; }
  &:not(:disabled):hover { background: #7e9bad; }
`
const Close = styled.button`
  position: absolute; right: 14px; top: 10px; width: 32px; height: 32px; border: 0; background: none; cursor: pointer; color: ${color.brand}; font-size: 22px; line-height: 1;
`
const KeyOnPaper = styled.img`
  position: absolute; right: -34px; top: -46px; height: 120px; transform: rotate(18deg); pointer-events: none; filter: drop-shadow(0 6px 8px rgba(143, 169, 186, .5));
`
/* 봉투: 편지가 들어가고 덮개가 닫히면 왁스가 찍힌다 */
const Env = styled.div`
  position: absolute; left: 50%; top: 50%; width: 560px; height: 360px; margin: -150px 0 0 -280px; z-index: 12; perspective: 1400px; pointer-events: none;
  opacity: ${p => (p.$phase === 'fade' ? 0 : 1)}; transition: opacity 1.1s ease;
  animation: ${keyframes`from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; }`} .6s ease backwards;
`
const EnvBody = styled.div`
  position: absolute; inset: 0; border-radius: 8px;
  background: linear-gradient(160deg, ${color.white}, #ecebe6);
  box-shadow: 0 26px 50px rgba(19, 19, 19, .16), inset 0 0 0 1px rgba(143, 169, 186, .55);
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
`
const Flap = styled.div`
  position: absolute; left: 0; top: 0; width: 100%; height: 200px; z-index: 3; transform-origin: 50% 0;
  transform: rotateX(${p => (p.$closed ? 0 : 180)}deg); transition: transform .95s cubic-bezier(.45, .05, .25, 1);
  filter: drop-shadow(0 6px 5px rgba(52, 84, 110, .22));
  &::before { content: ''; position: absolute; inset: 0; clip-path: polygon(0 0, 100% 0, 50% 100%); background: linear-gradient(#f8f7f3, #e9e8e2); }
`
const Wax = styled.div`
  position: absolute; left: 50%; top: 198px; width: 96px; height: 96px; margin: -48px 0 0 -48px; z-index: 4;
  opacity: ${p => (p.$on ? 1 : 0)}; transform: scale(${p => (p.$on ? 1 : 1.6)});
  transition: transform .42s cubic-bezier(.2, 1.5, .4, 1), opacity .22s ease;
  filter: drop-shadow(0 7px 6px rgba(52, 84, 110, .38));
  .blob {
    position: absolute; inset: 0; border-radius: 47% 53% 51% 49% / 52% 46% 54% 48%;
    background: radial-gradient(circle at 36% 30%, #b9ccd8 0, ${color.brand} 44%, #7692a5 100%);
    box-shadow: inset 0 2px 5px rgba(255, 255, 255, .5), inset 0 -4px 7px rgba(52, 84, 110, .42);
  }
  .rim { position: absolute; inset: 10px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgba(52, 84, 110, .3), 0 0 0 1px rgba(255, 255, 255, .22); }
  .mark {
    position: absolute; left: 50%; top: 50%; width: 18px; height: 66px; margin: -33px 0 0 -9px; background: #6a889c;
    -webkit-mask: url(/images/logo-mark.png) center / contain no-repeat; mask: url(/images/logo-mark.png) center / contain no-repeat;
    filter: drop-shadow(0 1px 0 rgba(255, 255, 255, .45));
  }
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
    const at = [[650, 'close'], [1750, 'wax'], [3500, 'fade'], [4700, 'done']]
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
      {open && phase !== 'fade' && <Invite $leaving={phase !== 'form'} onSubmit={submit} onClick={event => event.stopPropagation()} style={{ zIndex: 11 }} aria-label={`${open.no}호 초대장`}>
        <KeyOnPaper src="/images/key.webp" alt="" />
        <Paper>
          <Close type="button" onClick={close} aria-label="닫기">×</Close>
          <Brand>THE LUCIA HOTEL</Brand>
          <>
            <Title>초대장</Title>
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
        <EnvBody>
          <svg viewBox="0 0 560 360" preserveAspectRatio="none">
            <path d="M0 360 L280 205 L560 360" fill="none" stroke="#8FA9BA" strokeOpacity=".45" strokeWidth="1" />
            <path d="M0 0 L215 205 M560 0 L345 205" fill="none" stroke="#8FA9BA" strokeOpacity=".3" strokeWidth="1" />
          </svg>
        </EnvBody>
        <Flap $closed={phase !== 'fold'} />
        <Wax $on={phase === 'wax' || phase === 'fade'}><span className="blob" /><span className="rim" /><span className="mark" /></Wax>
      </Env>}
      {toast && <Toast key={toast.key} role="status">{toast.text}</Toast>}
    </Overlay>
    <MenuBar tone="dark" current="reservation" onLobby={onLobby} onCollection={onCollection} />
  </Root>
}
