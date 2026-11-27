import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localJSON } from '@/services/storage'

interface WishState {
  ids: string[]
  toggle: (id: string) => boolean
  remove: (id: string) => void
}

export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => {
        const on = !get().ids.includes(id)
        set((s) => ({ ids: on ? [id, ...s.ids] : s.ids.filter((x) => x !== id) }))
        return on
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
    }),
    { name: 'rook-wishlist', version: 1, storage: localJSON },
  ),
)
