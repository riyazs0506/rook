import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { CollarSize, Fit, Product } from '@/types'
import { useAllProducts, usePriceOf } from '@/hooks/useCatalog'
import { useWishlist } from '@/store/wishlist'
import { useToast } from '@/store/toast'
import { Icon } from '@/components/common/ui'
import { cx, money } from '@/utils/format'
import { siblingsOf, stockOf, totalStock } from '@/services/catalog'
import { isNewArrival } from '@/data/collections'
import { ColourDots } from './ShirtArt'
import { ProductImage } from './ProductImage'
import { useQuickView } from './QuickView'

export { stockOf, totalStock }

export function WishButton({ p, className = '' }: { p: Product; className?: string }) {
  const on = useWishlist((s) => s.ids.includes(p.id))
  const toggle = useWishlist((s) => s.toggle)
  const toast = useToast((s) => s.show)
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.86 }}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        const added = toggle(p.id)
        toast({ title: added ? 'Saved to wishlist' : 'Removed from wishlist', body: `${p.styleName} · ${p.colourName}`, action: added ? { label: 'View', to: '/wishlist' } : undefined })
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${p.styleName} ${p.colourName} from wishlist` : `Save ${p.styleName} ${p.colourName} to wishlist`}
      className={cx('grid size-10 place-items-center rounded-full bg-cream/85 text-ruby backdrop-blur transition hover:bg-cream', className)}
    >
      <motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
        <Icon.heart className="size-[19px]" filled={on} />
      </motion.span>
    </motion.button>
  )
}

export function ProductCard({ p, onAdd, compact = false }: { p: Product; onAdd?: (p: Product) => void; compact?: boolean }) {
  const all = useAllProducts()
  const priceOf = usePriceOf()
  const openQuick = useQuickView((s) => s.open)
  const soldOut = totalStock(p) === 0
  const sibs = siblingsOf(p, all)
  const [hover, setHover] = useState(false)
  return (
    <article className="group relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Link to={`/product/${p.slug}`} className="block" aria-label={`${p.styleName}, ${p.colourName}`}>
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-linen">
          <div className={cx('transition-all duration-500 ease-[var(--ease-soft)]', hover ? 'scale-[1.03] opacity-0' : 'opacity-100')}>
            <ProductImage p={p} view="front" />
          </div>
          <div className={cx('transition-all duration-500 ease-[var(--ease-soft)]', hover ? 'opacity-100' : 'scale-[0.98] opacity-0')} aria-hidden>
            <ProductImage p={p} view="side" />
          </div>
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {isNewArrival(p) && <span className="label-caps rounded-full bg-ruby px-2.5 py-1 !text-[9.5px] !tracking-[0.2em] text-cream">New</span>}
            {soldOut && <span className="label-caps rounded-full bg-espresso px-2.5 py-1 !text-[9.5px] !tracking-[0.2em] text-cream">Sold out</span>}
          </div>
        </div>
      </Link>
      <WishButton p={p} className="absolute right-3 top-3" />
      {!compact && !onAdd && (
        <button
          type="button"
          onClick={() => openQuick(p.id)}
          className="absolute right-3 top-[3.75rem] grid size-10 place-items-center rounded-full bg-cream/85 text-espresso backdrop-blur transition hover:bg-cream md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
          aria-label={`Quick view ${p.styleName} ${p.colourName}`}
        >
          <Icon.eye className="size-[18px]" />
        </button>
      )}
      <div className="mt-3 flex flex-col gap-1 px-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h3 className="text-[14.5px] font-semibold leading-snug text-espresso sm:truncate">
            <Link to={`/product/${p.slug}`}>{p.styleName}</Link>
          </h3>
          <p className="mt-0.5 text-[13px] text-espresso/65">
            {p.colourName} · <span className="capitalize">{p.category}</span>
          </p>
        </div>
        <p className="tabular shrink-0 text-[14.5px] font-semibold text-ruby">{money(priceOf(p))}</p>
      </div>
      {sibs.length > 1 && (
        <div className="mt-2 flex items-center gap-2 px-0.5" aria-label={`${sibs.length} colours available`}>
          <ColourDots fabrics={sibs.map((s) => s.fabric)} />
          <span className="text-[11.5px] text-espresso/55">{sibs.length} colours</span>
        </div>
      )}
      {onAdd ? (
        <button
          type="button"
          onClick={() => onAdd(p)}
          disabled={!p.bundleEligible || soldOut}
          className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-espresso/[0.06] text-[13px] font-semibold text-espresso transition hover:bg-ruby hover:text-cream disabled:bg-transparent disabled:text-espresso/40 disabled:ring-1 disabled:ring-espresso/10"
        >
          {!p.bundleEligible ? 'Sold individually' : soldOut ? 'Sold out' : (<><Icon.plus className="size-4" /> Add to box</>)}
        </button>
      ) : (
        !compact && (
          <button
            type="button"
            onClick={() => openQuick(p.id, true)}
            disabled={soldOut}
            className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-espresso/[0.06] text-[13px] font-semibold text-espresso transition hover:bg-ruby hover:text-cream disabled:text-espresso/40"
          >
            <Icon.bag className="size-4" /> {soldOut ? 'Sold out' : 'Add to cart'}
          </button>
        )
      )}
    </article>
  )
}

export function SizePicker({ product, fit, value, onChange, reserved = {} }: { product: Product; fit: Fit; value: CollarSize | null; onChange: (s: CollarSize) => void; reserved?: Record<number, number> }) {
  return (
    <fieldset>
      <legend className="sr-only">Collar size</legend>
      <div className="grid grid-cols-5 gap-2">
        {product.sizes.map((s) => {
          const n = stockOf(product, s, fit) - (reserved[s] ?? 0)
          const sel = value === s
          return (
            <label key={s} className="relative">
              <input type="radio" name={`size-${product.id}`} className="peer sr-only" checked={sel} disabled={n <= 0} onChange={() => onChange(s)} />
              <span
                className={cx(
                  'tabular flex h-12 cursor-pointer items-center justify-center rounded-lg text-[15px] font-semibold transition peer-focus-visible:ring-2 peer-focus-visible:ring-ruby peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-cream',
                  sel ? 'bg-ruby text-cream' : 'bg-linen text-espresso hover:bg-espresso/10',
                  n <= 0 && 'cursor-not-allowed bg-transparent text-espresso/30 line-through ring-1 ring-espresso/10 hover:bg-transparent',
                )}
              >
                {s}
              </span>
              {n > 0 && n <= 3 && <span className="absolute -top-1.5 right-1 rounded bg-cream px-1 text-[9px] font-bold text-ruby">{n} left</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function FitPicker({ fits, value, onChange }: { fits: Fit[]; value: Fit; onChange: (f: Fit) => void }) {
  if (fits.length < 2) return <p className="text-[13.5px] text-espresso/70">Regular fit only</p>
  return (
    <div className="inline-flex rounded-full bg-linen p-1" role="radiogroup" aria-label="Fit">
      {fits.map((f) => (
        <button
          key={f}
          type="button"
          role="radio"
          aria-checked={value === f}
          onClick={() => onChange(f)}
          className={cx('relative h-9 rounded-full px-5 text-[13px] font-semibold capitalize transition', value === f ? 'text-ruby' : 'text-espresso/70')}
        >
          {value === f && <motion.span layoutId={`fit-pill-${fits.join()}`} className="absolute inset-0 rounded-full bg-cream shadow-[var(--shadow-soft)]" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          <span className="relative">{f}</span>
        </button>
      ))}
    </div>
  )
}

export function QtyStepper({ value, onChange, max = 10, small = false }: { value: number; onChange: (n: number) => void; max?: number; small?: boolean }) {
  const s = small ? 'size-9' : 'size-11'
  return (
    <div className={cx('inline-flex items-center rounded-full bg-linen', small ? 'h-9' : 'h-11')}>
      <button type="button" className={cx('grid place-items-center rounded-full disabled:opacity-30', s)} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Icon.minus className="size-4" />
      </button>
      <span className="tabular w-6 text-center text-[15px] font-semibold" aria-live="polite">
        {value}
      </span>
      <button type="button" className={cx('grid place-items-center rounded-full disabled:opacity-30', s)} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Icon.plus className="size-4" />
      </button>
    </div>
  )
}
