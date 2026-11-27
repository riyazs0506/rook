import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { localJSON } from '@/services/storage'

interface PrefsState {
  introLastPlayed: number | null
  installDismissedAt: number | null
  pushPromptDismissed: boolean
  newsletterEmail: string | null
  setIntroPlayed: () => void
  dismissInstall: () => void
  dismissPushPrompt: () => void
  subscribe: (email: string) => void
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      introLastPlayed: null,
      installDismissedAt: null,
      pushPromptDismissed: false,
      newsletterEmail: null,
      setIntroPlayed: () => set({ introLastPlayed: Date.now() }),
      dismissInstall: () => set({ installDismissedAt: Date.now() }),
      dismissPushPrompt: () => set({ pushPromptDismissed: true }),
      subscribe: (newsletterEmail) => set({ newsletterEmail }),
    }),
    { name: 'rook-prefs', version: 1, storage: localJSON },
  ),
)
