import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { BundleTier, Category, CollarSize, Fit, Product, Tone } from '@/types'
import { useProducts, usePricing } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { Button, Container, Eyebrow, Icon, Pill, Skeleton } from '@/components/common/ui'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { FitPicker, ProductCard, SizePicker, stockOf } from '@/components/products/ProductBits'
import { FoldedShirt, Swatch } from '@/components/products/ShirtArt'
import { Tower } from '@/components/rook-box/Tower'
import { BoxPreview } from '@/components/rook-box/BoxPreview'
import { hasWebGL } from '@/components/3d-viewer/hasWebGL'
import { useBox, type BoxSlot } from '@/store/box'
import { useCart } from '@/store/cart'
import { useCloset } from '@/store/closet'
import { useToast } from '@/store/toast'
import { cx, money, perShirt } from '@/utils/format'

const RookBox3D = lazy(() => import('@/components/rook-box/RookBox3D'))

type FilterKey = 'all' | Category | Tone
const FILTERS: [FilterKey, string][] = [['all', 'All'], ['formal', 'Formal'], ['casual', 'Casual'], ['white', 'White'], ['colour', 'Colour'], ['printed', 'Printed']]

function Steps({ step }: { step: number }) {
  const labels = ['Choose a size', 'Pick your shirts', 'Preview the box', 'Add to cart']
  return (
    <ol className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0" aria-label="Rook Box steps">
      {labels.map((l, i) => (
        <li key={l} className={cx('flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition', i + 1 === step ? 'bg-ruby text-cream' : i + 1 < step ? 'bg-ruby/10 text-ruby' : 'bg-linen text-espresso/55')} aria-current={i + 1 === step ? 'step' : undefined}>
          <span className={cx('tabular grid size-5 place-items-center rounded-full text-[10.5px]', i + 1 === step ? 'bg-cream text-ruby' : i + 1 < step ? 'bg-ruby text-cream' : 'bg-espresso/10')}>{i + 1 < step ? <Icon.check className="size-3" /> : i + 1}</span>
          {l}
        </li>
      ))}
    </ol>
  )
}

