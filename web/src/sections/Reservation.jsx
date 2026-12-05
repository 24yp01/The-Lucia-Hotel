import React, { useEffect, useMemo, useRef, useState } from 'react'
import styled, { keyframes } from 'styled-components'
import useFitScale from '../hooks/useFitScale.js'
import MenuBar from '../components/MenuBar.jsx'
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
const Fill = styled.img`position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; filter: blur(18px); user-select: none;`
const Stage = styled.div`
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px;
  transform: translate(-50%, -50%) scale(var(--f, 1)); transform-origin: 50% 50%;
`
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
  position: absolute; inset: -1200px; z-index: 10; background: rgba(228, 237, 244, .5); backdrop-filter: blur(4px);
  animation: ${keyframes`from { opacity: 0; } to { opacity: 1; }`} .4s ease both;
`
/* 초대장: 레이스 느낌의 구멍 테두리 위에 종이를 얹는다 */
const Invite = styled.form`
  position: absolute; left: 50%; top: 50%; width: 560px; padding: 22px; box-sizing: border-box;
  transform: translate(-50%, -50%); animation: ${rise} .55s cubic-bezier(.2, .8, .2, 1) both;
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
const Seal = styled.div`
  position: relative; width: 72px; height: 72px; margin: 6px auto 18px; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #a9bfcc, ${color.brand} 70%);
  box-shadow: 0 6px 14px rgba(143, 169, 186, .6), inset 0 0 0 4px rgba(245, 245, 243, .35);
  animation: ${keyframes`from { transform: scale(1.6); opacity: 0; } to { transform: scale(1); opacity: 1; }`} .5s cubic-bezier(.2, .9, .3, 1) both;
  &::before, &::after { content: ''; position: absolute; background: ${color.white}; border-radius: 1px; }
  &::before { left: 34px; top: 18px; width: 4px; height: 38px; }
  &::after { left: 24px; top: 28px; width: 24px; height: 4px; }
`
const Sum = styled.dl`
  margin: 0 0 20px; display: grid; grid-template-columns: 76px 1fr; row-gap: 10px; font-size: 15px;
  dt { color: ${color.brand}; } dd { margin: 0; }
`

export default function Reservation({ onLobby, onCollection }) {
  const root = useRef(null)
  const firstField = useRef(null)
  const [open, setOpen] = useState(null) // 고른 객실
  const [sealed, setSealed] = useState(false)
  const [form, setForm] = useState({ name: '', inDate: today(), outDate: addDay(today(), 1), guests: 2, note: '' })
  useFitScale(root)

  useEffect(() => {
    const html = document.documentElement
    html.style.setProperty('--wm', '0')
    html.dataset.locked = 'true'
    scrollTo(0, 0)
    return () => html.style.removeProperty('--wm')
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = event => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    firstField.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const valid = useMemo(() => form.name.trim() && form.inDate && form.outDate > form.inDate, [form])
  const set = key => event => setForm(value => ({ ...value, [key]: event.target.value }))
  const nights = Math.max(1, Math.round((new Date(form.outDate) - new Date(form.inDate)) / 86400000))

  function pick(room) { setSealed(false); setOpen(room) }
  function close() { setOpen(null); setSealed(false) }
  function submit(event) { event.preventDefault(); if (valid) setSealed(true) }

  return <Root ref={root} id="reservation" aria-label="예약">
    <Fill src="/images/reservation-bg.webp" alt="" draggable="false" />
    <Stage>
      <Wall src="/images/reservation-bg.webp" alt="" draggable="false" />
      {ROOMS.map(room => <React.Fragment key={room.no}>
        <Plate style={{ left: room.px, top: room.py }}>{room.no}</Plate>
        <KeyBtn type="button" style={{ left: room.hx, top: room.hy }} $taken={open?.no === room.no}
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
      {open && <Veil onClick={close} />}
      {open && <Invite onSubmit={submit} onClick={event => event.stopPropagation()} style={{ zIndex: 11 }} aria-label={`${open.no}호 초대장`}>
        <KeyOnPaper src="/images/key.webp" alt="" />
        <Paper>
          <Close type="button" onClick={close} aria-label="닫기">×</Close>
          <Brand>THE LUCIA HOTEL</Brand>
          {!sealed ? <>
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
          </> : <>
            <Seal aria-hidden="true" />
            <Title>초대장이 봉인되었습니다</Title>
            <Room>{form.name}님, 루시아에서 기다리겠습니다</Room>
            <Sum>
              <dt>객실</dt><dd>{open.no}호</dd>
              <dt>일정</dt><dd>{form.inDate} → {form.outDate} ({nights}박)</dd>
              <dt>인원</dt><dd>{form.guests}명</dd>
              {form.note.trim() && <><dt>요청</dt><dd>{form.note}</dd></>}
            </Sum>
            <Submit type="button" onClick={close}>열쇠판으로 돌아가기</Submit>
          </>}
        </Paper>
      </Invite>}
    </Stage>
    <MenuBar tone="dark" current="reservation" onLobby={onLobby} onCollection={onCollection} />
  </Root>
}
