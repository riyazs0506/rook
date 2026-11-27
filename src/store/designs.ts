import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ShirtDesign } from '@/components/3d-viewer/design'
import { localJSON } from '@/services/storage'
import { uid } from '@/utils/format'

export interface SavedDesign {
  id: string
  name: string
  design: ShirtDesign
  thumb?: string // small PNG data URL
  createdAt: string
}

interface DesignState {
  saved: SavedDesign[]
  save: (name: string, design: ShirtDesign, thumb?: string) => string
  rename: (id: string, name: string) => void
  remove: (id: string) => void
}

export const useDesigns = create<DesignState>()(
  persist(
    (set) => ({
      saved: [],
      save: (name, design, thumb) => {
        const id = uid()
        set((s) => ({ saved: [{ id, name, design, thumb, createdAt: new Date().toISOString() }, ...s.saved].slice(0, 24) }))
        return id
      },
      rename: (id, name) => set((s) => ({ saved: s.saved.map((d) => (d.id === id ? { ...d, name } : d)) })),
      remove: (id) => set((s) => ({ saved: s.saved.filter((d) => d.id !== id) })),
    }),
    { name: 'rook-designs', version: 1, storage: localJSON },
  ),
)
