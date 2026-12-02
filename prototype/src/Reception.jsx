import React, { useEffect, useRef } from 'react'
import styled, { keyframes } from 'styled-components'
import { clamp, mix, easeIn, easeOut, easeInOut, reducedMotion, ringBell } from './ui.jsx'

// bell-desk.webp(1919×1080) 안에서 벨의 위치
const IMG = { w: 1919, h: 1080 }
const BELL = { x: 960, y: 560, r: 250 }
const PRESS = { x: 946, y: 330 } // 벨 꼭지(십자가) 위, 손끝이 닿는 지점
// arm.webp(793×1800) 안에서 검지 끝 = 커서의 클릭 지점
const ARM = { w: 793, h: 1800, tipX: 610, tipY: 2 }
ARM.lean = Math.atan2(ARM.tipX - 222, ARM.h) // 이미지 속 팔이 기울어진 각도

const breathe = keyframes`50% { opacity: .55; }`

const Stage = styled.section`
  position: relative; height: 100svh; min-height: 520px; overflow: hidden; isolation: isolate;
  background: #7f9bb0; color: var(--white);
  @media (hover: hover) and (pointer: fine) { &[data-arm='true'] { cursor: none; } }
`
const Desk = styled.div`
  position: absolute; inset: 0; z-index: -1;
  background: url('/bell-desk.webp') center / cover no-repeat;
  will-change: transform;
`
const Shine = styled.div`
  position: absolute; z-index: 0; pointer-events: none; border-radius: 50%;
  background: radial-gradient(circle, #ffffff 0, #ffffffaa 18%, #e9f3ff33 42%, transparent 70%);
  opacity: 0; mix-blend-mode: screen; translate: -50% -50%;
`
const Ring = styled.div`
  position: absolute; z-index: 0; pointer-events: none; border-radius: 50%; translate: -50% -50%;
  border: 1.5px solid #f5f5f3cc; opacity: 0;
`
const BellButton = styled.button`
  position: absolute; z-index: 1; translate: -50% -50%; border-radius: 50%;
  background: transparent; border: 0; padding: 0; touch-action: manipulation;
  &::after {
    content: ''; position: absolute; inset: -6%; border-radius: 50%; opacity: 0;
    box-shadow: 0 0 0 1px #f5f5f355, 0 0 60px 6px #e8f1f855; transition: opacity .4s;
  }
  &:hover::after, &:focus-visible::after { opacity: 1; }
  @media (hover: hover) and (pointer: fine) { [data-arm='true'] & { cursor: none; } }
`
const Copy = styled.div`
  position: absolute; z-index: 1; inset: 0; pointer-events: none;
  display: flex; flex-direction: column; justify-content: space-between; align-items: center;
  padding: clamp(28px, 6vh, 64px) 16px clamp(28px, 6vh, 56px); text-align: center;
  text-shadow: 0 1px 18px #2a3f5566;
  header { display: grid; justify-items: center; gap: 4px; }
  h1 { margin: 0; font: 600 clamp(34px, 5.4vw, 64px)/1 var(--kr); letter-spacing: .14em; padding-left: .14em; }
  p { margin: 0; font: italic 400 clamp(16px, 1.8vw, 21px)/1.4 var(--serif); letter-spacing: .06em; }
  small { font: 500 10px/1.4 var(--serif); letter-spacing: .4em; text-transform: uppercase; opacity: .9; }
  footer { display: grid; gap: 6px; animation: ${breathe} 3.2s ease-in-out infinite; }
  footer span { font: 400 15px/1.4 var(--kr); letter-spacing: .12em; }
  @media (max-width: 700px) { footer { align-self: flex-end; text-align: right; } }
`
const Cross = styled.span`
  display: block; width: 1px; height: 34px; margin-bottom: 10px; background: currentColor; position: relative;
  &::after { content: ''; position: absolute; left: -6px; top: 9px; width: 13px; height: 1px; background: currentColor; }
`
const Arm = styled.div`
  position: absolute; z-index: 2; left: 0; top: 0; pointer-events: none;
  background: url('/arm.webp') center / 100% 100% no-repeat;
  transform-origin: ${ARM.tipX / ARM.w * 100}% ${ARM.tipY / ARM.h * 100}%;
  filter: drop-shadow(-18px 30px 26px #1b2b3d59);
  will-change: transform;
`

