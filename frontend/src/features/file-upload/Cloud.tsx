import { ARROW_HEAD, ARROW_SHAFT, CHECK, CLOUD_H, CLOUD_PATH, CLOUD_RIM, CLOUD_W, liquidY } from './layout'

/**
 * The glossy cloud. Pearl body, an accent liquid that rises inside it (clipped by the outline),
 * volume shading, specular highlights and a rim light. The glyph is drawn twice: accent where it
 * sits above the liquid, white where the liquid covers it, so it always reads.
 *
 * Everything that moves is reached through data-part attributes and set imperatively:
 *   liquid-body / liquid-line   the liquid and its meniscus (path d, every frame)
 *   glyph-above / glyph-below   clip rects that split the glyph at the liquid line
 *   arrow / check               draw-on paths (pathLength 1)
 *   sweep                       one light sweep while the server processes the batch
 */
export function Cloud({ uid }: { uid: string }) {
  const id = (s: string) => `${uid}-${s}`
  const url = (s: string) => `url(#${id(s)})`
  const y0 = liquidY(0)
  const flat = `M-6 ${y0} L176 ${y0} L176 130 L-6 130 Z`
  const glyph = (cls: string, stroke: string) => (
    <g className={cls} fill="none" stroke={stroke} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round">
      <path data-part="arrow" d={ARROW_SHAFT} pathLength={1} strokeDasharray="1 1" strokeDashoffset={0} />
      <path data-part="arrow" d={ARROW_HEAD} pathLength={1} strokeDasharray="1 1" strokeDashoffset={0} />
      <path data-part="check" d={CHECK} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1} />
    </g>
  )

  return (
    <svg width={CLOUD_W} height={CLOUD_H} viewBox={`0 0 ${CLOUD_W} ${CLOUD_H}`} overflow="visible" aria-hidden style={{ display: 'block' }}>
      <defs>
        <clipPath id={id('clip')}>
          <path d={CLOUD_PATH} />
        </clipPath>
        <clipPath id={id('above')}>
          <rect data-part="glyph-above" x={-10} y={-10} width={CLOUD_W + 20} height={y0 + 10} />
        </clipPath>
        <clipPath id={id('below')}>
          <rect data-part="glyph-below" x={-10} y={y0} width={CLOUD_W + 20} height={140} />
        </clipPath>
        <linearGradient id={id('body')} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--cloud-top)' }} />
          <stop offset="0.55" style={{ stopColor: 'var(--cloud-mid)' }} />
          <stop offset="1" style={{ stopColor: 'var(--cloud-bottom)' }} />
        </linearGradient>
        <linearGradient id={id('liquid')} x1="0" y1="8" x2="0" y2={CLOUD_H} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'var(--liq-top)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--liq)' }} />
          <stop offset="1" style={{ stopColor: 'var(--liq-bottom)' }} />
        </linearGradient>
        <radialGradient id={id('shade')} cx="0.36" cy="0.18" r="1.02">
          <stop offset="0.42" stopColor="#0a1446" stopOpacity="0" />
          <stop offset="1" stopColor="#0a1446" stopOpacity="0.34" />
        </radialGradient>
        <linearGradient id={id('sheen')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.78" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id('spec')}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="0.75" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('sweep')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.62" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>

      <g clipPath={url('clip')}>
        <rect x={-6} y={-6} width={CLOUD_W + 12} height={CLOUD_H + 12} fill={url('body')} />
        {/* the liquid: its gradient is fixed to the cloud, so the colour deepens as it rises */}
        <path data-part="liquid-body" d={flat} fill={url('liquid')} />
        {/* a soft bright band just under the surface makes the liquid read as glass, not paint */}
        <path data-part="liquid-band" d={`M-6 ${y0} L176 ${y0}`} fill="none" stroke="#ffffff" strokeOpacity={0.24} strokeWidth={9} filter={url('soft')} transform="translate(0 6)" />
        <path data-part="liquid-line" d={`M-6 ${y0} L176 ${y0}`} fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.6} />
        {/* volume: core shadow towards the lower right, fresnel glow on every edge, reflected floor light */}
        <rect x={-6} y={-6} width={CLOUD_W + 12} height={CLOUD_H + 12} fill={url('shade')} />
        <path d={CLOUD_PATH} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={7} filter={url('soft')} />
        <ellipse cx={86} cy={114} rx={64} ry={12} fill="#ffffff" opacity={0.45} filter={url('soft')} />
        {/* glass sheen across the crown, then the sharp catch-lights */}
        <ellipse cx={82} cy={26} rx={60} ry={23} fill={url('sheen')} opacity={0.85} />
        <ellipse cx={60} cy={33} rx={30} ry={12} fill={url('spec')} opacity={0.9} filter={url('soft')} transform="rotate(-16 60 33)" />
        <ellipse cx={51} cy={32} rx={10.5} ry={4.6} fill="#ffffff" opacity={0.95} transform="rotate(-26 51 32)" />
        <ellipse cx={129} cy={57} rx={9} ry={3.8} fill="#ffffff" opacity={0.6} transform="rotate(30 129 57)" />
        <g data-part="sweep" style={{ visibility: 'hidden' }}>
          <rect x={-90} y={-20} width={70} height={160} fill={url('sweep')} transform="skewX(-18)" />
        </g>
      </g>

      {/* fine edges: a dark hairline outside, a bright rim on the crown */}
      <path d={CLOUD_PATH} fill="none" stroke="#141c50" strokeOpacity={0.09} strokeWidth={1} />
      <path d={CLOUD_RIM} fill="none" stroke={url('rim')} strokeWidth={2.2} strokeLinecap="round" transform="translate(0 1)" />

      <g data-part="glyph">
        <g clipPath={url('above')}>{glyph('', 'var(--accent)')}</g>
        <g clipPath={url('below')}>{glyph('sl-up__glyph-white', '#ffffff')}</g>
      </g>
    </svg>
  )
}
