import assert from 'node:assert/strict'
import test from 'node:test'
import { assignCopies, slotPosition, TRACK_POINTS, treeRadiusAt } from '../src/three/layout.ts'
import { TREE_SLOTS } from '../src/types/christmas.ts'

test('120 wishes (the fetch limit) never stack on top of each other', () => {
  const pts = Array.from({ length: 120 }, (_, i) =>
    slotPosition(TREE_SLOTS, i % 40, Math.floor(i / 40)),
  )
  let min = Infinity
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y, pts[i].z - pts[j].z))
  assert.ok(min > 0.9, `closest pair is ${min}`)
})

test('a new wish does not move the ones already hanging', () => {
  const old = [{ slotIndex: 3 }, { slotIndex: 7 }, { slotIndex: 3 }]
  const before = assignCopies(old, 40).copies
  const after = assignCopies([{ slotIndex: 3 }, ...old], 40)
  assert.deepEqual(after.copies.slice(1), before)
  assert.equal(after.copies[0], 2)
  assert.equal(after.used[3], 3)
})

test('odd slot indexes still land on the tree, and the track clears the trunk', () => {
  assert.ok(Number.isFinite(slotPosition(TREE_SLOTS, -1, 0).x))
  assert.ok(Number.isFinite(slotPosition(TREE_SLOTS, 999, 0).x))
  assert.ok(treeRadiusAt(100) > 0)
  for (const [x, z] of TRACK_POINTS) assert.ok(Math.hypot(x, z) > 4)
})
