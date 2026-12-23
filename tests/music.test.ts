import assert from 'node:assert/strict'
import test from 'node:test'
import { MELODIES, MUSIC_TRACKS, parseScore } from '../src/utils/musicBox.ts'

test('every song on the playlist has only playable notes and full bars', () => {
  const beatsPerBar = { wish: 3, silent: 3, jingle: 4, noel: 3, deck: 4, tannenbaum: 3, joy: 2, wenceslas: 4 }
  for (const { id } of MUSIC_TRACKS) {
    const notes = parseScore(MELODIES[id].score)
    for (const [hz, beats] of notes) {
      assert.ok(hz === 0 || (hz > 250 && hz < 1100), `${id}: ${hz} Hz`)
      assert.ok(beats > 0, `${id}: ${beats} beats`)
    }
    const total = notes.reduce((sum, [, beats]) => sum + beats, 0)
    assert.equal(total % beatsPerBar[id], 0, `${id}: ${total} beats`)
  }
  assert.deepEqual(parseScore('A4 -/.5'), [[440, 1], [0, 0.5]])
})
