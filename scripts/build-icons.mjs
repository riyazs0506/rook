// Generates PWA / favicon icons from the official ROOK crown path.
// Run: node scripts/build-icons.mjs
import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const paths = readFileSync(resolve(root, 'src/components/brand/paths.ts'), 'utf8')
const crown = /CROWN = \{ w: ([\d.]+), h: ([\d.]+), d: "([^"]+)"/.exec(paths)
const [cw, ch, cd] = [Number(crown[1]), Number(crown[2]), crown[3]]
const word = /WORDMARK = \{ w: ([\d.]+), h: ([\d.]+), d: "([^"]+)"/.exec(paths)
const [ww, wh, wd] = [Number(word[1]), Number(word[2]), word[3]]

const out = resolve(root, 'public/icons')
mkdirSync(out, { recursive: true })

function svg(size, { pad = 0.2, radius = 0.22, bg = '#800102', fg = '#FDE7D2', transparent = false, mark = 'crown' } = {}) {
  const inner = size * (1 - pad * 2)
  const [w, h, d] = mark === 'crown' ? [cw, ch, cd] : [ww, wh, wd]
  const s = inner / w
  const x = (size - w * s) / 2
  const y = (size - h * s) / 2
  const r = size * radius
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
${transparent ? '' : `<rect width="${size}" height="${size}" rx="${r}" fill="${bg}"/>`}
<path transform="translate(${x} ${y}) scale(${s})" d="${d}" fill="${fg}"/></svg>`
}

const jobs = [
  ['icon-192.png', 192, { pad: 0.2 }],
  ['icon-512.png', 512, { pad: 0.2 }],
  ['maskable-512.png', 512, { pad: 0.28, radius: 0 }],
  ['maskable-192.png', 192, { pad: 0.28, radius: 0 }],
  ['apple-touch-icon.png', 180, { pad: 0.2, radius: 0 }],
  ['favicon-32.png', 32, { pad: 0.12, radius: 0.2 }],
  ['favicon-16.png', 16, { pad: 0.1, radius: 0.18 }],
  ['badge-72.png', 72, { pad: 0.12, transparent: true, fg: '#FFFFFF' }],
  ['wordmark-512.png', 512, { pad: 0.12, mark: 'word' }],
]
for (const [name, size, opts] of jobs) {
  await sharp(Buffer.from(svg(size, opts))).png().toFile(resolve(out, name))
  console.log('icon', name)
}
writeFileSync(resolve(root, 'public/favicon.svg'), svg(64, { pad: 0.14, radius: 0.2 }))

// Open Graph share image 1200×630: ruby field, cream lockup-style wordmark + tagline.
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#800102"/>
<path transform="translate(${(1200 - ww * 0.9) / 2} 170) scale(0.9)" d="${wd}" fill="#FDE7D2"/>
<text x="600" y="460" text-anchor="middle" font-family="Montserrat, Helvetica, Arial" font-size="44" font-weight="600" fill="#FDE7D2">A shirt for every day.</text>
<text x="600" y="520" text-anchor="middle" font-family="Montserrat, Helvetica, Arial" font-size="24" fill="#FDE7D2" fill-opacity="0.75">Straight from the maker, at maker’s price.</text></svg>`
await sharp(Buffer.from(og)).jpeg({ quality: 86 }).toFile(resolve(root, 'public/images/og-image.jpg'))
console.log('og image')
