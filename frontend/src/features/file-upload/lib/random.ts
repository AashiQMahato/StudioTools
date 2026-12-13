/** Seeded PRNG (mulberry32) so particle bursts look identical every time. */
export function createRandom(seed = 1) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (min: number, max: number) => min + next() * (max - min),
    pick: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)],
  }
}
