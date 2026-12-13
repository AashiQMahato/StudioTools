/**
 * Fixed geometry. Card 380 wide, 24 px side padding → 332 px of content.
 * All "well" coordinates are relative to the drop well's top-left corner.
 */
export const CARD_W = 380
export const CONTENT_W = 332
export const WELL_W = CONTENT_W
export const WELL_H = 256
export const ROWS_H = 184
export const ROW_H = 56
export const ROW_GAP = 8
export const PILL_H = 54

/** File tile (the glossy document that travels). */
export const TILE_W = 64
export const TILE_H = 82

/* ---- the cloud --------------------------------------------------------------------------- */
/** Cloud art box (local coordinates of the SVG). */
export const CLOUD_W = 170
export const CLOUD_H = 112
/** Where the cloud box sits in the well. */
export const CLOUD_X = WELL_W / 2 - 85
export const CLOUD_Y = 24
/** Line in the well above which a feeding tile is hidden: it is behind the cloud's lower lip. */
export const MOUTH_Y = 120
/** Processing: the full cloud glides to the middle of the well and grows. */
export const PROCESS_SCALE = 1.34
export const PROCESS_DY = WELL_H / 2 - (CLOUD_Y + CLOUD_H / 2) + 6

interface Circle {
  x: number
  y: number
  r: number
}
/** Three overlapping circles on a flat base make the silhouette (bottom = 110 for both ends). */
const C1: Circle = { x: 42, y: 80, r: 30 }
const C2: Circle = { x: 84, y: 52, r: 42 }
const C3: Circle = { x: 124, y: 76, r: 34 }
export const CLOUD_BOTTOM = 110
export const CLOUD_TOP = C2.y - C2.r

/** Upper intersection of two circles. */
function meet(a: Circle, b: Circle) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy)
  const l = (a.r * a.r - b.r * b.r + d * d) / (2 * d)
  const h = Math.sqrt(a.r * a.r - l * l)
  const mx = a.x + (dx * l) / d
  const my = a.y + (dy * l) / d
  const p1 = { x: mx + (h * dy) / d, y: my - (h * dx) / d }
  const p2 = { x: mx - (h * dy) / d, y: my + (h * dx) / d }
  return p1.y < p2.y ? p1 : p2
}

const f = (n: number) => +n.toFixed(2)
function arc(c: Circle, from: { x: number; y: number }, to: { x: number; y: number }) {
  // clockwise on screen (y down); large-arc when the swept angle passes 180°
  const a0 = Math.atan2(from.y - c.y, from.x - c.x)
  let a1 = Math.atan2(to.y - c.y, to.x - c.x)
  while (a1 <= a0) a1 += Math.PI * 2
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `A${c.r} ${c.r} 0 ${large} 1 ${f(to.x)} ${f(to.y)}`
}

const p12 = meet(C1, C2)
const p23 = meet(C2, C3)
const b1 = { x: C1.x, y: C1.y + C1.r }
const b3 = { x: C3.x, y: C3.y + C3.r }

/** The cloud outline: left puff → crown → right puff → flat base. */
export const CLOUD_PATH = `M${f(b1.x)} ${f(b1.y)} ${arc(C1, b1, p12)} ${arc(C2, p12, p23)} ${arc(C3, p23, b3)} Z`
/** Just the top edge (for the rim light). */
export const CLOUD_RIM = `M${f(C1.x - C1.r)} ${f(C1.y)} ${arc(C1, { x: C1.x - C1.r, y: C1.y }, p12)} ${arc(C2, p12, p23)} ${arc(C3, p23, { x: C3.x + C3.r, y: C3.y })}`

/** Liquid surface height (cloud-local y) for a fill of 0–1. */
export const liquidY = (fill: number) => CLOUD_BOTTOM + 3 - fill * (CLOUD_BOTTOM - CLOUD_TOP + 9)

/** The glyph in the middle of the cloud. */
export const ARROW_SHAFT = 'M85 85 L85 50'
export const ARROW_HEAD = 'M71.5 63 L85 49.5 L98.5 63'
export const CHECK = 'M68.5 68 L80 79.5 L102 56.5'

/* ---- tiles on the tray ------------------------------------------------------------------- */
/** Centre of a tile waiting in the stack (well coordinates). Index 0 is on top and goes first. */
export const STACK = [
  { x: WELL_W / 2, y: 204, rotation: -2 },
  { x: WELL_W / 2 + 15, y: 207, rotation: 8 },
  { x: WELL_W / 2 - 15, y: 209, rotation: -9 },
  { x: WELL_W / 2 + 6, y: 211, rotation: 4 },
  { x: WELL_W / 2 - 6, y: 212, rotation: -5 },
]
export const stackSpot = (i: number) => STACK[Math.min(i, STACK.length - 1)]!
/** A failed tile is set aside, to the left of the tray. */
export const PARKED = { x: 66, y: 206, rotation: -13 }
/** The tile lined up under the cloud, its top edge touching the mouth. */
export const LIFT = { x: WELL_W / 2, y: MOUTH_Y + TILE_H / 2, rotation: 0 }

/** The carried hand of files: offsets from the fan's anchor. */
export const FAN = [
  { x: 0, y: 0, rotation: -3 },
  { x: 19, y: 5, rotation: 10 },
  { x: -18, y: 7, rotation: -14 },
  { x: 30, y: 10, rotation: 18 },
]
export const fanSpot = (i: number) => FAN[Math.min(i, FAN.length - 1)]!
/** The fan hangs below-right of the cursor tip, like a macOS drag image. */
export const FAN_OFFSET = { x: 30, y: 40 }

/* ---- web page ---------------------------------------------------------------------------- */
/** Desktop page: 1200×742, header 68, content padded 40. The well's 332×256 box is drawn at 1.2×. */
export const WEB = {
  W: 1200,
  H: 742,
  PAD: 40,
  LEFT_W: 712,
  RIGHT_W: 384,
  MAIN_Y: 190,
  WELL_H: 326,
  SCALE: 1.2,
  CARD_W: (712 - 4 * 14) / 5,
  CARD_H: 144,
  CARD_GAP: 14,
  SLOTS: 5,
  THUMB_H: 86,
} as const
