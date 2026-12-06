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

// 종이 넘기는 소리(샥): 걸러 낸 잡음을 짧게 쓸어 올린다. 오디오 장치는 한 번만 만들어 계속 쓴다.
let paperAudio = null
export function flipSound(gain = 1) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!paperAudio) {
      const audio = new Ctx()
      const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.4), audio.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      paperAudio = { audio, buffer }
    }
    const { audio, buffer } = paperAudio
    audio.resume().catch(() => {})
    const now = audio.currentTime
    const source = audio.createBufferSource()
    source.buffer = buffer
    const band = audio.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.9
    band.frequency.setValueAtTime(1800, now)
    band.frequency.exponentialRampToValueAtTime(5200, now + 0.3)
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime(0.32 * gain, now + 0.05)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    source.connect(band).connect(envelope).connect(audio.destination)
    source.start(now)
    source.stop(now + 0.38)
  } catch { /* 소리가 안 나도 넘김은 계속된다 */ }
}
