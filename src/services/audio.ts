let audioContext: AudioContext | null = null
let soundEnabled = true

try {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem('mindcraft-sound-enabled')
    soundEnabled = stored !== 'false'
  }
} catch {
  soundEnabled = true
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtor = window.AudioContext || (window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtor) return null
  if (!audioContext) {
    audioContext = new AudioCtor()
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
  return audioContext
}

function withAudio(play: (ctx: AudioContext, now: number) => void) {
  if (!soundEnabled) return
  const ctx = getAudioContext()
  if (!ctx) return
  play(ctx, ctx.currentTime + 0.01)
}

function shapeGain(ctx: AudioContext, start: number, points: Array<[number, number]>): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(points[0]?.[1] ?? 0, start)
  for (const [offset, value] of points) {
    gain.gain.linearRampToValueAtTime(value, start + offset)
  }
  return gain
}

function playTone(ctx: AudioContext, options: {
  start: number
  duration: number
  frequency: number
  endFrequency?: number
  type?: OscillatorType
  volume?: number
  attack?: number
  release?: number
}) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const attack = options.attack ?? 0.01
  const release = options.release ?? Math.max(0.02, options.duration * 0.7)
  const volume = options.volume ?? 0.12
  osc.type = options.type ?? 'sine'
  osc.frequency.setValueAtTime(options.frequency, options.start)
  if (options.endFrequency) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, options.endFrequency), options.start + options.duration)
  }
  gain.gain.setValueAtTime(0.0001, options.start)
  gain.gain.exponentialRampToValueAtTime(volume, options.start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, options.start + release)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(options.start)
  osc.stop(options.start + options.duration)
}

function playNoise(ctx: AudioContext, start: number, duration: number, volume: number, filterType: BiquadFilterType, frequency: number, q = 1) {
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
  }

  const source = ctx.createBufferSource()
  source.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(frequency, start)
  filter.Q.value = q

  const gain = shapeGain(ctx, start, [
    [0, 0.0001],
    [0.01, volume],
    [duration, 0.0001],
  ])

  source.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  source.start(start)
  source.stop(start + duration)
}

function noteHz(note: number) {
  return 440 * Math.pow(2, (note - 69) / 12)
}

export function setSoundEnabled(enabled: boolean) {
  soundEnabled = enabled
  try {
    window.localStorage.setItem('mindcraft-sound-enabled', String(enabled))
  } catch {
    // Ignore storage failures.
  }
}

export function isSoundEnabled() {
  return soundEnabled
}

export function playBlockBreak() {
  withAudio((ctx, now) => {
    playNoise(ctx, now, 0.12, 0.1, 'bandpass', 700, 1.5)
    playTone(ctx, { start: now, duration: 0.08, frequency: 180, endFrequency: 90, type: 'triangle', volume: 0.04, release: 0.08 })
  })
}

export function playBlockPlace() {
  withAudio((ctx, now) => {
    playTone(ctx, { start: now, duration: 0.16, frequency: 140, endFrequency: 90, type: 'sine', volume: 0.09, release: 0.16 })
  })
}

export function playHunt() {
  withAudio((ctx, now) => {
    playNoise(ctx, now, 0.09, 0.08, 'lowpass', 900, 0.8)
    playTone(ctx, { start: now, duration: 0.1, frequency: 180, endFrequency: 110, type: 'triangle', volume: 0.1, release: 0.1 })
    playTone(ctx, { start: now + 0.1, duration: 0.12, frequency: noteHz(72), type: 'square', volume: 0.08, release: 0.12 })
    playTone(ctx, { start: now + 0.2, duration: 0.18, frequency: noteHz(79), type: 'sine', volume: 0.1, release: 0.18 })
  })
}

export function playCorrectAnswer() {
  withAudio((ctx, now) => {
    const notes = [72, 76, 79]
    notes.forEach((note, index) => {
      playTone(ctx, {
        start: now + index * 0.11,
        duration: 0.16,
        frequency: noteHz(note),
        type: 'triangle',
        volume: 0.08,
        release: 0.16,
      })
    })
  })
}

