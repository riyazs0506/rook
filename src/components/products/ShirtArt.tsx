import { useId } from 'react'
import type { Fabric } from '@/types'
import { CROWN } from '@/components/brand/paths'

// Illustrated folded shirts — the visual placeholder for sample products until
// product photography and GLB models are uploaded through ROOK Studio.

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const isDark = (hex: string) => luminance(hex) < 0.18

export function FabricPattern({ id, fabric, scale = 1 }: { id: string; fabric: Fabric; scale?: number }) {
  const { kind, base, accent = '#000' } = fabric
  const dark = isDark(base)
  const ink = dark ? 'rgba(255,255,255,0.10)' : 'rgba(58,20,7,0.07)'
  const t = `scale(${scale})`
  switch (kind) {
    case 'stripe':
      return (
        <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width="7" height="7" fill={base} />
          <rect width="1.3" height="7" fill={accent} opacity="0.85" />
        </pattern>
      )
    case 'check':
      return (
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width="12" height="12" fill={base} />
          <rect width="6" height="12" fill={accent} opacity="0.45" />
          <rect width="12" height="6" fill={accent} opacity="0.45" />
        </pattern>
      )
    case 'dot':
      return (
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width="9" height="9" fill={base} />
          <circle cx="2.2" cy="2.2" r="1" fill={accent} />
          <circle cx="6.7" cy="6.7" r="1" fill={accent} opacity="0.8" />
        </pattern>
      )
    case 'linen':
      return (
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width="16" height="16" fill={base} />
          <path d="M0 2.5h16M0 7h16M0 11.5h16M0 14.5h16" stroke={ink} strokeWidth="0.9" />
          <path d="M3 0v16M8.5 0v16M13 0v16" stroke={ink} strokeWidth="0.7" />
          <path d="M2 5h5M9 9.5h6" stroke={dark ? 'rgba(255,255,255,0.12)' : 'rgba(58,20,7,0.10)'} strokeWidth="1.3" />
        </pattern>
      )
    case 'oxford':
      return (
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform={t}>
          <rect width="4" height="4" fill={base} />
          <path d="M0 1h4M1 0v4" stroke={ink} strokeWidth="0.8" />
        </pattern>
      )
    default:
      return (
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill={base} />
        </pattern>
      )
  }
}

