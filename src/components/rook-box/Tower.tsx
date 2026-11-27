import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Fabric } from '@/types'
import { Crown } from '@/components/brand/Logo'
import { ShirtSlab } from '@/components/products/ShirtArt'
import { cx } from '@/utils/format'

/**
 * The Rook tower (kit p.07): shirts stack up; when the pack is full the crown
 * lands on top. Lightweight layered animation — the default on every device;
 * the WebGL box lives on /rook-box.
 */
export function Tower({
  packSize,
  items,
  slabClass = 'h-7 sm:h-8',
  className = '',
  showEmpty = true,
  onRemove,
}: {
  packSize: number
  items: { key: string; fabric: Fabric; label?: string }[]
  slabClass?: string
  className?: string
  showEmpty?: boolean
  onRemove?: (key: string) => void
}) {
  const reduce = useReducedMotion()
  const complete = items.length >= packSize
  const empties = showEmpty ? Math.max(0, packSize - items.length) : 0
  return (
    <div className={cx('flex flex-col items-center', className)}>
      <div className="relative mb-2 h-8 w-[62%]">
        <AnimatePresence>
          {complete && (
            <motion.div
              key="crown"
              className="absolute inset-0 flex justify-center"
              initial={reduce ? { opacity: 0 } : { y: -40, opacity: 0, rotate: -6 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18, delay: 0.15 }}
            >
              <Crown className="h-full w-auto text-current" title="Box complete" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ol className="flex w-full flex-col-reverse gap-1.5" aria-label={`${items.length} of ${packSize} shirts`}>
        <AnimatePresence initial={false}>
          {items.map((it, i) => (
            <motion.li
              key={it.key}
              layout={!reduce}
              initial={reduce ? { opacity: 0 } : { y: -90, opacity: 0, scaleX: 0.92 }}
              animate={{ y: 0, opacity: 1, scaleX: 1 }}
              exit={reduce ? { opacity: 0 } : { x: 60, opacity: 0, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 520, damping: 30 }}
              className="group relative"
            >
              <ShirtSlab fabric={it.fabric} className={cx('block w-full drop-shadow-[0_3px_4px_rgb(58_20_7/0.25)]', slabClass)} />
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(it.key)}
                  className="absolute inset-0 flex items-center justify-end rounded-[9px] pr-3 text-[11px] font-bold text-espresso/0 transition hover:bg-espresso/25 hover:text-cream focus-visible:bg-espresso/25 focus-visible:text-cream"
                  aria-label={`Remove shirt ${i + 1}${it.label ? `, ${it.label}` : ''}`}
                >
                  Remove
                </button>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
        {Array.from({ length: empties }).map((_, i) => (
          <li key={`e${i}`} className={cx('rounded-[9px] border-[1.5px] border-dashed border-current opacity-25', slabClass)} aria-hidden />
        ))}
      </ol>
    </div>
  )
}