export function playWrongAnswer() {
  withAudio((ctx, now) => {
    ;[220, 180, 140].forEach((freq, index) => {
      playTone(ctx, {
        start: now + index * 0.08,
        duration: 0.14,
        frequency: freq,
        endFrequency: Math.max(70, freq - 40),
        type: 'sawtooth',
        volume: 0.05,
        release: 0.14,
      })
    })
  })
}

export function playXP() {
  withAudio((ctx, now) => {
    playTone(ctx, { start: now, duration: 0.08, frequency: noteHz(84), type: 'square', volume: 0.08, release: 0.08 })
    playTone(ctx, { start: now + 0.05, duration: 0.18, frequency: noteHz(91), type: 'sine', volume: 0.07, release: 0.18 })
  })
}

export function playDrink() {
  withAudio((ctx, now) => {
    playNoise(ctx, now, 0.18, 0.08, 'highpass', 500, 0.7)
    playTone(ctx, { start: now, duration: 0.2, frequency: 420, endFrequency: 260, type: 'sine', volume: 0.04, release: 0.2 })
  })
}

export function playEat() {
  withAudio((ctx, now) => {
    playTone(ctx, { start: now, duration: 0.08, frequency: 260, endFrequency: 200, type: 'triangle', volume: 0.05, release: 0.08 })
    playTone(ctx, { start: now + 0.07, duration: 0.06, frequency: 220, endFrequency: 170, type: 'triangle', volume: 0.05, release: 0.06 })
    playNoise(ctx, now, 0.09, 0.03, 'bandpass', 1400, 1.2)
  })
}

export function playLevelUp() {
  withAudio((ctx, now) => {
    ;[72, 76, 79, 84].forEach((note, index) => {
      playTone(ctx, {
        start: now + index * 0.12,
        duration: 0.24,
        frequency: noteHz(note),
        type: index % 2 === 0 ? 'triangle' : 'square',
        volume: 0.09,
        release: 0.24,
      })
    })
    playTone(ctx, { start: now + 0.46, duration: 0.38, frequency: noteHz(88), type: 'sine', volume: 0.08, release: 0.38 })
  })
}

export function playMonsterSpawn() {
  withAudio((ctx, now) => {
    // Silly "boing" sound
    playTone(ctx, { start: now, duration: 0.15, frequency: 150, endFrequency: 400, type: 'sine', volume: 0.08, release: 0.15 })
    playTone(ctx, { start: now + 0.1, duration: 0.2, frequency: 300, endFrequency: 150, type: 'triangle', volume: 0.06, release: 0.2 })
  })
}

export function playMonsterHit() {
  withAudio((ctx, now) => {
    playNoise(ctx, now, 0.08, 0.12, 'bandpass', 800, 2)
    playTone(ctx, { start: now, duration: 0.1, frequency: 250, endFrequency: 120, type: 'sawtooth', volume: 0.08, release: 0.1 })
  })
}

export function playMonsterDefeat() {
  withAudio((ctx, now) => {
    // Pop sound
    playTone(ctx, { start: now, duration: 0.06, frequency: 600, endFrequency: 200, type: 'sine', volume: 0.1, release: 0.06 })
    // Rising sparkle
    playTone(ctx, { start: now + 0.08, duration: 0.15, frequency: noteHz(84), type: 'triangle', volume: 0.07, release: 0.15 })
    playTone(ctx, { start: now + 0.16, duration: 0.2, frequency: noteHz(91), type: 'sine', volume: 0.06, release: 0.2 })
  })
}

export function playMonsterAttack() {
  withAudio((ctx, now) => {
    // Low growl
    playNoise(ctx, now, 0.15, 0.06, 'lowpass', 300, 1.5)
    playTone(ctx, { start: now, duration: 0.12, frequency: 100, endFrequency: 60, type: 'sawtooth', volume: 0.06, release: 0.12 })
    // Bonk impact
    playTone(ctx, { start: now + 0.1, duration: 0.08, frequency: 200, endFrequency: 100, type: 'triangle', volume: 0.08, release: 0.08 })
  })
}
