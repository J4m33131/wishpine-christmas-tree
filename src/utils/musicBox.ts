import type { MusicTrackId } from '../types/christmas'

// Cozy zero-dependency Web Audio API music box: traditional (public domain) carols played one after another

type AudioCtxConstructor = typeof AudioContext

function getAudioContextClass(): AudioCtxConstructor | null {
  if (typeof window === 'undefined') return null
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: AudioCtxConstructor }).webkitAudioContext ||
    null
  )
}

const BELL_VOLUME = 0.012 // well under the melody (0.045)

let sharedCtx: AudioContext | null = null

export function ensureContext(): AudioContext | null {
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

/** One soft shake of sleigh bells: a few tiny bells ringing a moment apart. */
export function sleighBellSamples(sampleRate: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.floor(sampleRate * 0.4))
  // [starts at (s), pitch (Hz), level]
  const bells = [
    [0, 3150, 1], [0.004, 4270, 0.8], [0.011, 5480, 0.7], [0.019, 3620, 0.6],
    [0.031, 6350, 0.45], [0.052, 4730, 0.4], [0.078, 3390, 0.25],
  ]
  for (const [at, hz, level] of bells) {
    for (let i = Math.floor(at * sampleRate); i < out.length; i++) {
      const t = i / sampleRate - at
      const ring = Math.sin(2 * Math.PI * hz * t) + 0.5 * Math.sin(2 * Math.PI * hz * 1.53 * t)
      out[i] += 0.2 * level * Math.min(1, t / 0.002) * Math.exp(-t * 16) * ring
    }
  }
  return out
}

let bellBuffer: AudioBuffer | null = null

function playSleighBell(ctx: AudioContext, startTime: number) {
  if (!bellBuffer) {
    const samples = sleighBellSamples(ctx.sampleRate)
    bellBuffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
    bellBuffer.copyToChannel(samples, 0)
  }
  const source = ctx.createBufferSource()
  source.buffer = bellBuffer
  const gain = ctx.createGain()
  gain.gain.value = BELL_VOLUME
  source.connect(gain).connect(ctx.destination)
  source.start(startTime)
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
}

export const MUSIC_TRACKS: TrackInfo[] = [
  { id: 'wish', label: 'We Wish You a Merry Christmas' },
  { id: 'silent', label: 'Silent Night' },
  { id: 'jingle', label: 'Jingle Bells' },
  { id: 'noel', label: 'The First Noel' },
  { id: 'deck', label: 'Deck the Halls' },
  { id: 'tannenbaum', label: 'O Christmas Tree' },
  { id: 'joy', label: 'Joy to the World' },
  { id: 'wenceslas', label: 'Good King Wenceslas' },
]

// Notes are "C5" (one beat) or "C5/1.5" (beats); "-" is a rest
const WISH = `G4 C5 C5/.5 D5/.5 C5/.5 B4/.5 A4 A4 A4 D5 D5/.5 E5/.5 D5/.5 C5/.5 B4 G4 G4
  E5 E5/.5 F5/.5 E5/.5 D5/.5 C5 A4 G4/.5 G4/.5 A4 D5 B4 C5/2`
const SILENT_CALL = 'G4/1.5 A4/.5 G4 E4/3'
const SILENT_RISE = `A4/2 A4 C5/1.5 B4/.5 A4 ${SILENT_CALL}`
const JINGLE = `E5 E5 E5/2 E5 E5 E5/2 E5 G5 C5/1.5 D5/.5 E5/4
  F5 F5 F5/1.5 F5/.5 F5 E5 E5 E5/.5 E5/.5`
const NOEL = `E5/.5 D5/.5 C5/1.5 D5/.5 E5/.5 F5/.5 G5/2 A5/.5 B5/.5 C6 B5 A5 G5/2 A5/.5 B5/.5
  C6 B5 A5 G5 A5 B5 C6 G5 F5 E5/2`
const DECK = `G5/1.5 F5/.5 E5 D5 C5 D5 E5 C5 D5/.5 E5/.5 F5/.5 D5/.5 E5/1.5 D5/.5 C5 B4 C5/2`
const TANNENBAUM = `-/.5 G4/.5 C5/.75 C5/.25 C5 D5 E5/.75 E5/.25 E5/1.5 E5/.5 D5/.5 E5/.5 F5 B4 D5 C5`
const WENCESLAS = 'C5 C5 C5 D5 C5 C5 G4/2 A4 G4 A4 B4 C5/2 C5/2'

