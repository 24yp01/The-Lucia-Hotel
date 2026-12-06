// 외부 파일 없이 만든 은빛 벨 소리 (나중에 실제 SFX로 교체)
export function ringBell() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  const audio = new Ctx()
  audio.resume().catch(() => {})
  const now = audio.currentTime
  const partials = [[891, .14], [1390, .09], [2237, .04], [3150, .018]]
  partials.forEach(([frequency, volume], index) => {
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.frequency.value = frequency
    envelope.gain.setValueAtTime(volume, now)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + 1.6 - index * .2)
    tone.connect(envelope).connect(audio.destination)
    tone.start(now)
    tone.stop(now + 1.65)
    if (index === 0) tone.onended = () => audio.close().catch(() => {})
  })
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// 종이 넘기는 소리: 녹음 파일(/sounds/page-flip.mp3)을 한 번 불러와 계속 쓴다. 파일이 없으면 만들어 낸 소리로 대신한다.
let paperAudio = null
let paperBuffer = null
let paperLoading = false

function loadPaper(audio) {
  if (paperBuffer || paperLoading) return
  paperLoading = true
  fetch('/sounds/page-flip.mp3')
    .then(res => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('no file'))))
    .then(data => audio.decodeAudioData(data))
    .then(buffer => { paperBuffer = buffer })
    .catch(() => { paperLoading = false })
}

function paperContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!paperAudio) {
    const audio = new Ctx()
    const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.5), audio.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    paperAudio = { audio, buffer }
  }
  return paperAudio
}

// 소개 화면에 들어올 때 미리 불러와 둔다(첫 장부터 녹음 소리가 나게)
export function preloadFlipSound() {
  try { const ctx = paperContext(); if (ctx) loadPaper(ctx.audio) } catch { /* 없어도 된다 */ }
}

export function flipSound(gain = 1) {
  try {
    if (!paperContext()) return
    const { audio, buffer } = paperAudio
    audio.resume().catch(() => {})
    loadPaper(audio)
    const now = audio.currentTime
    const source = audio.createBufferSource()
    const envelope = audio.createGain()
    if (paperBuffer) {
      source.buffer = paperBuffer
      envelope.gain.value = Math.min(1, 0.9 * gain)
      source.connect(envelope).connect(audio.destination)
      source.start(now)
      return
    }
    source.buffer = buffer
    const band = audio.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.55
    band.frequency.setValueAtTime(900, now)
    band.frequency.exponentialRampToValueAtTime(2600, now + 0.42)
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime(0.2 * gain, now + 0.11)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.46)
    source.connect(band).connect(envelope).connect(audio.destination)
    source.start(now)
    source.stop(now + 0.4)
  } catch { /* 소리가 안 나도 넘김은 계속된다 */ }
}
