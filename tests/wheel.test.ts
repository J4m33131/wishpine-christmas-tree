import assert from 'node:assert/strict'
import test from 'node:test'
import { parseEntries, randomIndex, spinTo } from '../src/utils/luckyWheel.ts'

test('blank lines are dropped and repeated names keep their extra tickets', () => {
  assert.deepEqual(parseEntries(' มิ้นต์ \r\n\n เจมส์\nมิ้นต์\n  '), ['มิ้นต์', 'เจมส์', 'มิ้นต์'])
})

test('the wheel always stops with the drawn name under the pointer', () => {
  for (const count of [1, 2, 7, 150]) {
    let rotation = 0
    for (let index = 0; index < count; index++) {
      const next = spinTo(rotation, index, count, 0.1 + 0.8 * (index / count))
      assert.ok(next - rotation >= 360 * 5)
      rotation = next
      const underPointer = Math.floor((360 - (rotation % 360)) / (360 / count)) % count
      assert.equal(underPointer, index)
    }
  }
})

test('every name has the same chance', () => {
  const hits = [0, 0, 0, 0, 0]
  for (let i = 0; i < 50_000; i++) hits[randomIndex(5)]++
  for (const n of hits) assert.ok(Math.abs(n - 10_000) < 600, String(hits))
})
