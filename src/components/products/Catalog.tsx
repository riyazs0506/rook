import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { CollarSize, ColourFamily, Fit, Product } from '@/types'
import { useAllProducts, usePriceOf } from '@/hooks/useCatalog'
import { queryCatalog, type CatalogQuery, type SortKey } from '@/services/catalog'
import { COLOUR_FAMILIES, FAMILY_SWATCH } from '@/data/products'
import { useStudio } from '@/store/studio'
import { useRecent } from '@/store/recent'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Button, EmptyState, Icon, Skeleton } from '@/components/common/ui'
import { ProductCard } from './ProductBits'
import { cx, money } from '@/utils/format'

const SORTS: [SortKey, string][] = [
  ['featured', 'Featured'],
  ['bestselling', 'Bestselling'],
  ['newest', 'Newest'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['name', 'Name A–Z'],
]
const SIZES: CollarSize[] = [36, 38, 40, 42, 44]

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : [])

export function useCatalogQuery(base: CatalogQuery) {
  const [sp, setSp] = useSearchParams()
  const q: CatalogQuery = {
    ...base,
    q: sp.get('q') ?? undefined,
    category: base.category ?? ((sp.get('cat') as CatalogQuery['category']) || undefined),
    colours: list(sp.get('colours')) as ColourFamily[],
    sizes: list(sp.get('sizes')).map(Number) as CollarSize[],
    fits: list(sp.get('fits')) as Fit[],
    maxPrice: sp.get('max') ? Number(sp.get('max')) : undefined,
    boxOnly: sp.get('box') === '1',
    sort: (sp.get('sort') as SortKey) || 'featured',
  }
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v)
    else n.delete(k)
    setSp(n, { replace: true })
  }
  const toggle = (k: string, val: string) => {
    const cur = list(sp.get(k))
    set(k, (cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]).join(',') || null)
  }
  const clear = () => {
    const n = new URLSearchParams()
    if (sp.get('sort')) n.set('sort', sp.get('sort')!)
    setSp(n, { replace: true })
  }
  return { q, set, toggle, clear, sp }
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-espresso/10 py-5 first:pt-0">
      <legend className="mb-3 text-[13px] font-semibold">{title}</legend>
      {children}
    </fieldset>
  )
}

function FilterControls({ c, lockCategory, prices }: { c: ReturnType<typeof useCatalogQuery>; lockCategory: boolean; prices: [number, number] }) {
  const { q, set, toggle } = c
  const [lo, hi] = prices
  return (
    <div>
      {!lockCategory && (
        <Group title="Category">
          <div className="flex flex-wrap gap-2">
            {[['', 'All'], ['formal', 'Formal'], ['casual', 'Casual']].map(([v, l]) => (
              <button key={l} type="button" aria-pressed={(q.category ?? '') === v} onClick={() => set('cat', v || null)} className={cx('h-9 rounded-full px-4 text-[13px] font-semibold transition', (q.category ?? '') === v ? 'bg-espresso text-cream' : 'bg-linen hover:bg-espresso/10')}>
                {l}
              </button>
            ))}
          </div>
        </Group>
      )}
      <Group title="Colour">
        <div className="grid grid-cols-3 gap-2">
          {COLOUR_FAMILIES.map((f) => {
            const on = q.colours?.includes(f)
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => toggle('colours', f)} className={cx('flex items-center gap-2 rounded-xl px-2 py-2 text-[12.5px] font-semibold transition', on ? 'bg-espresso text-cream' : 'bg-linen hover:bg-espresso/10')}>
                <span className="size-4 shrink-0 rounded-full ring-1 ring-espresso/20" style={{ background: FAMILY_SWATCH[f] }} />
                {f}
              </button>
            )
          })}
        </div>
      </Group>
      <Group title="Collar size (in stock)">
        <div className="grid grid-cols-5 gap-2">
          {SIZES.map((s) => {
            const on = q.sizes?.includes(s)
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => toggle('sizes', String(s))} className={cx('tabular h-10 rounded-lg text-[14px] font-semibold transition', on ? 'bg-ruby text-cream' : 'bg-linen hover:bg-espresso/10')}>
                {s}
              </button>
            )
          })}
        </div>
      </Group>
      <Group title="Fit">
        <div className="flex gap-2">
          {(['regular', 'slim'] as Fit[]).map((f) => {
            const on = q.fits?.includes(f)
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => toggle('fits', f)} className={cx('h-9 rounded-full px-4 text-[13px] font-semibold capitalize transition', on ? 'bg-espresso text-cream' : 'bg-linen hover:bg-espresso/10')}>
                {f}
              </button>
            )
          })}
        </div>
      </Group>
      <Group title="Price">
        {lo === hi ? (
          <p className="text-[13px] text-espresso/70">Every shirt is {money(lo)} individually — and from {money(499)} a shirt in a box of 10.</p>
        ) : (
          <div>
            <Slider min={lo} max={hi} step={50} value={[q.maxPrice ?? hi]} onValueChange={([v]) => set('max', v >= hi ? null : String(v))} aria-label="Maximum price" />
            <p className="tabular mt-3 text-[13px] text-espresso/70">Up to {money(q.maxPrice ?? hi)}</p>
          </div>
        )}
      </Group>
      <Group title="Rook Box">
        <label className="flex items-center justify-between gap-3 text-[13.5px]">
          Only shirts that can go in a box
          <Switch checked={!!q.boxOnly} onCheckedChange={(v) => set('box', v ? '1' : null)} />
        </label>
      </Group>
    </div>
  )
}