export default function RookBoxPage() {
  useSeo({ title: 'Build your Rook Box', description: 'Choose 3, 5, 7 or 10 shirts, mix formal and casual, and pick a size and fit for every shirt — at maker’s price.' })
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const reduce = !!useReducedMotion()
  const { data: pricing } = usePricing()
  const { data: products, isLoading } = useProducts()
  const box = useBox()
  const { addBox, replaceBox, openDrawer, lines } = useCart()
  const saveBox = useCloset((s) => s.saveBox)
  const toast = useToast((s) => s.show)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [picking, setPicking] = useState<{ p: Product; replaceKey?: string } | null>(null)
  const [fit, setFit] = useState<Fit>('regular')
  const [size, setSize] = useState<CollarSize | null>(null)
  const [lastSize, setLastSize] = useState<CollarSize | null>(null)
  const [replaceTarget, setReplaceTarget] = useState<BoxSlot | null>(null)
  const [preview, setPreview] = useState(false)
  const [closed, setClosed] = useState(false)
  const [show3D, setShow3D] = useState(false)
  const [mobileBox, setMobileBox] = useState(false)
  const [webgl] = useState(hasWebGL)

  useEffect(() => {
    const n = Number(sp.get('pack'))
    if ([3, 5, 7, 10].includes(n) && !box.editingLineId) box.setPack(n as BundleTier['size'])
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const tier = pricing.tiers.find((t) => t.size === box.packSize)!
  const filled = box.slots.length
  const complete = filled === box.packSize
  const editing = box.editingLineId && lines.some((l) => l.lineId === box.editingLineId)
  const step = complete ? (preview ? 4 : 3) : filled > 0 ? 2 : 1
  const list = products.filter((p) => p.bundleEligible && (filter === 'all' || p.category === filter || p.tone === filter))
  const fabrics = box.slots.map((s) => byId.get(s.productId)?.fabric ?? { kind: 'solid' as const, base: '#eee' })
  const reserved = (p: Product, f: Fit) =>
    box.slots.filter((x) => x.productId === p.id && x.fit === f && x.key !== picking?.replaceKey).reduce<Record<number, number>>((a, x) => ({ ...a, [x.size]: (a[x.size] ?? 0) + 1 }), {})

  useEffect(() => {
    if (complete) {
      setClosed(false)
      const t = setTimeout(() => setClosed(true), reduce ? 0 : 700)
      return () => clearTimeout(t)
    }
    setClosed(false)
  }, [complete, reduce])

  const openPicker = (p: Product, replaceKey?: string) => {
    if (!replaceKey && complete) {
      toast({ title: `Your box of ${box.packSize} is full`, body: 'Replace a shirt, or choose a bigger box.' })
      return
    }
    const f = p.fits.includes(fit) ? fit : p.fits[0]
    setPicking({ p, replaceKey })
    setFit(f)
    const r = reserved(p, f)
    setSize(lastSize && stockOf(p, lastSize, f) - (r[lastSize] ?? 0) > 0 ? lastSize : null)
  }
  const confirmPick = () => {
    if (!picking || !size) return
    if (picking.replaceKey) {
      box.replaceAt(picking.replaceKey, { productId: picking.p.id, size, fit })
      toast({ title: 'Shirt replaced', body: `${picking.p.styleName} · ${picking.p.colourName} · ${size}` })
    } else if (box.add({ productId: picking.p.id, size, fit })) {
      toast({ title: `Added · ${filled + 1} of ${box.packSize}`, body: `${picking.p.styleName} · ${picking.p.colourName} · ${size}` })
    }
    setLastSize(size)
    setPicking(null)
    setReplaceTarget(null)
  }
  const addToCart = () => {
    const shirts = box.slots.map(({ productId, size, fit }) => ({ productId, size, fit }))
    if (editing) {
      replaceBox(box.editingLineId!, shirts, box.packSize)
      toast({ title: 'Box updated in your cart' })
    } else {
      addBox(box.packSize, shirts)
      toast({ title: `Rook Box of ${box.packSize} added to cart` })
    }
    box.reset()
    setPreview(false)
    setMobileBox(false)
    openDrawer(true)
  }
  const saveToCloset = () => {
    saveBox(`Box of ${box.packSize} · ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, box.packSize, box.slots.map(({ productId, size, fit }) => ({ productId, size, fit })))
    toast({ title: 'Saved to My Closet', body: 'Find it under Saved Boxes.', action: { label: 'Open', to: '/my-closet/boxes' } })
  }

  const PackSelector = (
    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Box size">
      {pricing.tiers.map((t) => (
        <button key={t.size} role="radio" aria-checked={box.packSize === t.size} onClick={() => box.setPack(t.size)} className={cx('rounded-2xl px-1 py-3 text-center transition', box.packSize === t.size ? 'bg-ruby text-cream shadow-[0_10px_20px_-12px_rgb(128_1_2/0.9)]' : 'bg-linen text-espresso hover:bg-espresso/10')}>
          <span className="tabular block text-2xl font-bold leading-none">{t.size}</span>
          <span className="tabular mt-1.5 block text-[12px] font-semibold">{money(t.price)}</span>
          <span className={cx('tabular block text-[10.5px]', box.packSize === t.size ? 'text-cream/75' : 'text-espresso/55')}>{money(perShirt(t.price, t.size))}/shirt</span>
        </button>
      ))}
    </div>
  )

  const BoxPanel = (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold">{editing ? 'Editing your box' : 'Your box'}</p>
        <p className="tabular text-[13px] text-espresso/65" aria-live="polite">{filled} of {box.packSize} · {complete ? 'complete' : `${box.packSize - filled} to go`}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-espresso/10">
        <motion.div className="h-full bg-ruby" animate={{ width: `${(filled / box.packSize) * 100}%` }} transition={{ type: 'spring', stiffness: 200, damping: 30 }} />
      </div>
      <div className="mx-auto mt-5 max-w-[240px] text-ruby">
        <Tower packSize={box.packSize} items={box.slots.map((s, i) => ({ key: s.key, fabric: fabrics[i], label: byId.get(s.productId)?.colourName }))} onRemove={box.removeAt} slabClass={box.packSize >= 7 ? 'h-6' : 'h-8'} />
        <div className="mt-2 flex h-7 items-center justify-between rounded-md bg-box-ruby px-3 text-cream">
          <span className="tabular text-[13px] font-bold">{box.packSize}</span>
          <span className="label-caps !text-[9px]">Shirts</span>
        </div>
      </div>
      {filled > 0 && (
        <ul className="mt-6 space-y-2">
          <AnimatePresence initial={false}>
            {box.slots.map((s, i) => {
              const p = byId.get(s.productId)
              if (!p) return null
              return (
                <motion.li key={s.key} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-3 rounded-xl bg-cream/70 p-2 pr-1">
                  <span className="tabular w-5 text-center text-[12px] font-bold text-espresso/50">{i + 1}</span>
                  <Swatch fabric={p.fabric} className="size-7 shrink-0" />
                  <div className="min-w-0 flex-1 text-[13px] leading-tight">
                    <p className="truncate font-semibold">{p.styleName} · {p.colourName}</p>
                    <p className="text-espresso/60">Collar {s.size} · <span className="capitalize">{s.fit}</span></p>
                  </div>
                  <button onClick={() => { setReplaceTarget(s); setMobileBox(false) }} className="grid size-9 place-items-center rounded-full text-espresso/60 hover:bg-espresso/[0.06] hover:text-ruby" aria-label={`Replace shirt ${i + 1}`}><Icon.refresh className="size-4" /></button>
                  <button onClick={() => box.removeAt(s.key)} className="grid size-9 place-items-center rounded-full text-espresso/60 hover:bg-espresso/[0.06] hover:text-ruby" aria-label={`Remove shirt ${i + 1}`}><Icon.close className="size-4" /></button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
      <div className="mt-6 border-t border-espresso/10 pt-5">
        <div className="flex items-baseline justify-between">
          <span className="text-[14px] font-semibold">Box of {box.packSize}</span>
          <span className="tabular text-xl font-bold text-ruby">{money(tier.price)}</span>
        </div>
        <p className="tabular mt-1 text-right text-[12.5px] text-espresso/60">{money(perShirt(tier.price, tier.size))} a shirt · {pricing.taxNote}</p>
        <Button size="lg" className="mt-5 w-full" disabled={!complete} onClick={() => { setPreview(true); setMobileBox(false) }}>
          {complete ? 'Preview your box' : `Add ${box.packSize - filled} more shirt${box.packSize - filled === 1 ? '' : 's'}`}
        </Button>
        {filled > 0 && <button onClick={box.reset} className="mt-3 w-full py-2 text-[13px] font-semibold text-espresso/60 hover:text-ruby">{editing ? 'Cancel editing' : 'Empty the box'}</button>}
      </div>
    </div>
  )

  return (
    <>
      <Container className="pb-40 pt-6 lg:pb-24 lg:pt-10">
        <header className="max-w-3xl">
          <Eyebrow>The Rook Box</Eyebrow>
          <h1 className="mt-3 text-[34px] font-semibold leading-[1.05] text-ruby sm:text-5xl">Your shirts. Your mix. Your box.</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-espresso/70">Choose a box, then add shirts one by one — each in its own collar size and fit. Formal, casual, white, colour and printed all mix. <strong className="text-espresso">Straight from the maker, at maker’s price.</strong></p>
        </header>
        <div className="mt-6"><Steps step={step} /></div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-14">
          <div className="min-w-0">
            <section aria-labelledby="step1" className="lg:hidden">
              <h2 id="step1" className="mb-3 text-[15px] font-semibold">1 · Choose a size</h2>
              {PackSelector}
            </section>
            <h2 className="mb-3 mt-8 text-[15px] font-semibold lg:mt-0">2 · Pick your shirts <span className="font-medium text-espresso/55">— {list.length} eligible</span></h2>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
              {FILTERS.map(([k, l]) => <Pill key={k} active={filter === k} onClick={() => setFilter(k)}>{l}</Pill>)}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3">
              {isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
              {!isLoading && list.map((p) => <ProductCard key={p.id} p={p} onAdd={(x) => openPicker(x)} />)}
            </div>
          </div>
          <aside className="hidden lg:block">
            <div className="sticky top-[96px] rounded-[24px] bg-linen p-6">
              <p className="mb-3 text-[13px] font-semibold">1 · Choose a size</p>
              {PackSelector}
              <div className="mt-6">{BoxPanel}</div>
            </div>
          </aside>
        </div>
      </Container>

      {/* Phone & tablet box bar */}
      <div className="fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-30 px-3 pb-2 lg:hidden">
        <button onClick={() => (complete ? setPreview(true) : setMobileBox(true))} className="mx-auto flex w-full max-w-xl items-center gap-3 rounded-2xl bg-espresso px-4 py-3 text-left text-cream shadow-[var(--shadow-lift)]" aria-label={`Open your box, ${filled} of ${box.packSize}`}>
          <div className="flex h-9 w-14 flex-col-reverse gap-[2px]">
            {Array.from({ length: Math.min(box.packSize, 5) }).map((_, i) => <span key={i} className={cx('h-[5px] rounded-sm transition', i < Math.ceil((filled / box.packSize) * Math.min(box.packSize, 5)) ? 'bg-cream' : 'bg-cream/20')} />)}
          </div>
          <div className="flex-1">
            <p className="tabular text-[14px] font-semibold">{filled} of {box.packSize} shirts</p>
            <p className="tabular text-[12px] text-cream/70">{money(tier.price)} · {money(perShirt(tier.price, tier.size))} a shirt</p>
          </div>
          <span className="rounded-full bg-cream px-3.5 py-2 text-[13px] font-semibold text-ruby">{complete ? 'Preview' : 'View box'}</span>
        </button>
      </div>

      <Sheet open={mobileBox} onOpenChange={setMobileBox}>
        <SheetContent side="bottom" className="pb-safe max-h-[90dvh] gap-0 overflow-y-auto rounded-t-[28px] bg-cream p-5 pt-8">
          <SheetTitle className="sr-only">Your Rook Box</SheetTitle>
          <SheetDescription className="sr-only">Choose a size and review your shirts</SheetDescription>
          {PackSelector}
          <div className="mt-6">{BoxPanel}</div>
        </SheetContent>
      </Sheet>

      {/* Replace: choose a new shirt for a slot */}
      <Dialog open={!!replaceTarget} onOpenChange={(o) => !o && setReplaceTarget(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-3xl bg-cream p-5 sm:max-w-2xl">
          <DialogTitle className="text-xl font-semibold text-ruby">Replace shirt</DialogTitle>
          <DialogDescription className="text-[13.5px] text-espresso/70">Pick a different shirt for this slot.</DialogDescription>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {list.map((p) => (
              <button key={p.id} onClick={() => openPicker(p, replaceTarget!.key)} className="group text-left">
                <span className="relative block aspect-square overflow-hidden rounded-xl bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="absolute inset-[10%] size-[80%] transition group-hover:scale-105" /></span>
                <span className="mt-1 block truncate text-[12px] font-semibold">{p.colourName}</span>
                <span className="block truncate text-[11px] text-espresso/60">{p.styleName}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Size & fit for one shirt */}
      <Dialog open={!!picking} onOpenChange={(o) => !o && setPicking(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-md">
          {picking && (
            <>
              <div className="flex items-center gap-4">
                <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-linen"><FoldedShirt fabric={picking.p.fabric} band={false} className="size-16" /></div>
                <div>
                  <DialogTitle className="text-[17px] font-semibold text-espresso">{picking.p.styleName}</DialogTitle>
                  <DialogDescription className="text-[14px] text-espresso/65">{picking.p.colourName} · <span className="capitalize">{picking.p.category}</span></DialogDescription>
                  <p className="tabular mt-1 text-[13px] font-semibold text-ruby">{picking.replaceKey ? 'Replacing a shirt' : `Shirt ${filled + 1} of ${box.packSize}`}</p>
                </div>
              </div>
              <div>
                <p className="mb-3 text-[13px] font-semibold">Fit</p>
                <FitPicker fits={picking.p.fits} value={fit} onChange={(f) => { setFit(f); setSize(null) }} />
              </div>
              <div>
                <p className="mb-3 text-[13px] font-semibold">Collar size</p>
                <SizePicker product={picking.p} fit={fit} value={size} onChange={setSize} reserved={reserved(picking.p, fit)} />
              </div>
              <Button size="lg" className="w-full" disabled={!size} onClick={confirmPick}>
                {size ? `${picking.replaceKey ? 'Replace with' : 'Add to box ·'} collar ${size}` : 'Choose a collar size'}
              </Button>
              <button className="w-full py-1 text-[13px] font-semibold text-espresso/60 hover:text-ruby" onClick={() => { setPicking(null); nav(`/product/${picking.p.slug}`) }}>See full details</button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Completed bundle preview */}
      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[94dvh] overflow-y-auto rounded-3xl bg-cream p-0 sm:max-w-3xl">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div className="relative flex min-h-[360px] flex-col items-center justify-end rounded-t-3xl bg-linen p-6 md:rounded-l-3xl md:rounded-tr-none">
              {show3D && webgl ? (
                <div className="absolute inset-0 overflow-hidden rounded-t-3xl md:rounded-l-3xl md:rounded-tr-none">
                  <Suspense fallback={<div className="grid h-full place-items-center text-[13px] font-semibold text-ruby">Loading 3D box…</div>}>
                    <RookBox3D count={box.packSize} fabrics={fabrics} open={!closed} reduceMotion={reduce} />
                  </Suspense>
                </div>
              ) : (
                <BoxPreview fabrics={fabrics} count={box.packSize} closed={closed} />
              )}
              <div className="relative mt-5 flex gap-2">
                <button onClick={() => setClosed((c) => !c)} className="rounded-full bg-cream/90 px-3.5 py-2 text-[12.5px] font-semibold text-espresso shadow-[var(--shadow-soft)] backdrop-blur">{closed ? 'Open the lid' : 'Close the lid'}</button>
                {webgl && <button onClick={() => setShow3D((v) => !v)} className="inline-flex items-center gap-1 rounded-full bg-cream/90 px-3.5 py-2 text-[12.5px] font-semibold text-espresso shadow-[var(--shadow-soft)] backdrop-blur"><Icon.cube className="size-4" /> {show3D ? '2D view' : '3D view'}</button>}
              </div>
            </div>
            <div className="p-6">
              <p className="label-caps text-ruby">Your Rook Box is ready</p>
              <DialogTitle className="mt-2 text-2xl font-semibold text-ruby">Box of {box.packSize} shirts</DialogTitle>
              <DialogDescription className="tabular mt-1 text-[14px] text-espresso/70">{money(tier.price)} · {money(perShirt(tier.price, tier.size))} a shirt · {pricing.taxNote}</DialogDescription>
              <ol className="mt-5 max-h-56 space-y-2 overflow-y-auto pr-1">
                {box.slots.map((s, i) => {
                  const p = byId.get(s.productId)
                  return p ? (
                    <li key={s.key} className="flex items-center gap-2.5 text-[13px]">
                      <span className="tabular w-4 text-espresso/45">{i + 1}</span>
                      <Swatch fabric={p.fabric} className="size-5" />
                      <span className="min-w-0 flex-1 truncate">{p.styleName} · {p.colourName}</span>
                      <span className="tabular text-espresso/65">{s.size} · <span className="capitalize">{s.fit}</span></span>
                    </li>
                  ) : null
                })}
              </ol>
              <Button size="lg" className="mt-6 w-full" onClick={addToCart}>{editing ? 'Update box in cart' : `Add box to cart · ${money(tier.price)}`}</Button>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setPreview(false)}><Icon.edit className="size-4" /> Edit shirts</Button>
                <Button variant="ghost" onClick={saveToCloset}><Icon.closet className="size-4" /> Save to closet</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
