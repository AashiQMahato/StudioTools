/** Motion spring presets (visualDuration in seconds, bounce 0–1). */
export const spring = {
  snappy: { type: 'spring', visualDuration: 0.25, bounce: 0.2 },
  smooth: { type: 'spring', visualDuration: 0.4, bounce: 0.12 },
  bouncy: { type: 'spring', visualDuration: 0.38, bounce: 0.38 },
  morph: { type: 'spring', visualDuration: 0.5, bounce: 0.18 },
  gentle: { type: 'spring', visualDuration: 0.7, bounce: 0.08 },
} as const

