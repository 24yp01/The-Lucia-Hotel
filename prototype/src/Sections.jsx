import React, { useEffect, useRef } from 'react'
import styled, { keyframes } from 'styled-components'
import { assets } from './assets.js'
import { clamp, Label, Section, Heading, Slot } from './ui.jsx'

/* ───────── Concept ───────── */
const Pillars = styled.ol`
  list-style: none; margin: 56px 0 0; padding: 0; display: grid; gap: 1px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  background: var(--line); border: 1px solid var(--line);
  li { background: var(--paper); padding: 28px 24px 34px; transition: background .8s; }
  b { display: block; font: 400 34px/1 var(--serif); margin: 10px 0 12px; }
  p { margin: 0; color: var(--soft); font-size: 15px; }
`
const Lead = styled.p`
  margin: 0; max-width: 40ch; font: 400 clamp(19px, 2.2vw, 26px)/1.7 var(--kr);
  em { font-style: normal; color: var(--accent); }
`
export function Concept() {
  return <Section id="concept">
    <Label>Concept</Label>
    <Heading>Sanctuary</Heading>
    <Lead>루시아 호텔은 일상과 외부 세계로부터 잠시 분리되는 <em>성역</em>입니다. 들어오는 순간부터 나가는 순간까지, 당신은 하나의 보호받는 영역 안에 머뭅니다.</Lead>
    <Pillars>
      <li><Label as="span">01</Label><b>Veil</b><p>성스러운 영역과 세속적인 영역 사이의 경계</p></li>
      <li><Label as="span">02</Label><b>Lace</b><p>그 경계를 눈에 보이게 만드는 물질</p></li>
      <li><Label as="span">03</Label><b>Cathedral</b><p>보호받는 영역을 공간으로 구현한 곳</p></li>
    </Pillars>
  </Section>
}

