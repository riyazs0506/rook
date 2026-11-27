// ROOK Studio demo state: the catalogue, prices, coupons, homepage content and
// settings the storefront reads from. Seeded from src/data; admin edits are kept
// in this browser's IndexedDB so they survive refreshes (demo only).
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CollectionSlug, Coupon, PricingConfig, Product } from '@/types'
import { PRODUCTS } from '@/data/products'
import { COUPONS, PRICING } from '@/data/pricing'
import { idbJSON } from '@/services/storage'
import { uid } from '@/utils/format'

export interface Banner {
  id: string
  title: string
  body: string
  cta: string
  link: string
  active: boolean
}

export interface SiteContent {
  announcement: string
  hero: { eyebrow: string; title: string; body: string }
  brandStory: { title: string; body: string }
  featuredCollections: CollectionSlug[]
  highlights: string[] // product ids
  banners: Banner[]
}

export interface StudioSettings {
  introEnabled: boolean
  introFrequency: 'session' | 'day' | 'always'
  storeName: string
  supportEmail: string
  supportPhone: string
  studioDensity: 'comfortable' | 'compact'
  studioSurface: 'linen' | 'cream'
  lowStockThreshold: number
}

export interface Campaign {
  id: string
  name: string
  channel: 'email' | 'push' | 'banner'
  subject: string
  body: string
  status: 'draft' | 'scheduled' | 'sent'
  createdAt: string
}

export interface AuditEntry {
  id: string
  at: string
  action: string
  detail: string
}

export interface NotificationRule {
  key: string
  label: string
  email: boolean
  push: boolean
  inApp: boolean
  required?: boolean
}

interface StudioState {
  hydrated: boolean
  products: Product[]
  pricing: PricingConfig
  coupons: Coupon[]
  content: SiteContent
  settings: StudioSettings
  campaigns: Campaign[]
  rules: NotificationRule[]
  audit: AuditEntry[]
  upsertProduct: (p: Product) => void
  deleteProduct: (id: string) => void
  setStock: (id: string, key: string, n: number) => void
  setPricing: (p: PricingConfig) => void
  upsertCoupon: (c: Coupon) => void
  deleteCoupon: (code: string) => void
  setContent: (c: Partial<SiteContent>) => void
  setSettings: (s: Partial<StudioSettings>) => void
  upsertCampaign: (c: Campaign) => void
  setRule: (key: string, patch: Partial<NotificationRule>) => void
  log: (action: string, detail: string) => void
  resetCatalog: () => void
}

const DEFAULT_CONTENT: SiteContent = {
  announcement: 'Build a box of 10 — every shirt works out to ₹499.',
  hero: {
    eyebrow: 'Formal & casual shirts',
    title: 'A shirt for every day.',
    body: 'Everyday formal and casual shirts made for your routine. Shop individually or build your own Rook Box.',
  },
  brandStory: {
    title: 'Straight from the maker, at maker’s price.',
    body: 'We make our shirts in Tamilnadu and sell them to you directly. No middlemen in between — so the price stays the maker’s, and the quality stays ours.',
  },
  featuredCollections: ['formal', 'casual', 'printed', 'white', 'everyday', 'new-arrivals'],
  highlights: ['p_001', 'p_009', 'p_014', 'p_006'],
  banners: [
    { id: 'b1', title: 'The Rook Box', body: 'Mix any 3, 5, 7 or 10 shirts — each in its own size.', cta: 'Build your box', link: '/rook-box', active: true },
    { id: 'b2', title: 'New: Campus Check', body: 'Forest and ruby gingham for college days.', cta: 'See new arrivals', link: '/collections/new-arrivals', active: true },
  ],
}

const DEFAULT_SETTINGS: StudioSettings = {
  introEnabled: true,
  introFrequency: 'session',
  storeName: 'ROOK Heritage Wear',
  supportEmail: 'support@yourrookdomain.com',
  supportPhone: '+91 00000 00000',
  studioDensity: 'comfortable',
  studioSurface: 'linen',
  lowStockThreshold: 3,
}

