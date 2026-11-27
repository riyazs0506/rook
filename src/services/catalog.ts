import type { Category, CollarSize, ColourFamily, Fit, Product, Tone } from '@/types'
import { collectionBySlug } from '@/data/collections'

export type SortKey = 'featured' | 'newest' | 'bestselling' | 'price-asc' | 'price-desc' | 'name'

export interface CatalogQuery {
  q?: string
  category?: Category
  tone?: Tone
  collection?: string
  colours?: ColourFamily[]
  sizes?: CollarSize[]
  fits?: Fit[]
  maxPrice?: number
  boxOnly?: boolean
  sort?: SortKey
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD')

export function searchProducts(products: Product[], q: string) {
  const terms = norm(q).split(/\s+/).filter(Boolean)
  if (!terms.length) return products
  return products.filter((p) => {
    const hay = norm([p.styleName, p.colourName, p.colourFamily, p.category, p.tone, p.material, p.fabric.kind, p.description].join(' '))
    return terms.every((t) => hay.includes(t))
  })
}

export function queryCatalog(products: Product[], q: CatalogQuery, priceOf: (p: Product) => number): Product[] {
  let list = products.filter((p) => p.status === 'active')
  const col = q.collection ? collectionBySlug(q.collection) : undefined
  if (col) list = list.filter(col.match)
  if (q.category) list = list.filter((p) => p.category === q.category)
  if (q.tone) list = list.filter((p) => p.tone === q.tone)
  if (q.colours?.length) list = list.filter((p) => q.colours!.includes(p.colourFamily))
  if (q.fits?.length) list = list.filter((p) => p.fits.some((f) => q.fits!.includes(f)))
  if (q.sizes?.length) list = list.filter((p) => q.sizes!.some((s) => p.fits.some((f) => (p.stock[`${s}-${f}`] ?? 0) > 0)))
  if (q.maxPrice) list = list.filter((p) => priceOf(p) <= q.maxPrice!)
  if (q.boxOnly) list = list.filter((p) => p.bundleEligible)
  if (q.q) list = searchProducts(list, q.q)
  const s = q.sort ?? 'featured'
  const by = [...list]
  if (s === 'newest') by.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (s === 'bestselling') by.sort((a, b) => (a.bestseller ?? 99) - (b.bestseller ?? 99))
  if (s === 'price-asc') by.sort((a, b) => priceOf(a) - priceOf(b))
  if (s === 'price-desc') by.sort((a, b) => priceOf(b) - priceOf(a))
  if (s === 'name') by.sort((a, b) => `${a.styleName} ${a.colourName}`.localeCompare(`${b.styleName} ${b.colourName}`))
  if (s === 'featured') by.sort((a, b) => (a.bestseller ?? 50) - (b.bestseller ?? 50) || b.createdAt.localeCompare(a.createdAt))
  return by
}

export const stockOf = (p: Product, size: CollarSize, fit: Fit) => p.stock[`${size}-${fit}`] ?? 0
export const totalStock = (p: Product) => Object.values(p.stock).reduce((a, b) => a + b, 0)
export const siblingsOf = (p: Product, all: Product[]) => all.filter((x) => x.styleId === p.styleId && x.status === 'active')
