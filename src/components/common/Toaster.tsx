import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useToast } from '@/store/toast'
import { Icon } from './ui'

export function Toaster() {
  const { toasts, dismiss } = useToast()
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[70] flex flex-col items-center gap-2 px-4 lg:top-auto lg:bottom-6 lg:items-end lg:px-6"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-espresso px-4 py-3 text-cream shadow-[var(--shadow-lift)]"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cream/15">
              <Icon.check className="size-4" />
            </span>
            <div className="min-w-0 flex-1 text-[13.5px] leading-snug">
              <p className="font-semibold">{t.title}</p>
              {t.body && <p className="truncate text-cream/70">{t.body}</p>}
            </div>
            {t.action && (t.action.to ? (
              <Link to={t.action.to} onClick={() => dismiss(t.id)} className="shrink-0 rounded-full bg-cream px-3 py-1.5 text-[12.5px] font-semibold text-ruby">
                {t.action.label}
              </Link>
            ) : (
              <button type="button" onClick={() => { t.action?.onClick?.(); dismiss(t.id) }} className="shrink-0 rounded-full bg-cream px-3 py-1.5 text-[12.5px] font-semibold text-ruby">
                {t.action.label}
              </button>
            ))}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
