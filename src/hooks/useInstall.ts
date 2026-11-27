import { create } from 'zustand'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const isIOS = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent)
export const isStandalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)

interface InstallState {
  deferred: BeforeInstallPromptEvent | null
  installed: boolean
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>
}

export const useInstall = create<InstallState>((set, get) => ({
  deferred: null,
  installed: isStandalone(),
  install: async () => {
    const d = get().deferred
    if (!d) return 'unavailable'
    await d.prompt()
    const { outcome } = await d.userChoice
    set({ deferred: null, installed: outcome === 'accepted' })
    return outcome
  },
}))

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    useInstall.setState({ deferred: e as BeforeInstallPromptEvent })
  })
  window.addEventListener('appinstalled', () => useInstall.setState({ installed: true, deferred: null }))
}
