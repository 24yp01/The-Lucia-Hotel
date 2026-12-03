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
