import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localJSON } from '@/services/storage'

export const useRecent = create<{ ids: string[]; push: (id: string) => void; clear: () => void }>()(
  persist(
    (set) => ({
      ids: [],
      push: (id) => set((s) => ({ ids: [id, ...s.ids.filter((x) => x !== id)].slice(0, 12) })),
      clear: () => set({ ids: [] }),
    }),
    { name: 'rook-recent', version: 1, storage: localJSON },
  ),
)
