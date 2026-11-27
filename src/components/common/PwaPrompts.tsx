import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button, Icon } from './ui'
import { isIOS, isStandalone, useInstall } from '@/hooks/useInstall'
import { usePrefs } from '@/store/prefs'

export function IosInstallSteps() {
  const steps = ['Open ROOK in Safari.', 'Tap the Share button.', 'Choose “Add to Home Screen”.', 'Tap “Add”.', 'Open ROOK from your home screen.']
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-3 text-[14px]">
          <span className="tabular grid size-7 shrink-0 place-items-center rounded-full bg-ruby text-[12px] font-bold text-cream">{i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  )
}

export function IosInstallDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-ruby">Add ROOK to your Home Screen</DialogTitle>
          <DialogDescription className="text-[14px] text-espresso/70">On iPhone and iPad, apps like ROOK install from Safari.</DialogDescription>
        </DialogHeader>
        <IosInstallSteps />
      </DialogContent>
    </Dialog>
  )
}

/** A friendly, non-repeating install suggestion (shown at most once every 14 days). */
export function InstallPrompt() {
  const { deferred, installed, install } = useInstall()
  const { installDismissedAt, dismissInstall } = usePrefs()
  const [show, setShow] = useState(false)
  const [ios, setIos] = useState(false)
  const recentlyDismissed = installDismissedAt && Date.now() - installDismissedAt < 14 * 86400000

  useEffect(() => {
    if (installed || recentlyDismissed || isStandalone()) return
    const t = setTimeout(() => {
      if (deferred || isIOS()) setShow(true)
    }, 25000)
    return () => clearTimeout(t)
  }, [deferred, installed, recentlyDismissed])

  const close = () => {
    setShow(false)
    dismissInstall()
  }
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-[65] mx-auto max-w-md rounded-2xl bg-espresso p-4 text-cream shadow-[var(--shadow-lift)] lg:bottom-6 lg:left-6 lg:right-auto"
            role="dialog"
            aria-label="Install ROOK"
          >
            <div className="flex items-start gap-3">
              <img src="/icons/icon-192.png" alt="" className="size-11 rounded-xl" />
              <div className="flex-1">
                <p className="text-[14.5px] font-semibold">Install the ROOK app</p>
                <p className="mt-0.5 text-[12.5px] text-cream/75">Faster shopping, your closet one tap away, and it works offline for browsing.</p>
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={close} className="rounded-full px-4 py-2 text-[13px] font-semibold text-cream/75 hover:text-cream">Not now</button>
              <button
                onClick={async () => {
                  if (isIOS()) setIos(true)
                  else await install()
                  close()
                }}
                className="rounded-full bg-cream px-4 py-2 text-[13px] font-semibold text-ruby"
              >
                {isIOS() ? 'How to install' : 'Install'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <IosInstallDialog open={ios} onOpenChange={setIos} />
    </>
  )
}

/** Tells the visitor when a new version is ready, and lets them reload into it. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true })
  useEffect(() => {
    if (!offlineReady) return
    const t = setTimeout(() => setOfflineReady(false), 4000)
    return () => clearTimeout(t)
  }, [offlineReady, setOfflineReady])
  return (
    <AnimatePresence>
      {(needRefresh || offlineReady) && (
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} className="pt-safe fixed inset-x-3 top-3 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-espresso px-4 py-3 text-cream shadow-[var(--shadow-lift)]" role="status">
          <Icon.refresh className="size-5 shrink-0" />
          <p className="flex-1 text-[13px]">{needRefresh ? 'A new version of ROOK is ready.' : 'ROOK is ready to browse offline.'}</p>
          {needRefresh ? (
            <>
              <button onClick={() => setNeedRefresh(false)} className="text-[12.5px] font-semibold text-cream/70">Later</button>
              <Button size="sm" variant="cream" onClick={() => updateServiceWorker(true)}>Update</Button>
            </>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