export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const ids = useRecent((s) => s.ids)
  const all = useAllProducts()
  const items = ids.filter((id) => id !== exclude).map((id) => all.find((p) => p.id === id && p.status === 'active')).filter(Boolean).slice(0, 4) as Product[]
  if (!items.length) return null
  return (
    <section className="mt-20">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-2xl font-semibold text-ruby sm:text-3xl">Recently viewed</h2>
        <button onClick={() => useRecent.getState().clear()} className="text-[13px] font-semibold text-espresso/60 hover:text-ruby">Clear</button>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">
        {items.map((p) => <ProductCard key={p.id} p={p} compact />)}
      </div>
    </section>
  )
}

export function Catalog({ base, lockCategory = false, heading }: { base: CatalogQuery; lockCategory?: boolean; heading: ReactNode }) {
  const c = useCatalogQuery(base)
  const all = useAllProducts()
  const hydrated = useStudio((s) => s.hydrated)
  const priceOf = usePriceOf()
  const [open, setOpen] = useState(false)
  const items = useMemo(() => queryCatalog(all, c.q, priceOf), [all, c.q, priceOf]) // eslint-disable-line react-hooks/exhaustive-deps
  const prices = useMemo<[number, number]>(() => {
    const ps = all.filter((p) => p.status === 'active').map(priceOf)
    return [Math.min(...ps), Math.max(...ps)]
  }, [all, priceOf])

  const chips: [string, string, string][] = [
    ...(c.q.q ? [['q', c.q.q, `“${c.q.q}”`] as [string, string, string]] : []),
    ...(!lockCategory && c.q.category ? [['cat', c.q.category, c.q.category] as [string, string, string]] : []),
    ...(c.q.colours ?? []).map((v) => ['colours', v, v] as [string, string, string]),
    ...(c.q.sizes ?? []).map((v) => ['sizes', String(v), `Collar ${v}`] as [string, string, string]),
    ...(c.q.fits ?? []).map((v) => ['fits', v, `${v} fit`] as [string, string, string]),
    ...(c.q.maxPrice ? [['max', '', `Up to ${money(c.q.maxPrice)}`] as [string, string, string]] : []),
    ...(c.q.boxOnly ? [['box', '', 'Box eligible'] as [string, string, string]] : []),
  ]
  const removeChip = ([k, v]: [string, string, string]) => (['colours', 'sizes', 'fits'].includes(k) ? c.toggle(k, v) : c.set(k, null))

  return (
    <div>
      {heading}
      <div className="sticky top-[calc(64px+env(safe-area-inset-top))] z-30 -mx-5 mt-6 flex items-center gap-2 bg-cream/95 px-5 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:-mx-8 md:px-8 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
        <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setOpen(true)}>
          <Icon.filter className="size-4" /> Filters{chips.length ? ` · ${chips.length}` : ''}
        </Button>
        <form className="relative hidden flex-1 sm:block lg:max-w-xs" onSubmit={(e) => e.preventDefault()} role="search">
          <Icon.search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-espresso/50" />
          <label htmlFor="catalog-q" className="sr-only">Search in results</label>
          <input id="catalog-q" value={c.q.q ?? ''} onChange={(e) => c.set('q', e.target.value || null)} placeholder="Search shirts" className="h-9 w-full rounded-full bg-linen pl-9 pr-3 text-[14px] outline-none focus:ring-2 focus:ring-ruby" />
        </form>
        <p className="tabular ml-auto text-[13px] text-espresso/60" aria-live="polite">{hydrated ? `${items.length} shirt${items.length === 1 ? '' : 's'}` : 'Loading…'}</p>
        <label className="flex items-center gap-2 text-[13px]">
          <span className="sr-only sm:not-sr-only sm:text-espresso/60">Sort</span>
          <select value={c.q.sort} onChange={(e) => c.set('sort', e.target.value === 'featured' ? null : e.target.value)} className="h-9 rounded-full bg-linen px-3 font-semibold text-espresso outline-none focus-visible:ring-2 focus-visible:ring-ruby" aria-label="Sort products">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((ch) => (
            <button key={ch.join()} onClick={() => removeChip(ch)} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-espresso px-3 text-[12.5px] font-semibold capitalize text-cream">
              {ch[2]} <Icon.close className="size-3.5" />
            </button>
          ))}
          <button onClick={c.clear} className="text-[12.5px] font-semibold text-ruby underline-offset-4 hover:underline">Clear all</button>
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-[96px]"><FilterControls c={c} lockCategory={lockCategory} prices={prices} /></div>
        </aside>
        <div>
          <motion.div layout className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3">
            {!hydrated && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
            <AnimatePresence initial={false}>
              {hydrated && items.map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.25 }}>
                  <ProductCard p={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
          {hydrated && items.length === 0 && (
            <EmptyState title="No shirts match" body="Try fewer filters, or another colour or size." action={<Button variant="secondary" onClick={c.clear}>Clear filters</Button>} />
          )}
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="pb-safe max-h-[88dvh] gap-0 rounded-t-[28px] bg-cream p-0">
          <SheetHeader className="border-b border-espresso/10 px-5 py-4">
            <SheetTitle className="text-lg font-semibold">Filters</SheetTitle>
            <SheetDescription className="sr-only">Narrow the shirts shown</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-5 py-5">
            <FilterControls c={c} lockCategory={lockCategory} prices={prices} />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-espresso/10 px-5 py-4">
            <Button variant="secondary" onClick={c.clear}>Clear</Button>
            <Button onClick={() => setOpen(false)}>Show {items.length} shirts</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
