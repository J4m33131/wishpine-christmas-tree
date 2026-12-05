import type { MusicTrackId } from '../types/christmas'

// Cozy zero-dependency Web Audio API music box with 3 Christmas melodies (Free + VIP)

type AudioCtxConstructor = typeof AudioContext

function getAudioContextClass(): AudioCtxConstructor | null {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: AudioCtxConstructor }).webkitAudioContext ||
    null
  )
}

let sharedCtx: AudioContext | null = null

function ensureContext(): AudioContext | null {
  const Ctx = getAudioContextClass()
  if (!Ctx) return null
  if (!sharedCtx) {
    sharedCtx = new Ctx()
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

function playMusicBoxNote(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration = 0.85,
  volume = 0.055,
) {
  const osc = ctx.createOscillator()
  const overtone = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, startTime)

  overtone.type = 'triangle'
  overtone.frequency.setValueAtTime(freq * 2, startTime)

  const overtoneGain = ctx.createGain()
  overtoneGain.gain.setValueAtTime(0.18, startTime)

  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.025)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

  osc.connect(gain)
  overtone.connect(overtoneGain)
  overtoneGain.connect(gain)
  gain.connect(ctx.destination)

  osc.start(startTime)
  overtone.start(startTime)
  osc.stop(startTime + duration + 0.05)
  overtone.stop(startTime + duration + 0.05)
}

export function playSparkleChime() {
  const ctx = ensureContext()
  if (!ctx) return
  const now = ctx.currentTime
  const notes = [523.25, 659.25, 783.99, 1046.5] // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    playMusicBoxNote(ctx, freq, now + i * 0.075, 0.72, 0.055)
  })
}

export interface TrackInfo {
  id: MusicTrackId
  label: string
  vipOnly: boolean
}

export const MUSIC_TRACKS: TrackInfo[] = [
  { id: 'wish', label: 'We Wish You a Merry Christmas', vipOnly: false },
  { id: 'silent', label: 'Silent Night (VIP)', vipOnly: true },
  { id: 'jingle', label: 'Jingle Bells (VIP)', vipOnly: true },
]

const MELODIES: Record<MusicTrackId, { beatMs: number; notes: Array<[number, number]> }> = {
  wish: {
    beatMs: 430,
    notes: [
      [392.0, 1], [523.25, 1], [523.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
      [440.0, 1], [440.0, 1], [440.0, 1], [587.33, 1], [587.33, 0.5], [659.25, 0.5],
      [587.33, 0.5], [523.25, 0.5], [493.88, 1], [392.0, 1], [392.0, 1], [659.25, 1],
      [659.25, 0.5], [698.46, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 1], [440.0, 1],
      [392.0, 0.5], [392.0, 0.5], [440.0, 1], [587.33, 1], [493.88, 1], [523.25, 2], [0, 1.4],
    ],
  },
  silent: {
    beatMs: 520,
    notes: [
      [392.0, 1.5], [440.0, 0.5], [392.0, 1], [329.63, 2.5],
      [392.0, 1.5], [440.0, 0.5], [392.0, 1], [329.63, 2.5],
      [587.33, 2], [587.33, 1], [493.88, 2.5],
      [523.25, 2], [523.25, 1], [392.0, 2.5],
      [440.0, 2], [440.0, 1], [523.25, 1.5], [493.88, 0.5], [440.0, 1],
      [392.0, 1.5], [440.0, 0.5], [392.0, 1], [329.63, 2.5], [0, 1.5],
    ],
  },
  jingle: {
    beatMs: 360,
    notes: [
      [659.25, 1], [659.25, 1], [659.25, 2],
      [659.25, 1], [659.25, 1], [659.25, 2],
      [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 3],
      [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
      [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
      [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2], [0, 1.5],
    ],
  },
}

class ChristmasMusicBoxPlayer {
  private timer: number | null = null
  private stepIndex = 0
  private playing = false
  private track: MusicTrackId = 'wish'

  setTrack(track: MusicTrackId) {
    this.track = track
    this.stepIndex = 0
    if (this.playing) {
      this.stop()
      this.start(track)
    }
  }

  start(track?: MusicTrackId) {
    if (track) this.track = track
    if (this.playing) return
    const ctx = ensureContext()
    if (!ctx) return
    this.playing = true
    this.stepIndex = 0
    this.scheduleNext()
  }

  private scheduleNext() {
    if (!this.playing) return
    const ctx = ensureContext()
    if (!ctx) return

    const { beatMs, notes } = MELODIES[this.track]
    const [freq, beats] = notes[this.stepIndex]
    if (freq > 0) {
      playMusicBoxNote(
        ctx,
        freq,
        ctx.currentTime + 0.02,
        Math.max(0.65, (beats * beatMs) / 1000 + 0.35),
        0.045,
      )
    }

    this.stepIndex = (this.stepIndex + 1) % notes.length
    this.timer = window.setTimeout(() => this.scheduleNext(), beats * beatMs)
  }

  stop() {
    this.playing = false
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
  }
}

export const musicBoxPlayer = new ChristmasMusicBoxPlayer()