/* ───────── Walk: 스크롤에 맞춰 재생되는 영상 (영상이 오면 assets.walk에 연결) ───────── */
const WalkTrack = styled.section`height: ${p => p.$filled ? 320 : 200}svh; position: relative; border-top: 1px solid var(--line);`
const WalkStage = styled.div`
  position: sticky; top: 0; height: 100svh; overflow: hidden; display: grid; place-items: center;
  video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  > figure { width: min(1100px, calc(100% - 32px)); }
`
const WalkCopy = styled.div`
  position: absolute; left: clamp(16px, 6vw, 96px); bottom: clamp(28px, 8vh, 80px); z-index: 1; max-width: 480px;
  h2 { font: 400 clamp(36px, 5vw, 68px)/1 var(--serif); margin: 10px 0 0; }
`
const WalkBar = styled.div`
  position: absolute; right: clamp(16px, 6vw, 96px); bottom: clamp(28px, 8vh, 80px); width: 2px; height: 120px; background: var(--line);
  &::after { content: ''; position: absolute; inset: 0; transform-origin: top; transform: scaleY(var(--progress, 0)); background: var(--accent); }
`
export function Walk() {
  const track = useRef(null)
  const stage = useRef(null)
  const video = useRef(null)
  useEffect(() => {
    let frame = 0
    function update() {
      frame = 0
      const box = track.current.getBoundingClientRect()
      const progress = clamp(-box.top / Math.max(1, box.height - innerHeight))
      stage.current.style.setProperty('--progress', progress.toFixed(4))
      const v = video.current
      if (v && v.duration) v.currentTime = progress * (v.duration - .05)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    schedule()
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', schedule); removeEventListener('resize', schedule) }
  }, [])
  return <WalkTrack ref={track} id="walk" $filled={Boolean(assets.walk)}>
    <WalkStage ref={stage}>
      {assets.walk
        ? <video ref={video} src={assets.walk} muted playsInline preload="auto" />
        : <Slot ratio="16 / 9" label="성당을 걷는 스크롤 영상" hint="Walk · 빈칸" />}
      <WalkCopy><Label>The Nave</Label><h2>성당의 길을 따라</h2></WalkCopy>
      <WalkBar aria-hidden="true" />
    </WalkStage>
  </WalkTrack>
}

/* ───────── The Blessed Lucia ───────── */
const Story = styled(Section)`
  display: grid; gap: clamp(32px, 6vw, 96px); grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  > div > p { color: var(--soft); max-width: 46ch; }
`
const Lineage = styled.ol`
  list-style: none; margin: 0; padding: 0; align-self: center; border-left: 1px solid var(--line);
  li { position: relative; padding: 0 0 26px 28px; }
  li::before { content: ''; position: absolute; left: -4px; top: 11px; width: 7px; height: 7px; rotate: 45deg; background: var(--accent); }
  b { display: block; font: 400 28px/1.2 var(--serif); }
  span { color: var(--soft); font-size: 15px; }
`
export function Lucia() {
  return <Story id="lucia">
    <div>
      <Label>The Blessed Lucia</Label>
      <Heading>보호의 서사<span>Lucy of Amelia · 축일 7월 27일</span></Heading>
      <p>아멜리아의 루치아는 14세기 이탈리아 아멜리아의 아우구스티노회 공동체에서 살았고, 이후 원장이 되었다고 전해집니다.</p>
      <p>후대 전승에서 그녀는 악령에 시달리는 사람들을 돕는 이, 나아가 악령 들림에 맞서는 전구자로 기억됩니다. 루시아 호텔은 그 보호의 이야기에서 시작되었습니다.</p>
    </div>
    <Lineage>
      <li><b>Lucia</b><span>악령 들림에 대항하여 전구를 청해 온 복녀</span></li>
      <li><b>Veil</b><span>성스러운 영역과 세속적인 영역을 구분하는 경계</span></li>
      <li><b>Lace</b><span>그 베일을 물질적으로 표현한 브랜드 소재</span></li>
      <li><b>Cathedral</b><span>그 보호 영역을 공간으로 구현</span></li>
      <li><b>Hotel Lucia</b><span>그 경계를 넘어 들어온 사람이 보호받으며 쉬는 장소</span></li>
    </Lineage>
  </Story>
}

/* ───────── Objects: Veiled Key · Amenities · Icons ───────── */
const Objects = styled(Section)`
  display: grid; gap: clamp(56px, 9vw, 120px);
`
const KeyRow = styled.div`
  display: grid; gap: clamp(24px, 5vw, 72px); align-items: center;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  p { color: var(--soft); max-width: 38ch; }
`
const Grid = styled.div`
  display: grid; gap: 12px; margin-top: 24px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, ${p => p.$min}px), 1fr));
  figure + span, div > span { display: block; margin-top: 8px; font-size: 14px; color: var(--soft); }
`
const Sub = styled.h3`font: 400 clamp(30px, 4vw, 48px)/1 var(--serif); margin: 10px 0 0;`
export function ObjectsSection() {
  return <Objects id="objects">
    <KeyRow>
      <Slot src={assets.veiledKey} ratio="4 / 5" label="Veiled Key" hint="빈칸" />
      <div>
        <Label>Door Key</Label>
        <Heading>The Veiled Key</Heading>
        <p>객실 카드키를 미사보에서 영감을 받은 레이스 커버와 리본으로 감쌌습니다. 키를 건네받는 순간, 보호받는 공간으로 들어가는 경계를 지납니다.</p>
      </div>
    </KeyRow>
    <div>
      <Label>Amenities</Label>
      <Sub>어메니티</Sub>
      <Grid $min={220}>
        {assets.amenities.map(item => <div key={item.name}>
          <Slot src={item.src} ratio="1 / 1" label={item.name} hint="빈칸" />
        </div>)}
      </Grid>
    </div>
    <div>
      <Label>Lace Iconography</Label>
      <Sub>아이콘</Sub>
      <Grid $min={120}>
        {assets.icons.map((src, i) => <Slot key={i} src={src} ratio="1 / 1" label={'Icon ' + String(i + 1).padStart(2, '0')} hint="빈칸" />)}
      </Grid>
    </div>
  </Objects>
}

/* ───────── 세계관 영상 3편 ───────── */
const Films = styled(Section)`
  > div { display: grid; gap: 16px; margin-top: 32px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); }
  h3 { font: 400 22px/1.3 var(--serif); margin: 12px 0 0; }
`
export function FilmsSection() {
  return <Films id="films">
    <Label>Films</Label>
    <Heading>세계관 영상</Heading>
    <div>
      {assets.films.map(film => <div key={film.title}>
        <Slot src={film.src} video ratio="9 / 16" label={film.title} hint="빈칸" />
        <h3>{film.title}</h3>
      </div>)}
    </div>
  </Films>
}

/* ───────── Vigil: 다크모드 = 외부 세계. 촛불로 숨겨진 이야기를 비춥니다 ───────── */
const Vigil = styled(Section)`
  min-height: 100svh;
  > div { display: grid; gap: 16px; margin-top: 40px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); }
  > p { color: var(--soft); max-width: 44ch; }
  > button {
    margin-top: 12px; padding: 12px 26px; border-radius: 40px; background: transparent;
    border: 1px solid var(--accent); color: var(--accent); letter-spacing: .08em;
  }
`
export function VigilSection({ dark, setDark }) {
  return <Vigil id="vigil">
    <Label>Vigil · {dark ? 'Dark' : 'Light'}</Label>
    <Heading>{dark ? '밤의 기록' : 'Vigil'}<span>{dark ? '촛불을 움직여 어둠 속에 숨은 이야기를 찾아보세요.' : '불을 끄면, 바깥 세계의 이야기가 드러납니다.'}</span></Heading>
    <button type="button" onClick={() => setDark(!dark)}>{dark ? '불 켜기' : '소등하기'}</button>
    <div>
      {assets.paintings.map((src, i) => <Slot key={i} src={src} oil ratio="3 / 4"
        label={'히든 스토리 ' + String(i + 1).padStart(2, '0')} hint="유화 · 빈칸" />)}
    </div>
  </Vigil>
}

/* 촛불 커서: 다크모드에서 화면 전체를 어둡게 덮고 커서 주변만 밝힙니다. */
const flicker = keyframes`
  0%, 100% { scale: 1 1; opacity: 1; } 30% { scale: .94 1.06; opacity: .9; } 60% { scale: 1.04 .96; opacity: 1; }
`
const Dark = styled.div`
  position: fixed; inset: 0; z-index: 30; pointer-events: none;
  background: radial-gradient(circle 320px at var(--cx, 50%) var(--cy, 60%), #ffc98a24 0, #0a070510 30%, #050405b8 66%, #040304f0 100%);
`
const Flame = styled.div`
  position: fixed; z-index: 31; left: 0; top: 0; pointer-events: none; width: 14px; height: 28px; margin: -30px 0 0 -7px;
  border-radius: 50% 50% 45% 45% / 65% 65% 35% 35%;
  background: radial-gradient(ellipse at 50% 70%, #fffbe8 0, #ffe09a 35%, #ff9b3d 75%, #ff7a2000 100%);
  box-shadow: 0 0 18px 6px #ffb2588a, 0 0 70px 30px #ff8a3a2e;
  transform-origin: 50% 100%; animation: ${flicker} 1.3s ease-in-out infinite;
`
export function Candle() {
  const flame = useRef(null)
  useEffect(() => {
    const root = document.documentElement
    function move(event) {
      root.style.setProperty('--cx', event.clientX + 'px')
      root.style.setProperty('--cy', event.clientY + 'px')
      flame.current.style.translate = event.clientX + 'px ' + event.clientY + 'px'
    }
    root.style.setProperty('--cx', innerWidth / 2 + 'px')
    root.style.setProperty('--cy', innerHeight * .6 + 'px')
    flame.current.style.translate = innerWidth / 2 + 'px ' + innerHeight * .6 + 'px'
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  return <><Dark aria-hidden="true" /><Flame ref={flame} aria-hidden="true" /></>
}

const Foot = styled.footer`
  padding: 64px clamp(16px, 6vw, 96px) 48px; border-top: 1px solid var(--line);
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; color: var(--soft); font-size: 14px;
  b { font: 400 22px var(--serif); color: var(--ink); }
`
export function Footer() {
  return <Foot>
    <div><b>The Lucia Hotel</b><br />In the name of what was, what is, and what shall be.</div>
    <div>@theluciahotel</div>
  </Foot>
}