function measure(stage) {
  const vw = stage.clientWidth
  const vh = stage.clientHeight
  const s = Math.max(vw / IMG.w, vh / IMG.h)
  const ox = (vw - IMG.w * s) / 2
  const oy = (vh - IMG.h * s) / 2
  const bell = { x: ox + BELL.x * s, y: oy + BELL.y * s, r: BELL.r * s }
  const press = { x: ox + PRESS.x * s, y: oy + PRESS.y * s }
  // 손 크기는 벨 지름의 절반 정도. 팔은 어디서든 화면 아래 밖까지 이어지도록 충분히 깁니다.
  const armH = Math.max(1930 * s, vh * 1.5)
  const narrow = vw < 700
  const rest = narrow
    ? { x: Math.max(vw * .16, bell.x - bell.r * .95), y: bell.y + bell.r * .7 }
    : { x: Math.max(vw * .14, bell.x - bell.r * 1.6), y: press.y + bell.r * .25 }
  return { vw, vh, s, bell, press, rest, armH, armW: armH * ARM.w / ARM.h }
}

export default function Reception({ onWhiteout, onEnter, sectionRef }) {
  const stage = useRef(null)
  const desk = useRef(null)
  const arm = useRef(null)
  const button = useRef(null)
  const shine = useRef(null)
  const ring = useRef(null)
  const copy = useRef(null)
  const state = useRef({ busy: false })

  useEffect(() => {
    const root = stage.current
    const st = state.current
    const reduced = reducedMotion()
    root.dataset.arm = String(!reduced)
    arm.current.style.display = reduced ? 'none' : 'block'

    let geo = measure(root)
    const cur = { x: geo.rest.x, y: geo.rest.y + geo.vh * .5, rot: 0, scale: 1 }
    let pointer = null
    let frame = 0
    let last = performance.now()
    let visible = true

    function place() {
      geo = measure(root)
      const b = button.current.style
      b.left = geo.bell.x + 'px'; b.top = geo.bell.y + 'px'
      b.width = b.height = geo.bell.r * 2 + 'px'
      for (const node of [shine.current, ring.current]) {
        node.style.left = (node === shine.current ? geo.press.x : geo.bell.x) + 'px'
        node.style.top = (node === shine.current ? geo.press.y : geo.bell.y) + 'px'
        node.style.width = node.style.height = geo.bell.r * (node === shine.current ? 1.2 : 2.1) + 'px'
      }
      arm.current.style.width = geo.armW + 'px'
      arm.current.style.height = geo.armH + 'px'
      desk.current.style.transformOrigin = geo.press.x + 'px ' + geo.bell.y + 'px'
    }

    function contact() {
      try { ringBell() } catch { /* 소리 없이도 진행됩니다 */ }
      shine.current.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.4 }], { duration: 900, easing: 'ease-out' })
      ring.current.animate([{ opacity: .9, scale: .55 }, { opacity: 0, scale: 1.5 }], { duration: 1300, easing: 'cubic-bezier(.2,.6,.3,1)' })
      desk.current.animate([{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 -1px' }, { translate: '0 0' }], { duration: 260 })
    }

    function exit() {
      copy.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' })
      desk.current.animate(
        [{ transform: 'scale(1)', filter: 'blur(0px) brightness(1)' }, { transform: 'scale(3.6)', filter: 'blur(10px) brightness(1.5)' }],
        { duration: 1400, easing: 'cubic-bezier(.55,0,.85,.35)', fill: 'forwards' })
      setTimeout(async () => {
        await onWhiteout(650)
        onEnter()
        // 다시 위로 올라왔을 때를 위해 원래 상태로 되돌립니다.
        setTimeout(() => {
          desk.current.getAnimations().forEach(a => a.cancel())
          copy.current.getAnimations().forEach(a => a.cancel())
          st.press = null
          st.busy = false
          cur.x = geo.rest.x; cur.y = geo.vh + 40
        }, 200)
      }, 750)
    }

    // 클릭(또는 키보드/터치)으로 벨을 누르는 연출의 타임라인
    st.start = () => {
      if (st.busy) return
      st.busy = true
      if (reduced) { contact(); onEnter(); setTimeout(() => { st.busy = false }, 400); return }
      const far = Math.hypot(cur.x - geo.press.x, cur.y - geo.press.y) > geo.bell.r * .5
      st.press = { t0: performance.now(), from: { x: cur.x, y: cur.y }, approach: far ? 460 : 150, touched: false, left: false }
    }

    function tick(now) {
      frame = 0
      const dt = Math.min(50, now - last)
      last = now
      let tx, ty, scale = 1
      const p = st.press

      if (p) {
        const t = now - p.t0
        const A = p.approach, D = 120, H = 70, U = 260
        if (t < A) {
          const k = easeInOut(t / A)
          tx = mix(p.from.x, geo.press.x, k); ty = mix(p.from.y, geo.press.y, k)
        } else {
          let q = 0
          if (t < A + D) q = easeIn((t - A) / D)
          else if (t < A + D + H) q = 1
          else if (t < A + D + H + U) q = 1 - easeOut((t - A - D - H) / U)
          if (!p.touched && t >= A + D) { p.touched = true; contact() }
          // 탑뷰에서 누르는 동작: 손이 화면 안쪽(아래)으로 들어가며 살짝 작아집니다.
          scale = 1 - .1 * q
          tx = geo.press.x; ty = geo.press.y + q * geo.armH * .006
          const out = t - (A + D + H + U + 160)
          if (out > 0) {
            if (!p.left) { p.left = true; exit() }
            const k = easeIn(clamp(out / 800))
            tx = mix(geo.press.x, geo.press.x - geo.vw * .35, k)
            ty = mix(geo.press.y, geo.vh * 1.15, k)
          }
        }
        cur.x = tx; cur.y = ty
      } else {
        if (pointer) {
          tx = pointer.x; ty = pointer.y
          // 벨 꼭지 근처에서는 손끝이 꼭지 쪽으로 살짝 끌려갑니다.
          const d = Math.hypot(tx - geo.press.x, ty - geo.press.y)
          const zone = geo.bell.r * 1.15
          if (d < zone) {
            const pull = (1 - d / zone) * .3
            tx += (geo.press.x - tx) * pull; ty += (geo.press.y - ty) * pull
            scale = 1 - (1 - d / zone) * .03
          }
        } else {
          const time = now / 1000
          tx = geo.rest.x + Math.sin(time * .8) * 6
          ty = geo.rest.y + Math.sin(time * 1.1) * 8
        }
        const k = 1 - Math.pow(1 - (pointer ? .3 : .06), dt / 16.7)
        cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k
      }

      // 화면 밖 왼쪽 아래의 "어깨"에서 손끝을 향해 팔이 뻗도록 회전합니다.
      const shoulder = { x: geo.vw * .04, y: geo.vh * 2.2 }
      const theta = Math.atan2(cur.x - shoulder.x, shoulder.y - cur.y)
      const rot = clamp(theta, -.12, .62) - ARM.lean
      cur.rot += (rot - cur.rot) * (p ? .25 : .18)
      cur.scale += (scale - cur.scale) * .35

      const ox = geo.armW * ARM.tipX / ARM.w
      const oy = geo.armH * ARM.tipY / ARM.h
      arm.current.style.transform =
        `translate3d(${cur.x - ox}px, ${cur.y - oy}px, 0) rotate(${cur.rot}rad) scale(${cur.scale})`
      if (visible) frame = requestAnimationFrame(tick)
    }

    function move(event) {
      if (event.pointerType !== 'mouse' || st.press) return
      const rect = root.getBoundingClientRect()
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    function leave() { pointer = null }

    place()
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame && !reduced) { last = performance.now(); frame = requestAnimationFrame(tick) }
    })
    observer.observe(root)
    const resize = new ResizeObserver(place)
    resize.observe(root)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      resize.disconnect()
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
    }
  }, [onWhiteout, onEnter])

  return <Stage ref={node => { stage.current = node; if (sectionRef) sectionRef.current = node }} id="reception" aria-label="Reception">
    <Desk ref={desk} />
    <Shine ref={shine} />
    <Ring ref={ring} />
    <Copy ref={copy}>
      <header>
        <Cross aria-hidden="true" />
        <small>The Lucia Hotel</small>
        <h1>루시아 호텔</h1>
        <p>In the name of what was, what is, and what shall be.</p>
      </header>
      <footer>
        <span>벨을 눌러 입장하세요</span>
        <small>Ring the bell to enter</small>
      </footer>
    </Copy>
    <BellButton ref={button} type="button" aria-label="벨을 눌러 입장" onClick={() => state.current.start?.()} />
    <Arm ref={arm} aria-hidden="true" />
  </Stage>
}
