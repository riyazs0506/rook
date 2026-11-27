import { motion, useReducedMotion } from 'framer-motion'
import type { Fabric } from '@/types'
import { Crown, Wordmark } from '@/components/brand/Logo'
import { ShirtSlab } from '@/components/products/ShirtArt'

/**
 * Layered 2D Rook Box (kit p.08–09): the shirts sit in the ruby tray, then the
 * lid with the crown drops and the cream band shows the count. This is the
 * default animation and the fallback for devices without WebGL.
 */
export function BoxPreview({ fabrics, count, closed }: { fabrics: Fabric[]; count: number; closed: boolean }) {
  const reduce = useReducedMotion()
  const depth = { 3: 34, 5: 40, 7: 46, 10: 54 }[count as 3 | 5 | 7 | 10] ?? 40
  return (
    <div className="relative mx-auto w-full max-w-[340px] select-none" aria-label={`Rook Box of ${count}, ${closed ? 'closed' : 'open'}`} role="img">
      {/* shirts peeking from the tray */}
      <motion.div className="relative z-0 mx-auto flex w-[86%] origin-bottom flex-col-reverse gap-[3px] pb-1" initial={false} animate={closed ? { y: 60, opacity: 0, scaleY: 0.6 } : { y: 0, opacity: 1, scaleY: 1 }} transition={{ duration: reduce ? 0 : 0.5, ease: [0.65, 0, 0.35, 1] }}>
        {fabrics.map((f, i) => (
          <motion.div key={i} initial={reduce ? false : { y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.05, type: 'spring', stiffness: 420, damping: 28 }}>
            <ShirtSlab fabric={f} className="block h-4 w-full drop-shadow-[0_2px_2px_rgb(58_20_7/0.25)] sm:h-5" />
          </motion.div>
        ))}
      </motion.div>
      {/* tray */}
      <div className="relative z-10 rounded-b-xl bg-box-ruby shadow-[var(--shadow-lift)]" style={{ height: depth * 2.4 }}>
        <div className="absolute inset-x-0 top-[22%] flex h-[46%] items-center justify-between bg-cream px-4">
          <span className="flex items-center gap-2">
            <span className="tabular text-4xl font-bold leading-none text-ruby">{count}</span>
            <span className="leading-tight">
              <span className="block text-[11px] font-bold tracking-[0.25em] text-ruby">SHIRTS</span>
              <span className="block text-[9.5px] text-espresso/70">White · Colour · Printed</span>
            </span>
          </span>
          <Wordmark className="h-5 w-auto" />
        </div>
      </div>
      {/* lid */}
      <motion.div
        className="absolute inset-x-[-3%] z-20 rounded-xl bg-box-ruby shadow-[0_18px_30px_-12px_rgb(58_20_7/0.6)]"
        style={{ height: 54, bottom: depth * 2.4 - 10 }}
        initial={false}
        animate={closed ? { y: 0, x: 0, rotate: 0, opacity: 1 } : { y: -40 - fabrics.length * 22, x: 70, rotate: 9, opacity: 0.95 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 150, damping: 19, delay: closed ? 0.35 : 0 }}
      >
        <div className="grid h-full place-items-center">
          <Crown className="h-auto w-16 text-cream" />
        </div>
      </motion.div>
    </div>
  )
}
