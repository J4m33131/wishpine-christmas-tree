import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { MUSIC_TRACKS } from '../src/utils/musicBox.ts'

test('every song on the playlist has its file, and no file is left unused', () => {
  for (const { id } of MUSIC_TRACKS) assert.ok(existsSync(`public/sounds/music/${id}.m4a`), id)
  assert.equal(readdirSync('public/sounds/music').length, MUSIC_TRACKS.length)
})
