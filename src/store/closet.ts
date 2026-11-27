import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { BoxShirt, BundleTier, ClosetCollection, CollarSize, SavedBox, WeekPlan, Weekday } from '@/types'
import { localJSON } from '@/services/storage'
import { uid } from '@/utils/format'

export const WEEKDAYS: { key: Weekday; label: string; short: string }[] = [
  { key: 'mon', label: 'Monday', short: 'Mon' },
  { key: 'tue', label: 'Tuesday', short: 'Tue' },
  { key: 'wed', label: 'Wednesday', short: 'Wed' },
  { key: 'thu', label: 'Thursday', short: 'Thu' },
  { key: 'fri', label: 'Friday', short: 'Fri' },
  { key: 'sat', label: 'Saturday', short: 'Sat' },
  { key: 'sun', label: 'Sunday', short: 'Sun' },
]
const emptyWeek = (): Record<Weekday, string | null> => ({ mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null })

interface ClosetState {
  manual: { productId: string; size?: CollarSize; note?: string; addedAt: string }[]
  favourites: string[]
  collections: ClosetCollection[]
  week: Record<Weekday, string | null>
  plans: WeekPlan[]
  savedBoxes: SavedBox[]
  addManual: (productId: string, size?: CollarSize, note?: string) => void
  removeManual: (productId: string) => void
  toggleFavourite: (productId: string) => void
  createCollection: (name: string, productIds?: string[]) => string
  renameCollection: (id: string, name: string) => void
  deleteCollection: (id: string) => void
  toggleInCollection: (id: string, productId: string) => void
  assign: (day: Weekday, productId: string | null) => void
  clearWeek: () => void
  savePlan: (name: string) => void
  loadPlan: (id: string) => void
  deletePlan: (id: string) => void
  saveBox: (name: string, packSize: BundleTier['size'], shirts: BoxShirt[]) => void
  deleteBox: (id: string) => void
}

const now = () => new Date().toISOString()

export const useCloset = create<ClosetState>()(
  persist(
    (set, get) => ({
      manual: [],
      favourites: [],
      collections: [
        { id: 'c-office', name: 'Office Collection', productIds: [], createdAt: now() },
        { id: 'c-college', name: 'College Collection', productIds: [], createdAt: now() },
        { id: 'c-weekend', name: 'Weekend Collection', productIds: [], createdAt: now() },
        { id: 'c-whites', name: 'Favourite Whites', productIds: [], createdAt: now() },
      ],
      week: emptyWeek(),
      plans: [],
      savedBoxes: [],
      addManual: (productId, size, note) =>
        set((s) => (s.manual.some((m) => m.productId === productId) ? s : { manual: [{ productId, size, note, addedAt: now() }, ...s.manual] })),
      removeManual: (productId) => set((s) => ({ manual: s.manual.filter((m) => m.productId !== productId) })),
      toggleFavourite: (productId) =>
        set((s) => ({ favourites: s.favourites.includes(productId) ? s.favourites.filter((x) => x !== productId) : [productId, ...s.favourites] })),
      createCollection: (name, productIds = []) => {
        const id = uid()
        set((s) => ({ collections: [...s.collections, { id, name, productIds, createdAt: now() }] }))
        return id
      },
      renameCollection: (id, name) => set((s) => ({ collections: s.collections.map((c) => (c.id === id ? { ...c, name } : c)) })),
      deleteCollection: (id) => set((s) => ({ collections: s.collections.filter((c) => c.id !== id) })),
      toggleInCollection: (id, productId) =>
        set((s) => ({
          collections: s.collections.map((c) =>
            c.id === id ? { ...c, productIds: c.productIds.includes(productId) ? c.productIds.filter((x) => x !== productId) : [...c.productIds, productId] } : c,
          ),
        })),
      assign: (day, productId) => set((s) => ({ week: { ...s.week, [day]: productId } })),
      clearWeek: () => set({ week: emptyWeek() }),
      savePlan: (name) => set((s) => ({ plans: [{ id: uid(), name, days: { ...s.week }, savedAt: now() }, ...s.plans] })),
      loadPlan: (id) => {
        const p = get().plans.find((x) => x.id === id)
        if (p) set({ week: { ...p.days } })
      },
      deletePlan: (id) => set((s) => ({ plans: s.plans.filter((p) => p.id !== id) })),
      saveBox: (name, packSize, shirts) => set((s) => ({ savedBoxes: [{ id: uid(), name, packSize, shirts, createdAt: now() }, ...s.savedBoxes] })),
      deleteBox: (id) => set((s) => ({ savedBoxes: s.savedBoxes.filter((b) => b.id !== id) })),
    }),
    { name: 'rook-closet', version: 1, storage: localJSON },
  ),
)
