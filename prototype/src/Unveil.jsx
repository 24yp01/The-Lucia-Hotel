import React, { useEffect, useRef } from 'react'
import styled, { keyframes } from 'styled-components'
import { clamp, mix, smooth, reducedMotion, Label } from './ui.jsx'

const DURATION = 4200
// statue-veiled.webp(1397×2000) 기준, 베일이 씌워지는 머리 위치(비율)
const HEAD = { x: .33, top: .055, hem: .235, width: .31 }

const drift = keyframes`from { rotate: -4deg; } to { rotate: 4deg; }`
const float = keyframes`0% { translate: 0 0; opacity: 0; } 15% { opacity: .9; } 100% { translate: 30px -60vh; opacity: 0; }`
const rise = keyframes`from { opacity: 0; translate: 0 18px; } to { opacity: 1; translate: 0 0; }`

const Sky = styled.section`
  position: relative; min-height: 100svh; overflow: hidden; isolation: isolate;
  display: grid; align-items: end; color: var(--black);
  background:
    radial-gradient(ellipse 60% 45% at 38% 0%, #ffffff 0, #ffffffcc 30%, transparent 70%),
    radial-gradient(ellipse 80% 60% at 70% 110%, #8fa9ba99, transparent 70%),
    linear-gradient(180deg, #e9eff3 0%, #cfdde6 45%, #a9bfcd 100%);
`
const Rays = styled.div`
  position: absolute; z-index: -2; left: 38%; top: -30%; width: 160vmax; height: 160vmax; translate: -50% 0;
  background: repeating-conic-gradient(from 170deg at 50% 0%, #ffffff00 0deg, #ffffff55 3deg, #ffffff00 7deg, #ffffff00 13deg);
  mask-image: radial-gradient(circle at 50% 0%, #000 0, #0008 30%, transparent 60%);
  -webkit-mask-image: radial-gradient(circle at 50% 0%, #000 0, #0008 30%, transparent 60%);
  transform-origin: 50% 0; animation: ${drift} 14s ease-in-out infinite alternate;
  opacity: var(--rays, .55);
`
const Dust = styled.i`
  position: absolute; z-index: -1; bottom: -10px; width: 3px; height: 3px; border-radius: 50%;
  background: #fff; box-shadow: 0 0 8px 2px #ffffffaa; opacity: 0;
  animation: ${float} linear infinite;
`
const Statue = styled.div`
  position: absolute; z-index: 0; bottom: 0; left: 57%; translate: -32% 0;
  height: min(80svh, 1000px); aspect-ratio: 1397 / 2000;
  img { position: absolute; left: 0; top: 0; height: 100%; width: auto; max-width: none; user-select: none; }
  img + img { width: 100%; }
  filter: drop-shadow(0 30px 40px #2b405233);
  @media (max-width: 700px) { bottom: auto; top: 64px; height: min(58svh, 640px); translate: -40% 0; }
`
const Veil = styled.canvas`position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; pointer-events: none;`
const Copy = styled.div`
  position: relative; z-index: 2; padding: 0 clamp(16px, 6vw, 96px) clamp(36px, 9vh, 96px); max-width: 940px; word-break: keep-all;
  opacity: 0;
  &[data-on='true'] { animation: ${rise} 1.2s ease both; }
  h2 { font: 400 clamp(34px, 4.6vw, 72px)/1 var(--serif); letter-spacing: -.03em; margin: 12px 0 20px; }
  h2 em { display: block; font-style: italic; color: var(--blue); white-space: nowrap; }
  p { margin: 0; max-width: 34ch; color: #131313a6; }
  button { margin-top: 22px; background: none; border: 0; border-bottom: 1px solid currentColor; padding: 2px 0; font: italic 400 16px var(--serif); letter-spacing: .06em; color: var(--blue); }
  @media (max-width: 700px) {
    padding-bottom: 28px;
    background: linear-gradient(0deg, #dfe8eef2 62%, #dfe8ee00);
  }
`

