import { ensureContext } from './musicBox'

const LOOP_URL = '/sounds/toy-train.wav' // wav, not mp3: mp3 padding leaves a gap at the loop point
const VOLUME = 0.32

let loop: Promise<AudioBuffer> | null = null
let playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null
let wanted = false

/** Toy train rolling along: one seamless loop, downloaded the first time someone boards. */
export async function startTrainSound() {
  wanted = true
  const ctx = ensureContext() // synchronous, inside the tap, or iOS keeps the audio locked
  if (!ctx) return
  loop ??= fetch(LOOP_URL)
    .then((r) => r.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
  let buffer: AudioBuffer
  try {
    buffer = await loop
  } catch {
    loop = null // offline or blocked: ride in silence, try again next time
    return
  }
  if (!wanted || playing) return
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 0.8)
  source.connect(gain).connect(ctx.destination)
  source.start()
  playing = { source, gain }
}

export function stopTrainSound() {
  wanted = false
  if (!playing) return
  const { source, gain } = playing
  playing = null
  gain.gain.cancelScheduledValues(source.context.currentTime)
  gain.gain.setTargetAtTime(0, source.context.currentTime, 0.15)
  source.stop(source.context.currentTime + 0.8)
}
