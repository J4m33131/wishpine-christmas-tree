/** One entry per line; the same name twice means two tickets. */
export function parseEntries(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Fair pick: every index is equally likely. */
export function randomIndex(count: number): number {
  const limit = Math.floor(2 ** 32 / count) * count
  const buf = new Uint32Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= limit) // the leftover range would favour the first names
  return buf[0] % count
}

/** Slices run clockwise from the top. Returns a rotation past `from` that leaves slice `index` under the top pointer. */
export function spinTo(from: number, index: number, count: number, within = 0.5): number {
  const angle = ((index + within) * 360) / count
  return from - (from % 360) + 360 * 7 - angle
}
