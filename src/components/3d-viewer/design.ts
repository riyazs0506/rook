import type { Fabric, Product } from '@/types'

export type Weave = 'poplin' | 'oxford' | 'linen' | 'twill' | 'chambray'
export type Pattern = 'solid' | 'stripe' | 'pinstripe' | 'gingham' | 'windowpane' | 'dot'
export type Collar = 'classic' | 'spread' | 'buttondown' | 'mandarin'
export type ButtonStyle = 'wood' | 'pearl' | 'horn' | 'ruby'
export type Thread = 'ruby' | 'cream' | 'gold' | 'espresso'

export interface ShirtDesign {
  weave: Weave
  pattern: Pattern
  base: string
  accent: string
  collar: Collar
  sleeves: 'long' | 'short'
  pocket: boolean
  fit: 'regular' | 'slim'
  buttons: ButtonStyle
  stitch: 'tonal' | 'ruby' | 'cream'
  embroidery: 'off' | Thread
  label: 'ruby' | 'linen'
  monogram: { text: string; place: 'off' | 'chest' | 'cuff'; colour: Thread }
}

export const DEFAULT_DESIGN: ShirtDesign = {
  weave: 'oxford',
  pattern: 'solid',
  base: '#A9C1DD',
  accent: '#7E9CC4',
  collar: 'classic',
  sleeves: 'long',
  pocket: true,
  fit: 'regular',
  buttons: 'wood',
  stitch: 'tonal',
  embroidery: 'ruby',
  label: 'ruby',
  monogram: { text: '', place: 'off', colour: 'ruby' },
}

export const WEAVES: { id: Weave; label: string; note: string }[] = [
  { id: 'poplin', label: 'Poplin', note: 'Smooth and crisp — the office classic' },
  { id: 'oxford', label: 'Oxford', note: 'Soft basket weave, everyday durable' },
  { id: 'twill', label: 'Twill', note: 'Diagonal sheen, drapes beautifully' },
  { id: 'linen', label: 'Linen', note: 'Breathable slub texture for warm days' },
  { id: 'chambray', label: 'Chambray', note: 'Heathered, relaxed weekend feel' },
]
export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'pinstripe', label: 'Pinstripe' },
  { id: 'stripe', label: 'Bengal stripe' },
  { id: 'gingham', label: 'Gingham' },
  { id: 'windowpane', label: 'Windowpane' },
  { id: 'dot', label: 'Micro-dot' },
]
export const COLLARS: { id: Collar; label: string; note: string }[] = [
  { id: 'classic', label: 'Classic', note: 'Point collar — works with or without a tie' },
  { id: 'spread', label: 'Spread', note: 'Wider points for a sharper, modern look' },
  { id: 'buttondown', label: 'Button-down', note: 'Points buttoned to the shirt — relaxed' },
  { id: 'mandarin', label: 'Mandarin', note: 'Band collar, no points — heritage style' },
]
export const BUTTONS: { id: ButtonStyle; label: string; color: string }[] = [
  { id: 'wood', label: 'Wood', color: '#A97C50' },
  { id: 'pearl', label: 'Pearl', color: '#F1ECE2' },
  { id: 'horn', label: 'Horn', color: '#3B2A20' },
  { id: 'ruby', label: 'Ruby', color: '#800102' },
]
export const THREADS: { id: Thread; label: string; color: string }[] = [
  { id: 'ruby', label: 'Ruby', color: '#800102' },
  { id: 'cream', label: 'Cream', color: '#FDE7D2' },
  { id: 'gold', label: 'Gold', color: '#C9A24B' },
  { id: 'espresso', label: 'Espresso', color: '#3A1407' },
]
export const threadColor = (t: Thread) => THREADS.find((x) => x.id === t)!.color

export const GROUND_COLOURS = [
  ['White', '#F7F4EE'], ['Ivory', '#FBF7EF'], ['Sky', '#A9C1DD'], ['Powder', '#C9D7E8'], ['Blush', '#E6C3BE'], ['Sand', '#D6BF9C'],
  ['Stone', '#BDB8B1'], ['Sage', '#A9B49A'], ['Olive', '#7F7F58'], ['Indigo', '#5D7196'], ['Navy', '#2C3550'], ['Cocoa', '#6E4128'],
  ['Ruby', '#800102'], ['Espresso', '#3A1407'],
] as const
export const ACCENT_COLOURS = [['Blue', '#7E9CC4'], ['Ruby', '#9A2A26'], ['Forest', '#6E8A6A'], ['Cocoa', '#8C5A3C'], ['Navy', '#2C3550'], ['Cream', '#E8DCC8']] as const

/** Map a catalogue product's fabric onto a design. */
export function designFromFabric(f: Fabric, extra: Partial<ShirtDesign> = {}): ShirtDesign {
  const weave: Weave = f.kind === 'linen' ? 'linen' : f.kind === 'oxford' ? 'oxford' : 'poplin'
  const pattern: Pattern = f.kind === 'stripe' ? 'pinstripe' : f.kind === 'check' ? 'gingham' : f.kind === 'dot' ? 'dot' : 'solid'
  const dark = luminance(f.base) < 0.18
  return {
    ...DEFAULT_DESIGN,
    weave,
    pattern,
    base: f.base,
    accent: f.accent ?? DEFAULT_DESIGN.accent,
    embroidery: dark ? 'cream' : 'ruby',
    label: dark ? 'linen' : 'ruby',
    buttons: dark ? 'horn' : 'wood',
    ...extra,
  }
}

export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export const colourDistance = (a: string, b: string) => {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b)
  const rm = (r1 + r2) / 2
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2)
}

/** The ROOK catalogue shirts closest to a design (colour, pattern, weave). */
export function closestProducts(d: ShirtDesign, products: Product[], n = 3) {
  const kindFor: Record<Pattern, Fabric['kind'][]> = { solid: ['solid', 'oxford', 'linen'], pinstripe: ['stripe'], stripe: ['stripe'], gingham: ['check'], windowpane: ['check'], dot: ['dot'] }
  return products
    .filter((p) => p.status === 'active')
    .map((p) => {
      let score = colourDistance(d.base, p.fabric.base)
      if (!kindFor[d.pattern].includes(p.fabric.kind)) score += 220
      if (d.pattern !== 'solid' && p.fabric.accent) score += colourDistance(d.accent, p.fabric.accent) * 0.5
      if ((d.weave === 'linen') !== (p.fabric.kind === 'linen')) score += 60
      return { p, score }
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((x) => x.p)
}

/** Compact, URL-safe encoding for sharing a design. */
export const encodeDesign = (d: ShirtDesign) => btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export function decodeDesign(s: string): ShirtDesign | null {
  try {
    const json = decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))
    const d = JSON.parse(json)
    return { ...DEFAULT_DESIGN, ...d, monogram: { ...DEFAULT_DESIGN.monogram, ...(d.monogram ?? {}) } }
  } catch {
    return null
  }
}
