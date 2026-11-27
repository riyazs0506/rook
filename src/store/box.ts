import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BoxShirt, BundleTier } from '@/types'
import { localJSON } from '@/services/storage'

export type BoxSlot = BoxShirt & { key: string }
const k = () => Math.random().toString(36).slice(2)

interface BoxState {
  packSize: BundleTier['size']
  slots: BoxSlot[]
  editingLineId: string | null
  setPack: (n: BundleTier['size']) => void
  add: (s: BoxShirt) => boolean
  replaceAt: (key: string, s: BoxShirt) => void
  removeAt: (key: string) => void
  load: (packSize: BundleTier['size'], shirts: BoxShirt[], editingLineId?: string | null) => void
  reset: () => void
}

export const useBox = create<BoxState>()(
  persist(
    (set, get) => ({
      packSize: 5,
      slots: [],
      editingLineId: null,
      setPack: (n) => set((s) => ({ packSize: n, slots: s.slots.slice(0, n) })),
      add: (shirt) => {
        const { slots, packSize } = get()
        if (slots.length >= packSize) return false
        set({ slots: [...slots, { ...shirt, key: k() }] })
        return true
      },
      replaceAt: (key, shirt) => set((s) => ({ slots: s.slots.map((x) => (x.key === key ? { ...shirt, key } : x)) })),
      removeAt: (key) => set((s) => ({ slots: s.slots.filter((x) => x.key !== key) })),
      load: (packSize, shirts, editingLineId = null) => set({ packSize, slots: shirts.map((s) => ({ ...s, key: k() })), editingLineId }),
      reset: () => set({ slots: [], editingLineId: null }),
    }),
    { name: 'rook-box-draft', version: 2, storage: localJSON, migrate: () => ({ packSize: 5, slots: [], editingLineId: null }) as never },
  ),
)
