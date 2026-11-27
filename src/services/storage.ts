// Browser storage adapters for Zustand persistence.
// Small state → localStorage. Larger catalogue/admin state → IndexedDB (idb-keyval).
import { del, get, set } from 'idb-keyval'
import { createJSONStorage, type StateStorage } from 'zustand/middleware'

const idb: StateStorage = {
  getItem: async (name) => (await get<string>(name)) ?? null,
  setItem: async (name, value) => set(name, value),
  removeItem: async (name) => del(name),
}

export const localJSON = createJSONStorage(() => localStorage)
export const idbJSON = createJSONStorage(() => idb)

export const DEMO_KEYS = ['rook-designs', 'rook-cart', 'rook-box-draft', 'rook-wishlist', 'rook-recent', 'rook-auth', 'rook-closet', 'rook-notifications', 'rook-orders', 'rook-prefs']

/** Clears every piece of demo data stored by this site in this browser. */
export async function resetAllDemoData() {
  DEMO_KEYS.forEach((k) => localStorage.removeItem(k))
  sessionStorage.clear()
  await del('rook-studio')
}
