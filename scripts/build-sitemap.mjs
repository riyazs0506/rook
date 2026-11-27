// Writes public/sitemap.xml from the route list and the sample catalogue.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN = process.env.SITE_ORIGIN || 'https://www.yourrookdomain.com'
const products = [...readFileSync(resolve(root, 'src/data/products.ts'), 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1])
const collections = ['formal', 'casual', 'printed', 'white', 'everyday', 'new-arrivals']
const pages = ['/', '/shop', '/shop/formal', '/shop/casual', '/shop/printed', '/shop/white', '/collections', '/rook-box', '/our-story', '/faq', '/contact', '/shipping-policy', '/return-policy', '/privacy-policy', '/terms']
const urls = [...pages, ...collections.map((c) => `/collections/${c}`), ...products.map((s) => `/product/${s}`)]
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${ORIGIN}${u}</loc><changefreq>${u.startsWith('/product/') ? 'weekly' : 'monthly'}</changefreq></url>`).join('\n')}
</urlset>
`
writeFileSync(resolve(root, 'public/sitemap.xml'), xml)
console.log(`sitemap: ${urls.length} urls`)