export function FoldedShirt({
  fabric,
  band = true,
  className = '',
  title,
  viewBox = '0 0 240 280',
}: {
  fabric: Fabric
  band?: boolean
  className?: string
  title?: string
  viewBox?: string
}) {
  const uid = useId().replace(/:/g, '')
  const pid = `fab-${uid}`
  const dark = isDark(fabric.base)
  const seam = dark ? 'rgba(0,0,0,0.35)' : 'rgba(58,20,7,0.16)'
  const button = dark ? '#3A2416' : '#C9A77C'
  const crownScale = 22 / CROWN.w
  const bandCrown = 12 / CROWN.w
  return (
    <svg viewBox={viewBox} className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <FabricPattern id={pid} fabric={fabric} />
        <linearGradient id={`sh-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#3A1407" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={`side-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3A1407" stopOpacity="0.12" />
          <stop offset="0.12" stopColor="#3A1407" stopOpacity="0" />
          <stop offset="0.88" stopColor="#3A1407" stopOpacity="0" />
          <stop offset="1" stopColor="#3A1407" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {/* body */}
      <rect x="22" y="30" width="196" height="240" rx="12" fill={`url(#${pid})`} />
      <rect x="22" y="30" width="196" height="240" rx="12" fill={`url(#side-${uid})`} />
      <path d="M22 74 Q60 64 84 44 M218 74 Q180 64 156 44" stroke={seam} strokeWidth="1.2" fill="none" />
      {/* inner neck */}
      <path d="M84 40 Q120 26 156 40 L150 66 Q120 56 90 66 Z" fill={`url(#${pid})`} />
      <path d="M84 40 Q120 26 156 40 L150 66 Q120 56 90 66 Z" fill="#3A1407" opacity="0.18" />
      {/* neck label + size tab (kit p.10) */}
      <rect x="107" y="38" width="26" height="12" rx="1" fill={dark ? '#F4E2D4' : '#800102'} />
      <rect x="116" y="50" width="8" height="5" fill={dark ? '#F4E2D4' : '#800102'} />
      {/* placket */}
      <rect x="111" y="76" width="18" height="194" fill={`url(#${pid})`} />
      <path d="M111 76V270M129 76V270" stroke={seam} strokeWidth="1" />
      {/* collar wings */}
      <path d="M86 32 C68 38 62 52 64 64 L80 108 L119 78 Z" fill={`url(#${pid})`} stroke={seam} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M154 32 C172 38 178 52 176 64 L160 108 L121 78 Z" fill={`url(#${pid})`} stroke={seam} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M80 108 L119 78 L121 78 L160 108" stroke="#3A1407" strokeOpacity="0.12" strokeWidth="5" fill="none" />
      {/* buttons */}
      {[112, 152, 232].map((y) => (
        <g key={y}>
          <circle cx="120" cy={y} r="4.6" fill={button} />
          <circle cx="120" cy={y} r="4.6" fill="none" stroke="#3A1407" strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      ))}
      {/* crown embroidery, left chest (kit p.12): ruby on light shirts, cream on dark */}
      <path transform={`translate(146 126) scale(${crownScale})`} d={CROWN.d} fill={dark ? '#FDE7D2' : '#800102'} opacity="0.92" />
      {/* paper band */}
      {band && (
        <g>
          <rect x="22" y="186" width="196" height="18" fill="#800102" />
          {[50, 114, 178].map((x) => (
            <path key={x} transform={`translate(${x} ${191}) scale(${bandCrown})`} d={CROWN.d} fill="#FDE7D2" />
          ))}
        </g>
      )}
      <rect x="22" y="30" width="196" height="240" rx="12" fill={`url(#sh-${uid})`} />
    </svg>
  )
}

/** One layer of the tower (kit p.07): "Stack the shirts, put the crown on top." */
export function ShirtSlab({ fabric, className = '' }: { fabric: Fabric; className?: string }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 220 40" className={className} aria-hidden preserveAspectRatio="none">
      <defs>
        <FabricPattern id={`s-${uid}`} fabric={fabric} scale={0.8} />
        <linearGradient id={`sg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#3A1407" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="218" height="38" rx="9" fill={`url(#s-${uid})`} />
      <rect x="1" y="1" width="218" height="38" rx="9" fill={`url(#sg-${uid})`} />
    </svg>
  )
}

export function Swatch({ fabric, className = '' }: { fabric: Fabric; className?: string }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <FabricPattern id={`w-${uid}`} fabric={fabric} scale={0.6} />
      </defs>
      <circle cx="12" cy="12" r="11" fill={`url(#w-${uid})`} />
      <circle cx="12" cy="12" r="11" fill="none" stroke="#3A1407" strokeOpacity="0.18" />
    </svg>
  )
}

/** Back of the folded shirt: yoke seam, box pleat, curved hem fold. */
export function FoldedShirtBack({ fabric, className = '', title }: { fabric: Fabric; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, '')
  const pid = `fb-${uid}`
  const dark = isDark(fabric.base)
  const seam = dark ? 'rgba(0,0,0,0.35)' : 'rgba(58,20,7,0.16)'
  return (
    <svg viewBox="0 0 240 280" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <FabricPattern id={pid} fabric={fabric} />
        <linearGradient id={`bs-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#3A1407" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="22" y="30" width="196" height="240" rx="12" fill={`url(#${pid})`} />
      {/* collar band seen from behind */}
      <path d="M70 30 Q120 18 170 30 L170 46 Q120 36 70 46 Z" fill={`url(#${pid})`} stroke={seam} strokeWidth="1.1" />
      {/* yoke */}
      <path d="M22 84 Q120 96 218 84" stroke={seam} strokeWidth="1.3" fill="none" />
      {/* box pleat */}
      <path d="M108 90 L104 270 M132 90 L136 270" stroke={seam} strokeWidth="1" fill="none" />
      <path d="M108 90 L132 90" stroke={seam} strokeWidth="1" />
      {/* folded-in sleeves */}
      <path d="M22 120 L72 150 L72 250 L22 230" fill="#3A1407" opacity="0.06" />
      <path d="M218 120 L168 150 L168 250 L218 230" fill="#3A1407" opacity="0.06" />
      <path d="M72 150 L72 250 M168 150 L168 250" stroke={seam} strokeWidth="1" />
      <rect x="22" y="30" width="196" height="240" rx="12" fill={`url(#bs-${uid})`} />
    </svg>
  )
}

/** Three-quarter view of the folded shirt with its folded depth visible. */
export function FoldedShirtSide({ fabric, className = '', title }: { fabric: Fabric; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, '')
  const pid = `fs-${uid}`
  return (
    <svg viewBox="0 0 280 280" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <FabricPattern id={pid} fabric={fabric} />
      </defs>
      {/* folded depth */}
      <path d="M200 52 L246 40 L246 248 L200 268 Z" fill={`url(#${pid})`} />
      <path d="M200 52 L246 40 L246 248 L200 268 Z" fill="#3A1407" opacity="0.22" />
      {[70, 110, 150, 190, 230].map((y) => (
        <path key={y} d={`M200 ${y} L246 ${y - 10}`} stroke="#3A1407" strokeOpacity="0.12" strokeWidth="1" />
      ))}
      <path d="M62 40 L246 40 L200 52 L20 52 Z" fill={`url(#${pid})`} />
      <path d="M62 40 L246 40 L200 52 L20 52 Z" fill="#fff" opacity="0.18" />
      <g transform="translate(-2 22) scale(0.86 0.88)">
        <FoldedShirt fabric={fabric} />
      </g>
    </svg>
  )
}

/** Brand palette dots for "available colours". */
export function ColourDots({ fabrics, max = 5, className = '' }: { fabrics: Fabric[]; max?: number; className?: string }) {
  return (
    <span className={`flex items-center gap-1 ${className}`}>
      {fabrics.slice(0, max).map((f, i) => (
        <Swatch key={i} fabric={f} className="size-3.5" />
      ))}
      {fabrics.length > max && <span className="text-[11px] text-espresso/60">+{fabrics.length - max}</span>}
    </span>
  )
}
