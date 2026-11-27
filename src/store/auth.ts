// MOCK AUTHENTICATION — demo only. No password is stored or checked and no
// real account is created; the "account" lives in this browser's storage.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { NotificationPrefs, SavedAddress } from '@/types'
import { localJSON } from '@/services/storage'
import { uid } from '@/utils/format'

export interface DemoUser {
  id: 'demo'
  name: string
  email: string
  phone: string
  joinedAt: string
}

export const DEFAULT_PREFS: NotificationPrefs = {
  orderEmail: true, paymentEmail: true, shippingEmail: true, push: false,
  promoEmail: false, promoPush: false, newsletter: false, closetReminders: true,
}

interface AuthState {
  user: DemoUser | null
  addresses: SavedAddress[]
  prefs: NotificationPrefs
  signIn: (u: Omit<DemoUser, 'id' | 'joinedAt'> & { joinedAt?: string }) => void
  signOut: () => void
  updateProfile: (p: Partial<Pick<DemoUser, 'name' | 'email' | 'phone'>>) => void
  saveAddress: (a: Omit<SavedAddress, 'id'> & { id?: string }) => void
  removeAddress: (id: string) => void
  setDefaultAddress: (id: string) => void
  setPrefs: (p: Partial<NotificationPrefs>) => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      addresses: [],
      prefs: DEFAULT_PREFS,
      signIn: (u) => set({ user: { id: 'demo', joinedAt: u.joinedAt ?? new Date().toISOString(), name: u.name, email: u.email, phone: u.phone } }),
      signOut: () => set({ user: null }),
      updateProfile: (p) => set((s) => (s.user ? { user: { ...s.user, ...p } } : s)),
      saveAddress: (a) =>
        set((s) => {
          const id = a.id ?? uid()
          const rest = s.addresses.filter((x) => x.id !== id).map((x) => (a.isDefault ? { ...x, isDefault: false } : x))
          const next = [...rest, { ...a, id, isDefault: a.isDefault || s.addresses.length === 0 }]
          return { addresses: next }
        }),
      removeAddress: (id) => set((s) => ({ addresses: s.addresses.filter((x) => x.id !== id) })),
      setDefaultAddress: (id) => set((s) => ({ addresses: s.addresses.map((x) => ({ ...x, isDefault: x.id === id })) })),
      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
    }),
    { name: 'rook-auth', version: 1, storage: localJSON },
  ),
)

/** A ready-made demo account so the account area can be explored instantly. */
export const DEMO_ACCOUNT = { name: 'Demo Customer', email: 'demo@rook.example', phone: '9876543210' }
export const DEMO_ADDRESS: Omit<SavedAddress, 'id'> = {
  label: 'Home', fullName: 'Demo Customer', phone: '9876543210', email: 'demo@rook.example',
  line1: '24, Heritage Street', line2: 'Near Town Hall', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641001', isDefault: true,
}
