import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppNotification, NotifCategory } from '@/types'
import { SAMPLE_NOTIFICATIONS } from '@/data/samples'
import { localJSON } from '@/services/storage'
import { uid } from '@/utils/format'

interface NotifState {
  items: AppNotification[]
  push: (n: { category: NotifCategory; title: string; body: string; url: string }) => void
  markRead: (id: string) => void
  markAllRead: () => void
  remove: (id: string) => void
  clearAll: () => void
}

export const useNotifications = create<NotifState>()(
  persist(
    (set) => ({
      items: SAMPLE_NOTIFICATIONS,
      push: (n) => set((s) => ({ items: [{ ...n, id: uid(), read: false, createdAt: new Date().toISOString() }, ...s.items].slice(0, 100) })),
      markRead: (id) => set((s) => ({ items: s.items.map((x) => (x.id === id ? { ...x, read: true } : x)) })),
      markAllRead: () => set((s) => ({ items: s.items.map((x) => ({ ...x, read: true })) })),
      remove: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
      clearAll: () => set({ items: [] }),
    }),
    { name: 'rook-notifications', version: 1, storage: localJSON },
  ),
)

export const unreadCount = (items: AppNotification[]) => items.filter((x) => !x.read).length
