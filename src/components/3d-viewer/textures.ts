// Procedural textures for the 3D shirt — drawn on canvases at runtime, so the
// whole look (pattern, weave relief, stitches, label) comes with no image downloads.
import * as THREE from 'three'
import { WORDMARK } from '@/components/brand/paths'
import type { Pattern, ShirtDesign, Weave } from './design'
import { luminance } from './design'

const cache = new Map<string, THREE.Texture>()
const memo = <T extends THREE.Texture>(key: string, make: () => T): T => {
  const hit = cache.get(key)
  if (hit) return hit as T
  const t = make()
  cache.set(key, t)
  return t
}

function canvas(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}
function rand(seed: number) {
  let s = seed >>> 0
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296
}
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))))
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`
}
export { shade }

/** Colour map: one tile = 4.8 cm of fabric (matches the model's UVs). */
export function fabricMap(weave: Weave, pattern: Pattern, base: string, accent: string) {
  return memo(`map|${weave}|${pattern}|${base}|${accent}`, () => {
    const S = 512
    const [c, g] = canvas(S)
    const r = rand(base.length * 97 + S)
    g.fillStyle = base
    g.fillRect(0, 0, S, S)
    const dark = luminance(base) < 0.18
    // yarn variation per weave
    if (weave === 'linen') {
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = r() > 0.5 ? (dark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.22)') : 'rgba(58,20,7,0.07)'
        const h = r() > 0.5
        g.fillRect(r() * S, r() * S, h ? 8 + r() * 60 : 1.2, h ? 1.2 : 8 + r() * 60)
      }
    } else if (weave === 'chambray') {
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() > 0.55 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.06)'
        g.fillRect(r() * S, r() * S, 1 + r() * 3, 1)
      }
    } else if (weave === 'oxford') {
      for (let y = 0; y < S; y += 2) for (let x = (y / 2) % 2 ? 0 : 2; x < S; x += 4) {
        g.fillStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.28)'
        g.fillRect(x, y, 2, 1)
      }
    } else {
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(58,20,7,0.035)'
        g.fillRect(r() * S, r() * S, 1, 1)
      }
    }
    g.fillStyle = accent
    switch (pattern) {
      case 'pinstripe':
        for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 3, S)
        break
      case 'stripe':
        for (let x = 0; x < S; x += 128) g.fillRect(x, 0, 52, S)
        break
      case 'gingham':
        g.globalAlpha = 0.42
        for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 32, S)
        for (let y = 0; y < S; y += 64) g.fillRect(0, y, S, 32)
        g.globalAlpha = 1
        break
      case 'windowpane':
        for (let x = 0; x < S; x += 256) g.fillRect(x, 0, 5, S)
        for (let y = 0; y < S; y += 256) g.fillRect(0, y, S, 5)
        break
      case 'dot':
        for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < S; x += 32) {
          g.beginPath()
          g.arc(x + 8, y + 8, 3.6, 0, Math.PI * 2)
          g.fill()
        }
        break
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
}

/** Weave relief → tangent-space normal map (Sobel over a height field). */
export function weaveNormal(weave: Weave) {
  return memo(`normal|${weave}`, () => {
    const S = 256
    const h = new Float32Array(S * S)
    const r = rand(weave.length * 31)
    const at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)]
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0
      if (weave === 'oxford') {
        const cx = Math.floor(x / 8), cy = Math.floor(y / 8)
        const warp = (cx + cy) % 2 === 0
        const lx = (x % 8) / 8, ly = (y % 8) / 8
        v = warp ? Math.sin(lx * Math.PI) * 0.9 : Math.sin(ly * Math.PI) * 0.9
      } else if (weave === 'twill') {
        v = 0.5 + 0.5 * Math.sin(((x + y) / 6) * Math.PI)
      } else if (weave === 'linen' || weave === 'chambray') {
        const lx = (x % 4) / 4, ly = (y % 4) / 4
        v = (Math.sin(lx * Math.PI) + Math.sin(ly * Math.PI)) * 0.4
      } else {
        const lx = (x % 4) / 4, ly = (y % 4) / 4
        v = ((x >> 2) + (y >> 2)) % 2 ? Math.sin(lx * Math.PI) * 0.6 : Math.sin(ly * Math.PI) * 0.6
      }
      h[y * S + x] = v
    }
    if (weave === 'linen' || weave === 'chambray') {
      for (let i = 0; i < (weave === 'linen' ? 220 : 90); i++) {
        const horiz = r() > 0.5, x0 = Math.floor(r() * S), y0 = Math.floor(r() * S), len = 10 + Math.floor(r() * 50)
        for (let k = 0; k < len; k++) {
          const x = horiz ? x0 + k : x0, y = horiz ? y0 : y0 + k
          for (const d of [-1, 0, 1]) h[((y + (horiz ? d : 0) + S) % S) * S + ((x + (horiz ? 0 : d) + S) % S)] += d === 0 ? 0.8 : 0.4
        }
      }
    }
    const [c, g] = canvas(S)
    const img = g.createImageData(S, S)
    const strength = 2.2
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const n = new THREE.Vector3(-dx, -dy, 1).normalize()
      const i = (y * S + x) * 4
      img.data[i] = (n.x * 0.5 + 0.5) * 255
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.NoColorSpace
    t.repeat.set(6, 6)
    t.anisotropy = 8
    return t
  })
}

/** Dash pattern for topstitching (UV.x runs along the seam, 1 unit = one stitch). */
export function stitchAlpha() {
  return memo('stitch', () => {
    const [c, g] = canvas(64, 4)
    g.fillStyle = '#000'
    g.fillRect(0, 0, 64, 4)
    g.fillStyle = '#fff'
    g.fillRect(6, 0, 40, 4)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  })
}

/** Satin-stitch relief for embroidery. */
export function satinNormal() {
  return memo('satin', () => {
    const S = 64
    const [c, g] = canvas(S)
    const img = g.createImageData(S, S)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.cos(((x + y) / 4) * Math.PI) * 0.6
      const n = new THREE.Vector3(d * 0.7, d * 0.7, 1).normalize()
      const i = (y * S + x) * 4
      img.data[i] = (n.x * 0.5 + 0.5) * 255
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(0.25, 0.25)
    return t
  })
}

/** Woven neck label with the official wordmark. */
export function labelMap(style: ShirtDesign['label']) {
  return memo(`label|${style}`, () => {
    const [c, g] = canvas(512, 216)
    const bg = style === 'ruby' ? '#800102' : '#F4E2D4'
    const fg = style === 'ruby' ? '#FDE7D2' : '#3A1407'
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 216)
    for (let y = 0; y < 216; y += 3) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, y, 512, 1) } // woven ribs
    g.strokeStyle = fg
    g.globalAlpha = 0.35
    g.setLineDash([6, 5])
    g.strokeRect(12, 12, 488, 192)
    g.globalAlpha = 1
    g.setLineDash([])
    const s = 300 / WORDMARK.w
    g.save()
    g.translate((512 - WORDMARK.w * s) / 2, 40)
    g.scale(s, s)
    g.fillStyle = fg
    g.fill(new Path2D(WORDMARK.d))
    g.restore()
    g.fillStyle = fg
    g.font = '600 22px Montserrat, sans-serif'
    g.textAlign = 'center'
    ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '9px'
    g.fillText('HERITAGE WEAR', 260, 178)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
}

export function sizeTabMap(style: ShirtDesign['label'], size = '40') {
  return memo(`tab|${style}|${size}`, () => {
    const [c, g] = canvas(128, 110)
    g.fillStyle = style === 'ruby' ? '#800102' : '#F4E2D4'
    g.fillRect(0, 0, 128, 110)
    g.fillStyle = style === 'ruby' ? '#FDE7D2' : '#3A1407'
    g.font = '700 58px Montserrat, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(size, 64, 58)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  })
}

/** Monogram initials as an embroidery decal. */
export function monogramMap(text: string, colour: string) {
  return memo(`mono|${text}|${colour}`, () => {
    const [c, g] = canvas(512, 256)
    g.clearRect(0, 0, 512, 256)
    g.fillStyle = colour
    g.font = '700 150px Montserrat, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '14px'
    g.shadowColor = 'rgba(0,0,0,0.35)'
    g.shadowBlur = 2
    g.shadowOffsetY = 2
    g.fillText(text.toUpperCase(), 262, 134)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
}