const DEFAULT_RULES: NotificationRule[] = [
  { key: 'welcome', label: 'Welcome / registration', email: true, push: false, inApp: true, required: true },
  { key: 'order_confirmed', label: 'Order confirmed', email: true, push: true, inApp: true, required: true },
  { key: 'payment_success', label: 'Payment successful', email: true, push: true, inApp: true, required: true },
  { key: 'payment_failed', label: 'Payment failed', email: true, push: true, inApp: true, required: true },
  { key: 'order_processing', label: 'Order processing', email: true, push: false, inApp: true },
  { key: 'order_dispatched', label: 'Order dispatched', email: true, push: true, inApp: true },
  { key: 'out_for_delivery', label: 'Out for delivery', email: false, push: true, inApp: true },
  { key: 'order_delivered', label: 'Order delivered', email: true, push: true, inApp: true },
  { key: 'order_cancelled', label: 'Order cancelled', email: true, push: true, inApp: true, required: true },
  { key: 'new_collection', label: 'New collection', email: true, push: true, inApp: true },
  { key: 'wishlist_low_stock', label: 'Wishlist low stock', email: false, push: true, inApp: true },
]

const seed = () => ({
  products: structuredClone(PRODUCTS),
  pricing: structuredClone(PRICING),
  coupons: structuredClone(COUPONS),
  content: structuredClone(DEFAULT_CONTENT),
  settings: { ...DEFAULT_SETTINGS },
  campaigns: [
    { id: 'cp1', name: 'Campus Check launch', channel: 'email' as const, subject: 'New: Campus Check in forest green', body: 'Fresh gingham for college days.', status: 'sent' as const, createdAt: '2026-11-17T10:00:00.000Z' },
    { id: 'cp2', name: 'Box of 10 reminder', channel: 'push' as const, subject: 'Two weeks of shirts at ₹499 each', body: 'Build a box of 10 today.', status: 'scheduled' as const, createdAt: '2026-11-25T10:00:00.000Z' },
  ],
  rules: DEFAULT_RULES,
  audit: [{ id: 'a0', at: '2026-11-26T03:00:00.000Z', action: 'Seed', detail: 'Demo catalogue loaded from sample data' }],
})

export const useStudio = create<StudioState>()(
  persist(
    (set) => {
      const log = (action: string, detail: string) =>
        set((s) => ({ audit: [{ id: uid(), at: new Date().toISOString(), action, detail }, ...s.audit].slice(0, 150) }))
      return {
        hydrated: false,
        ...seed(),
        upsertProduct: (p) => {
          set((s) => ({ products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products] }))
          log('Product saved', `${p.styleName} · ${p.colourName}`)
        },
        deleteProduct: (id) => {
          set((s) => ({ products: s.products.filter((x) => x.id !== id) }))
          log('Product deleted', id)
        },
        setStock: (id, key, n) =>
          set((s) => ({ products: s.products.map((p) => (p.id === id ? { ...p, stock: { ...p.stock, [key]: Math.max(0, Math.floor(n)) } } : p)) })),
        setPricing: (pricing) => {
          set({ pricing })
          log('Pricing updated', `Single ₹${pricing.single} · ${pricing.tiers.map((t) => `${t.size}=₹${t.price}`).join(', ')}`)
        },
        upsertCoupon: (c) => {
          set((s) => ({ coupons: s.coupons.some((x) => x.code === c.code) ? s.coupons.map((x) => (x.code === c.code ? c : x)) : [...s.coupons, c] }))
          log('Coupon saved', c.code)
        },
        deleteCoupon: (code) => {
          set((s) => ({ coupons: s.coupons.filter((x) => x.code !== code) }))
          log('Coupon deleted', code)
        },
        setContent: (c) => {
          set((s) => ({ content: { ...s.content, ...c } }))
          log('Content updated', Object.keys(c).join(', '))
        },
        setSettings: (st) => {
          set((s) => ({ settings: { ...s.settings, ...st } }))
          log('Settings updated', Object.keys(st).join(', '))
        },
        upsertCampaign: (c) => {
          set((s) => ({ campaigns: s.campaigns.some((x) => x.id === c.id) ? s.campaigns.map((x) => (x.id === c.id ? c : x)) : [c, ...s.campaigns] }))
          log('Campaign saved', c.name)
        },
        setRule: (key, patch) => set((s) => ({ rules: s.rules.map((r) => (r.key === key ? { ...r, ...patch } : r)) })),
        log,
        resetCatalog: () => {
          set(seed())
          log('Reset', 'Studio data restored to the sample defaults')
        },
      }
    },
    {
      name: 'rook-studio',
      version: 1,
      storage: idbJSON,
      partialize: ({ hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => useStudio.setState({ hydrated: true }),
    },
  ),
)

// Make sure the flag flips even when there is nothing stored yet.
if (typeof window !== 'undefined') useStudio.persist.onFinishHydration(() => useStudio.setState({ hydrated: true }))

export const activeProducts = (ps: Product[]) => ps.filter((p) => p.status === 'active')
export const priceOf = (p: Product, pricing: PricingConfig) => p.price ?? pricing.single
