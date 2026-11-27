import { CROWN, LOCKUP, WORDMARK } from './paths'

type Tone = 'ruby' | 'cream' | 'espresso'
const toneClass: Record<Tone, string> = {
  ruby: 'text-ruby',
  cream: 'text-cream',
  espresso: 'text-espresso',
}

/**
 * Official ROOK marks. Paths are lifted from the brand kit — never redrawn.
 * Kit rule: below 160px wide, drop "Heritage Wear" and use the wordmark.
 */
export function Wordmark({ tone = 'ruby', className = '', title = 'ROOK' }: { tone?: Tone; className?: string; title?: string }) {
  return (
    <svg
      viewBox={`0 0 ${WORDMARK.w} ${WORDMARK.h}`}
      className={`${toneClass[tone]} ${className}`}
      role="img"
      aria-label={title}
      preserveAspectRatio="xMidYMid meet"
    >
      <path fill="currentColor" d={WORDMARK.d} />
    </svg>
  )
}

export function Lockup({ tone = 'ruby', className = '' }: { tone?: Tone; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${LOCKUP.w} ${LOCKUP.h}`}
      className={`${toneClass[tone]} ${className}`}
      role="img"
      aria-label="ROOK Heritage Wear"
    >
      <path fill="currentColor" d={LOCKUP.mark} />
      <path fill="currentColor" d={LOCKUP.tagline} />
    </svg>
  )
}

export function Crown({ className = '', title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox={`0 0 ${CROWN.w} ${CROWN.h}`}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path fill="currentColor" d={CROWN.d} />
    </svg>
  )
}

/** Repeating crown field, as on the box tissue (kit p.12). */
export function CrownPattern({ className = '', opacity = 0.14 }: { className?: string; opacity?: number }) {
  const id = 'crown-pattern'
  const s = 0.11
  return (
    <svg className={`pointer-events-none ${className}`} aria-hidden width="100%" height="100%">
      <defs>
        <pattern id={id} width="68" height="58" patternUnits="userSpaceOnUse">
          <path transform={`translate(8 10) scale(${s})`} d={CROWN.d} fill="currentColor" fillOpacity={opacity} />
          <path transform={`translate(42 39) scale(${s})`} d={CROWN.d} fill="currentColor" fillOpacity={opacity} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}
