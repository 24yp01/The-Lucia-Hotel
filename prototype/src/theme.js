export const color = {
  brand: '#8FA9BA',
  secondary: '#254B91',
  white: '#F5F5F3',
  black: '#131313',
}

export const clamp = value => Math.min(1, Math.max(0, value))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t) }
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function ringBell() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  const audio = new Ctx()
  audio.resume().catch(() => {})
  const now = audio.currentTime
  for (const [frequency, volume] of [[891, .14], [1390, .09], [2237, .035]]) {
    const tone = audio.createOscillator()
    const envelope = audio.createGain()
    tone.frequency.value = frequency
    envelope.gain.setValueAtTime(volume, now)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + 1.05)
    tone.connect(envelope).connect(audio.destination)
    tone.start(now)
    tone.stop(now + 1.08)
    if (frequency === 891) tone.onended = () => audio.close().catch(() => {})
  }
}