export const MELODIES: Record<MusicTrackId, { beatMs: number; score: string }> = {
  wish: {
    beatMs: 430,
    score: `${WISH} G4 C5 C5 C5 B4/2 B4 C5 B4 A4 G4/2 D5 E5 D5 C5 G5 G4 G4/.5 G4/.5 A4 D5 B4 C5/2 ${WISH}`,
  },
  silent: {
    beatMs: 520,
    score: `${SILENT_CALL} ${SILENT_CALL} D5/2 D5 B4/3 C5/2 C5 G4/3 ${SILENT_RISE} ${SILENT_RISE}
      D5/2 D5 F5/1.5 D5/.5 B4 C5/3 E5/3 C5/1.5 G4/.5 E4 G4/1.5 F4/.5 D4 C4/3`,
  },
  jingle: {
    beatMs: 360,
    score: `G4 E5 D5 C5 G4/3 G4/.5 G4/.5 G4 E5 D5 C5 A4/4 A4 F5 E5 D5 B4/4 G5 G5 F5 D5 E5/4
      G4 E5 D5 C5 G4/4 G4 E5 D5 C5 A4/3 A4 A4 F5 E5 D5 G5 G5 G5 G5 A5 G5 F5 D5 C5/2 G5/2
      ${JINGLE} E5 D5 D5 E5 D5/2 G5/2 ${JINGLE} G5 G5 F5 D5 C5/4`,
  },
  noel: {
    beatMs: 540,
    score: `${NOEL} ${NOEL} E5/.5 D5/.5 C5/1.5 D5/.5 E5/.5 F5/.5 G5/2 C6/.5 B5/.5 A5/2 A5 G5/3
      C6 B5 A5 G5 A5 B5 C6 G5 F5 E5/2`,
  },
  deck: {
    beatMs: 400,
    score: `${DECK} ${DECK} D5/1.5 E5/.5 F5 D5 E5/1.5 F5/.5 G5 D5 E5/.5 F#5/.5 G5 A5/.5 B5/.5 C6 B5 A5 G5/2
      G5/1.5 F5/.5 E5 D5 C5 D5 E5 C5 A5/.5 A5/.5 A5/.5 A5/.5 G5/1.5 F5/.5 E5 D5 C5/2`,
  },
  tannenbaum: {
    beatMs: 560,
    score: `${TANNENBAUM} ${TANNENBAUM} -/.5 G5/.5 G5/.5 E5/.5 A5/1.5 G5/.5 G5/.5 F5/.5 F5/1.5 F5/.5
      F5/.5 D5/.5 G5/1.5 F5/.5 F5/.5 E5/.5 E5 ${TANNENBAUM}`,
  },
  joy: {
    beatMs: 640,
    score: `C6 B5/.75 A5/.25 G5/1.5 F5/.5 E5 D5 C5/1.5 G5/.5 A5/1.5 A5/.5 B5/1.5 B5/.5 C6/1.5 C6/.5
      C6/.5 B5/.5 A5/.5 G5/.5 G5/.75 F5/.25 E5/.5 C6/.5 C6/.5 B5/.5 A5/.5 G5/.5 G5/.75 F5/.25 E5/.5 E5/.5
      E5/.5 E5/.5 E5/.5 E5/.25 F5/.25 G5/1.5 F5/.25 E5/.25 D5/.5 D5/.5 D5/.5 D5/.25 E5/.25 F5/1.5 E5/.25 D5/.25
      C5/.5 C6 A5/.5 G5/.75 F5/.25 E5/.5 F5/.5 E5 D5 C5/2`,
  },
  wenceslas: {
    beatMs: 430,
    score: `${WENCESLAS} ${WENCESLAS} G5 F5 E5 D5 E5 D5 C5/2 A4 G4 A4 B4 C5/2 C5/2
      G4 G4 A4 B4 C5 C5 D5/2 G5 F5 E5 D5 C5/2 F5/2 C5/4`,
  },
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "F#5/.5 -" → [[739.99, 0.5], [0, 1]] (frequency in Hz, beats) */
export function parseScore(score: string): Array<[number, number]> {
  return score.split(/\s+/).map((token) => {
    const [name, beats = '1'] = token.split('/')
    if (name === '-') return [0, Number(beats)]
    const semitone = SEMITONES[name[0]] + (name[1] === '#' ? 1 : 0) + 12 * Number(name.at(-1))
    return [440 * 2 ** ((semitone - 57) / 12), Number(beats)]
  })
}

class ChristmasMusicBoxPlayer {
  private timer: number | null = null
  private notes: Array<[number, number]> = []
  private stepIndex = 0
  private beat = 0
  private playing = false
  private track: MusicTrackId = 'wish'
  /** Called when the playlist moves on to the next song by itself. */
  onTrackChange: ((track: MusicTrackId) => void) | null = null

  setTrack(track: MusicTrackId) {
    this.track = track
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
    this.loadTrack()
    this.scheduleNext()
  }

  private loadTrack() {
    this.notes = [...parseScore(MELODIES[this.track].score), [0, 3]] // a breath between songs
    this.stepIndex = 0
    this.beat = 0
  }

  private scheduleNext() {
    if (!this.playing) return
    const ctx = ensureContext()
    if (!ctx) return

    if (this.stepIndex >= this.notes.length) {
      const next = MUSIC_TRACKS.findIndex((t) => t.id === this.track) + 1
      this.track = MUSIC_TRACKS[next % MUSIC_TRACKS.length].id
      this.loadTrack()
      this.onTrackChange?.(this.track)
    }

    const { beatMs } = MELODIES[this.track]
    const [freq, beats] = this.notes[this.stepIndex]
    const startTime = ctx.currentTime + 0.02
    if (freq > 0) {
      playMusicBoxNote(ctx, freq, startTime, Math.max(0.65, (beats * beatMs) / 1000 + 0.35), 0.045)
    }
    // Sleigh bells shake on every whole beat, also while a long note rings
    for (let b = Math.ceil(this.beat); b < this.beat + beats; b++) {
      playSleighBell(ctx, startTime + ((b - this.beat) * beatMs) / 1000)
    }

    this.beat += beats
    this.stepIndex++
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
