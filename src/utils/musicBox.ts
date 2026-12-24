import type { MusicTrackId } from '../types/christmas'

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

// Real recordings: "The Spirit of the Season" (2020), United States Air Force Band of Mid-America, public domain
// https://www.music.af.mil/Multimedia/Music/Public-Domain-Music/ (via Wikimedia Commons)
// Each file opens with a soft shake of real sleigh bells (The Midnite Wolf, CC0) and is already mixed quiet,
// because iOS ignores audio.volume
export const MUSIC_TRACKS: TrackInfo[] = [
  { id: 'jingle', label: 'Jingle Bells' },
  { id: 'noel', label: 'The First Noel' },
  { id: 'wish', label: 'We Wish You a Merry Christmas' },
  { id: 'joy', label: 'Joy to the World' },
  { id: 'manger', label: 'Away in a Manger' },
  { id: 'holy', label: 'O Holy Night' },
]

/** Plays the carols one after another, forever. Nothing downloads until the first start(). */
class ChristmasMusicPlayer {
  private audio: HTMLAudioElement | null = null
  private track: MusicTrackId = 'jingle'
  /** The playlist moved on to the next song by itself. */
  onTrackChange: ((track: MusicTrackId) => void) | null = null
  /** The music stopped, also when the phone (a call, another app) or a lost connection stopped it. */
  onStop: (() => void) | null = null

  start(track: MusicTrackId) {
    this.track = track
    if (!this.audio) {
      const audio = new Audio()
      audio.addEventListener('ended', () => {
        const next = MUSIC_TRACKS.findIndex((t) => t.id === this.track) + 1
        this.start(MUSIC_TRACKS[next % MUSIC_TRACKS.length].id)
        this.onTrackChange?.(this.track)
      })
      audio.addEventListener('pause', () => {
        if (!audio.ended) this.onStop?.()
      })
      audio.addEventListener('error', () => {
        audio.removeAttribute('src') // so the next tap downloads it again
        this.onStop?.()
      })
      this.audio = audio
    }
    const url = `/sounds/music/${track}.m4a`
    if (!this.audio.src.endsWith(url)) this.audio.src = url
    this.audio.play().catch((err: DOMException) => {
      if (err.name !== 'AbortError') this.onStop?.() // AbortError: another song was picked meanwhile
    })
  }

  stop() {
    this.audio?.pause()
  }
}

export const musicPlayer = new ChristmasMusicPlayer()
