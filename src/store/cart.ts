import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BoxShirt, BundleTier, CartLine, CollarSize, DeliveryOption, Fit } from '@/types'
import { uid } from '@/utils/format'
import { localJSON } from '@/services/storage'

interface CartState {
  lines: CartLine[]
  coupon: string | null
  delivery: DeliveryOption['id']
  drawerOpen: boolean
  addSingle: (productId: string, size: CollarSize, fit: Fit, qty?: number) => void
  addBox: (packSize: BundleTier['size'], shirts: BoxShirt[]) => void
  replaceBox: (lineId: string, shirts: BoxShirt[], packSize: BundleTier['size']) => void
  updateSingle: (lineId: string, patch: Partial<{ size: CollarSize; fit: Fit; qty: number }>) => void
  setQty: (lineId: string, qty: number) => void
  remove: (lineId: string) => void
  clear: () => void
  setCoupon: (c: string | null) => void
  setDelivery: (d: DeliveryOption['id']) => void
  openDrawer: (o: boolean) => void
}

// The cart stores references only — never prices. Totals come from services/pricing.
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      coupon: null,
      delivery: 'standard',
      drawerOpen: false,
      addSingle: (productId, size, fit, qty = 1) =>
        set((s) => {
          const hit = s.lines.find((l) => l.kind === 'single' && l.productId === productId && l.size === size && l.fit === fit)
          if (hit) return { lines: s.lines.map((l) => (l === hit ? { ...hit, qty: Math.min(10, hit.qty + qty) } : l)) }
          return { lines: [...s.lines, { lineId: uid(), kind: 'single', productId, size, fit, qty }] }
        }),
      addBox: (packSize, shirts) => set((s) => ({ lines: [...s.lines, { lineId: uid(), kind: 'box', packSize, shirts, qty: 1 }] })),
      replaceBox: (lineId, shirts, packSize) =>
        set((s) => ({ lines: s.lines.map((l) => (l.lineId === lineId && l.kind === 'box' ? { ...l, shirts, packSize } : l)) })),
      updateSingle: (lineId, patch) =>
        set((s) => {
          const lines = s.lines.map((l) => (l.lineId === lineId && l.kind === 'single' ? { ...l, ...patch, qty: Math.max(1, Math.min(10, patch.qty ?? l.qty)) } : l))
          // merge duplicates created by a size/fit edit
          const merged: CartLine[] = []
          for (const l of lines) {
            const dup = l.kind === 'single' && merged.find((m) => m.kind === 'single' && m.productId === l.productId && m.size === l.size && m.fit === l.fit)
            if (dup && dup.kind === 'single' && l.kind === 'single') dup.qty = Math.min(10, dup.qty + l.qty)
            else merged.push({ ...l })
          }
          return { lines: merged }
        }),
      setQty: (lineId, qty) => set((s) => ({ lines: s.lines.map((l) => (l.lineId === lineId ? { ...l, qty: Math.max(1, Math.min(10, qty)) } : l)) })),
      remove: (lineId) => set((s) => ({ lines: s.lines.filter((l) => l.lineId !== lineId) })),
      clear: () => set({ lines: [], coupon: null }),
      setCoupon: (coupon) => set({ coupon }),
      setDelivery: (delivery) => set({ delivery }),
      openDrawer: (drawerOpen) => set({ drawerOpen }),
    }),
    { name: 'rook-cart', version: 2, storage: localJSON, partialize: ({ drawerOpen: _d, ...rest }) => rest, migrate: () => ({ lines: [], coupon: null, delivery: 'standard' }) as never },
  ),
)

export const cartCount = (lines: CartLine[]) => lines.reduce((a, l) => a + (l.kind === 'single' ? l.qty : l.shirts.length * l.qty), 0)
