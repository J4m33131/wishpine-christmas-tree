import type { BranchSlot } from '../types/christmas'

/** Tree proportions in world units (roughly metres; a train carriage is ~4 tall). */
export const TREE = { base: 8.5, top: 52, radius: 15.5 }

/** Track loop [x, z]. It ducks under the lowest boughs right behind the trunk, then sweeps past the front. */
export const TRACK_POINTS: Array<[number, number]> = [
  [-14, -4.5],
  [0, -4.5],
  [14, -4.5],
  [28, 0],
  [36, 12],
  [30, 27],
  [14, 34],
  [-14, 34],
  [-30, 27],
  [-36, 12],
  [-28, 0],
]

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export function treeRadiusAt(y: number): number {
  const t = Math.min(1, Math.max(0, (y - TREE.base) / (TREE.top - TREE.base)))
  return TREE.radius * (1 - t) ** 0.92 + 0.3
}

/** World position for the nth wish (`copy`) hung on the same branch slot. */
export function slotPosition(
  slots: BranchSlot[],
  slotIndex: number,
  copy: number,
): { x: number; y: number; z: number; angle: number } {
  const slot = slots[((slotIndex % slots.length) + slots.length) % slots.length]
  const depth = (slot.y - 20) / 54 // 0 = crown, 1 = skirt
  const y = 45.5 - depth * 33 - ((copy * 0.62) % 1) * 2.6
  const angle = slot.index * GOLDEN_ANGLE + copy * 1.27
  const r = treeRadiusAt(y) + 0.7
  return { x: Math.sin(angle) * r, y, z: Math.cos(angle) * r, angle }
}

/** Oldest wish on a slot keeps copy 0, so ornaments never jump when a new one arrives. `wishes` is newest first. */
export function assignCopies(wishes: Array<{ slotIndex: number }>, slotCount: number) {
  const used = new Array<number>(slotCount).fill(0)
  const copies = new Array<number>(wishes.length)
  for (let i = wishes.length - 1; i >= 0; i--) {
    const s = ((wishes[i].slotIndex % slotCount) + slotCount) % slotCount
    copies[i] = used[s]++
  }
  return { copies, used }
}