function veilTexture(lace) {
  // 띠를 이어 붙일 때 겹친 부분이 줄무늬로 보이지 않도록 불투명하게 그리고,
  // 투명도는 레이어를 합성할 때 한 번에 줍니다.
  const c = document.createElement('canvas')
  c.width = 512; c.height = 640
  const g = c.getContext('2d')
  const base = g.createLinearGradient(0, 0, 0, 600)
  base.addColorStop(0, '#fdfdfc')
  base.addColorStop(.7, '#f2f5f7')
  base.addColorStop(1, '#f7f9fa')
  g.fillStyle = base
  g.fillRect(0, 0, 512, 596)
  if (lace.naturalWidth) {
    const motif = document.createElement('canvas')
    motif.width = 512; motif.height = 640
    const m = motif.getContext('2d')
    m.scale(.4, .4)
    m.fillStyle = m.createPattern(lace, 'repeat')
    m.fillRect(0, 0, 512 / .4, 640 / .4)
    m.setTransform(1, 0, 0, 1, 0, 0)
    m.globalCompositeOperation = 'source-in'
    m.fillStyle = 'rgba(120,142,168,.55)'
    m.fillRect(0, 0, 512, 640)
    g.save()
    g.beginPath(); g.rect(0, 300, 512, 290); g.clip()
    g.drawImage(motif, 0, 0)
    g.restore()
  }
  // 물결 모양 밑단
  g.fillStyle = '#ffffff'
  g.fillRect(0, 588, 512, 8)
  for (let x = 0; x < 512; x += 32) { g.beginPath(); g.arc(x + 16, 596, 16, 0, Math.PI); g.fill() }
  g.fillStyle = 'rgba(120,142,168,.5)'
  g.fillRect(0, 588, 512, 1.5)
  g.globalCompositeOperation = 'destination-out'
  for (let x = 0; x < 512; x += 32) {
    g.beginPath(); g.arc(x + 16, 602, 5, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.arc(x + 6, 598, 2, 0, Math.PI * 2); g.arc(x + 26, 598, 2, 0, Math.PI * 2); g.fill()
  }
  g.globalCompositeOperation = 'source-over'
  return c
}

/** 하늘에서 레이스 베일이 내려와 조각상에 씌워지는 장면. t: 0→1 */
function drawVeil(ctx, tex, t, time, geo) {
  const N = 72
  const fall = 1 - Math.pow(1 - clamp(t / .66), 2.2)
  const settle = smooth((t - .5) / .4)
  const open = smooth(t / .8)
  const cx = mix(geo.hx - geo.w * 1.2, geo.hx, fall) + Math.sin(time * 1.4) * geo.w * .45 * (1 - fall)
  const cy = mix(-geo.len * 1.1, geo.hy, fall)
  const width = geo.w * mix(3.2, 1, open)
  const len = geo.len * mix(1.5, 1, smooth(t / .75))
  const amp = geo.len * mix(.16, .012, smooth(t / .78))
  const tilt = Math.sin(time * 1.8 + .6) * .35 * (1 - fall)
  const points = []
  for (let i = 0; i <= N; i++) {
    const c = i / N
    const u = c * 2 - 1
    // 공기를 받아 일렁이는 윗선과 밑단
    const wave = Math.sin(c * 8 + time * 5.2) * amp + Math.sin(c * 15 - time * 3.7) * amp * .35 + Math.sin(c * 3.1 + time * 2.3) * amp * .8
    // 펼쳐진 채 떨어질 때는 가장자리가 둥글게 처지고, 내려앉으면 머리의 곡선을 따라 흐릅니다.
    const dome = u * u * mix(width * .2, geo.len * .6, settle)
    const top = cy + dome + wave
    const round = mix(.5 + .5 * Math.sqrt(1 - u * u * .85), 1 + .42 * u * u, settle)
    const hem = top + len * round + Math.sin(c * 11 - time * 6.3) * amp * 1.1
    // 세로 주름: 천이 모였다 펼쳐지는 리듬
    const fold = Math.sin(c * 21 + time * 2.6) * mix(.035, .012, settle)
    points.push({ x: cx + (u + fold) * width / 2 * (1 - .1 * settle * (1 - u * u)), top, hem, fold })
  }
  ctx.save()
  ctx.translate(cx, cy); ctx.rotate(tilt); ctx.translate(-cx, -cy)
  const colW = width / N
  for (let i = 0; i < N; i++) {
    const a = points[i], b = points[i + 1]
    const w = Math.max(.6, b.x - a.x) + 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(tex, i / N * tex.width, 0, tex.width / N, tex.height, a.x, a.top, w, a.hem - a.top)
    // 주름의 명암: 기울기와 모인 정도로 빛과 그늘을 줍니다.
    const light = -(b.top - a.top) / Math.max(1, colW) * .3 + (b.fold - a.fold) * 9
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = light < 0 ? `rgba(58,82,112,${Math.min(.42, -light)})` : `rgba(255,255,255,${Math.min(.5, light)})`
    ctx.fillRect(a.x, Math.min(a.top, b.top) - 2, w, Math.max(a.hem, b.hem) - Math.min(a.top, b.top) + 30)
  }
  ctx.restore()
  ctx.globalCompositeOperation = 'source-over'
}

export default function Unveil({ controlRef, sectionRef }) {
  const section = useRef(null)
  const statue = useRef(null)
  const unveiled = useRef(null)
  const veiled = useRef(null)
  const canvas = useRef(null)
  const copy = useRef(null)

  useEffect(() => {
    const root = section.current
    const surface = canvas.current
    const ctx = surface.getContext('2d')
    const lace = new Image()
    lace.src = '/lace.png'
    let texture = null
    const layer = document.createElement('canvas')
    const lctx = layer.getContext('2d')
    let frame = 0
    let start = 0
    let played = false

    function setReveal(t) {
      // 베일 쓴 조각상이 위에서부터 드러나며 원래 조각상과 자연스럽게 겹쳐집니다.
      const r = smooth((t - .6) / .34)
      const edge = mix(-18, 100, r)
      const mask = `linear-gradient(180deg, #000 ${edge}%, transparent ${edge + 18}%)`
      veiled.current.style.maskImage = mask
      veiled.current.style.webkitMaskImage = mask
      veiled.current.style.opacity = String(Math.min(1, r * 1.6))
      unveiled.current.style.opacity = String(1 - smooth((t - .82) / .18))
      root.style.setProperty('--rays', String(.55 + .35 * Math.sin(Math.PI * clamp(t / .9))))
      copy.current.dataset.on = String(t > .78)
    }

    function geometry() {
      const box = root.getBoundingClientRect()
      const s = statue.current.getBoundingClientRect()
      const dpr = Math.min(devicePixelRatio, 2)
      const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr)
      if (surface.width !== w || surface.height !== h) { surface.width = w; surface.height = h }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return {
        hx: s.left - box.left + s.width * HEAD.x,
        hy: s.top - box.top + s.height * HEAD.top,
        w: s.width * HEAD.width,
        len: s.height * (HEAD.hem - HEAD.top),
        width: box.width, height: box.height,
      }
    }

    function tick(now) {
      const t = clamp((now - start) / DURATION)
      const geo = geometry()
      ctx.clearRect(0, 0, geo.width, geo.height)
      if (texture) {
        if (layer.width !== surface.width || layer.height !== surface.height) { layer.width = surface.width; layer.height = surface.height }
        lctx.setTransform(1, 0, 0, 1, 0, 0)
        lctx.clearRect(0, 0, layer.width, layer.height)
        lctx.setTransform(surface.width / geo.width, 0, 0, surface.height / geo.height, 0, 0)
        drawVeil(lctx, texture, t, now / 1000, geo)
        // 하늘색 배경에서도 베일이 보이도록 옅은 그림자를 한 번에 드리웁니다.
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalAlpha = .8 * (1 - smooth((t - .8) / .18))
        ctx.shadowColor = 'rgba(37,75,145,.28)'
        ctx.shadowBlur = 28 * surface.width / geo.width
        ctx.shadowOffsetY = 14 * surface.width / geo.width
        ctx.drawImage(layer, 0, 0)
        ctx.restore()
        // 베일이 내려앉는 순간의 빛
        const glow = Math.sin(Math.PI * clamp((t - .5) / .4))
        if (glow > 0) {
          const g = ctx.createRadialGradient(geo.hx, geo.hy, 0, geo.hx, geo.hy, geo.w * 1.6)
          g.addColorStop(0, `rgba(255,255,255,${.55 * glow})`)
          g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.globalAlpha = 1
          ctx.fillStyle = g
          ctx.fillRect(geo.hx - geo.w * 2, geo.hy - geo.w * 2, geo.w * 4, geo.w * 4)
        }
        ctx.globalAlpha = 1
      }
      setReveal(t)
      frame = t < 1 ? requestAnimationFrame(tick) : 0
      if (!frame) ctx.clearRect(0, 0, geo.width, geo.height)
    }

    function play() {
      played = true
      cancelAnimationFrame(frame)
      if (reducedMotion()) { setReveal(1); return }
      setReveal(0)
      start = performance.now()
      frame = requestAnimationFrame(tick)
    }

    lace.onload = () => { texture = veilTexture(lace) }
    lace.onerror = () => { texture = veilTexture(lace) }
    if (controlRef) controlRef.current = { play }
    setReveal(0)

    // 벨을 누르지 않고 스크롤로 내려와도 연출이 재생됩니다.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !played) play()
    }, { threshold: .55 })
    observer.observe(root)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); lace.onload = lace.onerror = null }
  }, [controlRef])

  const dust = Array.from({ length: 16 }, (_, i) => ({
    left: (i * 37 % 100) + '%',
    animationDuration: 9 + (i * 7 % 9) + 's',
    animationDelay: -(i * 1.3) + 's',
    scale: String(.5 + (i % 4) * .25),
  }))

  return <Sky ref={node => { section.current = node; if (sectionRef) sectionRef.current = node }} id="sanctuary" aria-label="Sanctuary">
    <Rays aria-hidden="true" />
    {dust.map((style, i) => <Dust key={i} style={style} aria-hidden="true" />)}
    <Statue ref={statue}>
      <img ref={unveiled} src="/statue-unveiled.webp" alt="" aria-hidden="true" />
      <img ref={veiled} src="/statue-veiled.webp" alt="레이스 베일을 쓰고 검을 짚은 채 무릎 꿇은 천사 조각상" />
    </Statue>
    <Veil ref={canvas} aria-hidden="true" />
    <Copy ref={copy}>
      <Label>Sanctuary</Label>
      <h2>베일 너머,<em>온전히 당신의 시간.</em></h2>
      <p>베일이 내려앉는 순간, 바깥의 소음은 멎습니다. 루시아 호텔은 일상과 외부 세계로부터 잠시 분리되는 성역입니다.</p>
      <button type="button" onClick={() => controlRef.current?.play()}>베일 다시 내리기</button>
    </Copy>
  </Sky>
}
