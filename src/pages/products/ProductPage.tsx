import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { CollarSize, Fit } from '@/types'
import { useAllProducts, usePriceOf, usePricing, useProduct } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { Button, Container, Icon, Notice, Skeleton } from '@/components/common/ui'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { FitPicker, ProductCard, QtyStepper, SizePicker, stockOf, WishButton } from '@/components/products/ProductBits'
import { GALLERY_VIEWS, ProductImage, type ImageView } from '@/components/products/ProductImage'
import { Swatch } from '@/components/products/ShirtArt'
import { SizeGuideDialog, SizeGuideTable } from '@/components/products/SizeGuide'
import { RecentlyViewed } from '@/components/products/Catalog'
import { hasWebGL } from '@/components/3d-viewer/hasWebGL'
import type { ViewName } from '@/components/3d-viewer/ShirtViewer'
import { siblingsOf } from '@/services/catalog'
import { useCart } from '@/store/cart'
import { useBox } from '@/store/box'
import { useRecent } from '@/store/recent'
import { useToast } from '@/store/toast'
import { cx, money, perShirt } from '@/utils/format'
import NotFound from '@/pages/info/NotFound'

const ShirtViewer = lazy(() => import('@/components/3d-viewer/ShirtViewer'))
const CARE = ['Cold wash only', 'Do not bleach', 'Lay flat to dry', 'Do not tumble dry', 'Iron at low heat']

function Gallery3D({ fabric, label }: { fabric: Parameters<typeof ShirtViewer>[0]['fabric']; label: string }) {
  const [view, setView] = useState<ViewName>('front')
  const [nonce, setNonce] = useState(0)
  const [key, setKey] = useState(0)
  const views: [ViewName, string][] = [['front', 'Front'], ['back', 'Back'], ['left', 'Left side'], ['right', 'Right side']]
  return (
    <div className="absolute inset-0">
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-[13px] font-semibold text-ruby">Loading 3D viewer…</div>}>
        <ShirtViewer key={key} fabric={fabric} view={view} viewNonce={nonce} />
      </Suspense>
      <p className="sr-only">{label} 3D model</p>
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-1.5">
        {views.map(([v, l]) => (
          <button key={v} onClick={() => { setView(v); setNonce((n) => n + 1) }} aria-pressed={view === v} className={cx('h-9 rounded-full px-3.5 text-[12.5px] font-semibold backdrop-blur transition', view === v ? 'bg-espresso text-cream' : 'bg-cream/85 text-espresso hover:bg-cream')}>
            {l}
          </button>
        ))}
        <button onClick={() => { setView('front'); setKey((k) => k + 1) }} className="inline-flex h-9 items-center gap-1 rounded-full bg-cream/85 px-3.5 text-[12.5px] font-semibold text-espresso backdrop-blur hover:bg-cream" aria-label="Reset camera">
          <Icon.refresh className="size-3.5" /> Reset
        </button>
      </div>
      <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-cream/85 px-3 py-1.5 text-[11.5px] font-semibold text-espresso/70 backdrop-blur">Drag to rotate · pinch or scroll to zoom</p>
    </div>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const nav = useNavigate()
  const { data: p, isLoading } = useProduct(slug)
  const all = useAllProducts()
  const priceOf = usePriceOf()
  const { data: pricing } = usePricing()
  const addSingle = useCart((s) => s.addSingle)
  const openDrawer = useCart((s) => s.openDrawer)
  const box = useBox()
  const pushRecent = useRecent((s) => s.push)
  const toast = useToast((s) => s.show)
  const [mode, setMode] = useState<'photo' | '3d'>('photo')
  const [view, setView] = useState<ImageView>('front')
  const [photo, setPhoto] = useState<number | null>(null)
  const [fit, setFit] = useState<Fit>('regular')
  const [size, setSize] = useState<CollarSize | null>(null)
  const [qty, setQty] = useState(1)
  const [err, setErr] = useState<string | null>(null)
  const [webgl] = useState(hasWebGL)

  useSeo({
    title: p ? `${p.styleName} — ${p.colourName}` : 'Shirt',
    description: p ? `${p.description} ${p.material}. Collar 36–44.` : undefined,
    jsonLd: p
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: `${p.styleName} — ${p.colourName}`,
          description: p.description,
          brand: { '@type': 'Brand', name: 'ROOK Heritage Wear' },
          material: p.material,
          color: p.colourName,
          category: `${p.category} shirt`,
          sku: p.id,
          offers: { '@type': 'Offer', priceCurrency: 'INR', price: priceOf(p), availability: Object.values(p.stock).some((n) => n > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        }
      : undefined,
  })

  useEffect(() => {
    if (!p) return
    pushRecent(p.id)
    setSize(null)
    setErr(null)
    setPhoto(null)
    if (!p.fits.includes(fit)) setFit(p.fits[0])
  }, [p?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const colourways = useMemo(() => (p ? siblingsOf(p, all) : []), [all, p])
  const related = useMemo(() => all.filter((x) => p && x.status === 'active' && x.styleId !== p.styleId && x.category === p.category).slice(0, 4), [all, p])

  if (isLoading)
    return (
      <Container className="grid gap-8 py-8 lg:grid-cols-2">
        <Skeleton className="aspect-square" />
        <div className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-40" /></div>
      </Container>
    )
  if (!p) return <NotFound />

  const left = size ? stockOf(p, size, fit) : null
  const best = pricing.tiers[pricing.tiers.length - 1]
  const inBox = box.slots.filter((s) => s.productId === p.id && s.fit === fit).reduce<Record<number, number>>((a, s) => ({ ...a, [s.size]: (a[s.size] ?? 0) + 1 }), {})

  const requireSize = () => {
    if (!size) {
      setErr('Choose a collar size first.')
      document.getElementById('size-block')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    if (!left) {
      setErr('That size is sold out in this fit.')
      return false
    }
    setErr(null)
    return true
  }
  const onAddBag = () => {
    if (!requireSize()) return
    addSingle(p.id, size!, fit, qty)
    openDrawer(true)
    toast({ title: 'Added to cart', body: `${p.styleName} · ${p.colourName} · ${size} · ${fit}` })
  }
  const onAddBox = () => {
    if (!requireSize()) return
    if (box.slots.length >= box.packSize) return toast({ title: `Your box of ${box.packSize} is full`, action: { label: 'Open box', to: '/rook-box' } })
    box.add({ productId: p.id, size: size!, fit })
    toast({ title: `Added to your Rook Box · ${box.slots.length + 1}/${box.packSize}`, body: `${p.styleName} · ${p.colourName} · ${size}`, action: { label: 'Open box', to: '/rook-box' } })
  }

  return (
    <>
      <Container className="pb-32 pt-4 lg:pb-24 lg:pt-8">
        <nav className="mb-4 flex items-center gap-1.5 text-[12.5px] text-espresso/60" aria-label="Breadcrumb">
          <button onClick={() => (history.length > 1 ? nav(-1) : nav('/shop'))} className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-espresso/[0.06] lg:hidden" aria-label="Back"><Icon.back className="size-5" /></button>
          <Link to="/shop" className="hover:text-ruby">Shop</Link><span aria-hidden>/</span>
          <Link to={`/shop/${p.category}`} className="capitalize hover:text-ruby">{p.category}</Link><span aria-hidden>/</span>
          <span className="truncate text-espresso">{p.styleName}</span>
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 md:gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          {/* Gallery */}
          <div className="lg:sticky lg:top-[96px] lg:self-start">
            <div className="mb-3 inline-flex rounded-full bg-linen p-1" role="tablist" aria-label="Viewer">
              {([['photo', 'Photography'], ['3d', '3D view']] as const).map(([m, l]) => (
                <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} disabled={m === '3d' && (!webgl || !p.has3D)} className={cx('relative h-9 rounded-full px-4 text-[13px] font-semibold transition disabled:opacity-40', mode === m ? 'text-ruby' : 'text-espresso/70')}>
                  {mode === m && <motion.span layoutId="viewer-pill" className="absolute inset-0 rounded-full bg-cream shadow-[var(--shadow-soft)]" />}
                  <span className="relative inline-flex items-center gap-1.5">{m === '3d' && <Icon.cube className="size-4" />}{l}</span>
                </button>
              ))}
            </div>
            <div className="relative aspect-square overflow-hidden rounded-[24px] bg-linen sm:aspect-[5/4] lg:aspect-[4/5]">
              <AnimatePresence mode="wait" initial={false}>
                {mode === '3d' ? (
                  <motion.div key="3d" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <Gallery3D fabric={p.fabric} label={`${p.styleName} ${p.colourName}`} />
                  </motion.div>
                ) : (
                  <motion.div key={`${p.id}-${photo ?? view}`} className="absolute inset-0" initial={{ opacity: 0, scale: 1.01 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    {photo !== null && p.photos?.[photo] ? <img src={p.photos[photo]} alt={`${p.styleName} ${p.colourName}, photo ${photo + 1}`} className="absolute inset-0 size-full object-cover" /> : <ProductImage p={p} view={view} />}
                  </motion.div>
                )}
              </AnimatePresence>
              <WishButton p={p} className="absolute right-4 top-4" />
            </div>
            {mode === 'photo' && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto sm:grid sm:grid-cols-7" role="tablist" aria-label="Photographs">
                {GALLERY_VIEWS.map((v) => (
                  <button key={v.view} role="tab" aria-selected={photo === null && view === v.view} onClick={() => { setView(v.view); setPhoto(null) }} aria-label={v.label} className={cx('relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-linen transition sm:w-auto', photo === null && view === v.view ? 'ring-2 ring-ruby ring-offset-2 ring-offset-cream' : 'opacity-75 hover:opacity-100')}>
                    <ProductImage p={p} view={v.view} />
                  </button>
                ))}
                {(p.photos ?? []).map((src, i) => (
                  <button key={i} role="tab" aria-selected={photo === i} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`} className={cx('relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-linen transition sm:w-auto', photo === i ? 'ring-2 ring-ruby ring-offset-2 ring-offset-cream' : 'opacity-75 hover:opacity-100')}>
                    <img src={src} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {mode === 'photo' && <p className="mt-2 text-[12px] text-espresso/55">{photo !== null ? `Photo ${photo + 1}` : GALLERY_VIEWS.find((v) => v.view === view)?.label}</p>}
          </div>

          {/* Details */}
          <div>
            <p className="label-caps text-ruby">{p.category} · {p.tone}</p>
            <h1 className="mt-3 text-[32px] font-semibold leading-[1.05] text-ruby sm:text-[42px]">{p.styleName}</h1>
            <p className="mt-1 text-lg text-espresso/80">{p.colourName}</p>
            <div className="mt-5 flex items-baseline gap-3">
              <p className="tabular text-[26px] font-bold text-espresso">{money(priceOf(p))}</p>
              <p className="text-[12.5px] text-espresso/60">{pricing.taxNote}</p>
            </div>
            {p.bundleEligible && <p className="mt-2 text-[13.5px] text-cocoa">In a Rook Box of {best.size}, every shirt works out to <strong className="text-ruby">{money(perShirt(best.price, best.size))}</strong>.</p>}

            {colourways.length > 1 && (
              <div className="mt-7">
                <p className="text-[13px] font-semibold">Colour · <span className="font-medium text-espresso/70">{p.colourName}</span></p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {colourways.map((c) => (
                    <Link key={c.id} to={`/product/${c.slug}`} replace preventScrollReset aria-label={c.colourName} aria-current={c.id === p.id ? 'true' : undefined} className={cx('rounded-full p-0.5 transition', c.id === p.id ? 'ring-2 ring-ruby' : 'ring-1 ring-transparent hover:ring-espresso/30')}>
                      <Swatch fabric={c.fabric} className="size-9" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7">
              <p className="mb-3 text-[13px] font-semibold">Fit</p>
              <FitPicker fits={p.fits} value={fit} onChange={(f) => { setFit(f); setErr(null) }} />
            </div>

            <div className="mt-7" id="size-block">
              <div className="mb-3 flex items-baseline justify-between">
                <p className="text-[13px] font-semibold">Collar size</p>
                <SizeGuideDialog />
              </div>
              <SizePicker product={p} fit={fit} value={size} onChange={(s) => { setSize(s); setErr(null) }} />
              {err && <p className="mt-3 text-[13px] font-semibold text-ruby" role="alert">{err}</p>}
              {left !== null && left > 0 && left <= 3 && <p className="mt-3 text-[13px] text-cocoa">Only {left} left in {size} · {fit}.</p>}
            </div>

            <div className="mt-8 hidden items-center gap-3 lg:flex">
              <QtyStepper value={qty} onChange={setQty} max={Math.min(10, left ?? 10)} />
              <Button size="lg" className="flex-1" onClick={onAddBag}>Add to cart</Button>
            </div>
            {p.bundleEligible ? (
              <div className="mt-3 hidden lg:block">
                <Button variant="secondary" size="lg" className="w-full" onClick={onAddBox}>
                  <Icon.box className="size-[18px]" /> Add to my Rook Box · {box.slots.length}/{box.packSize}
                </Button>
              </div>
            ) : (
              <Notice className="mt-4">This shirt is sold individually and can’t be added to a Rook Box.</Notice>
            )}
            <Link to={`/designer?from=${p.slug}`} className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-ruby underline-offset-4 hover:underline"><Icon.sparkle className="size-4" /> Customise this shirt in the 3D designer</Link>
            {Object.keys(inBox).length > 0 && <p className="mt-3 text-[12.5px] text-espresso/60">Already in your box: {Object.entries(inBox).map(([s, n]) => `${n} × collar ${s}`).join(', ')}</p>}

            <Accordion type="multiple" defaultValue={['about']} className="mt-10 border-y border-espresso/10">
              <AccordionItem value="about" className="border-espresso/10">
                <AccordionTrigger className="py-5 text-[15px] font-semibold hover:no-underline">About this shirt</AccordionTrigger>
                <AccordionContent className="pb-5">
                  <p className="text-[14.5px] leading-relaxed text-espresso/80">{p.description}</p>
                  <ul className="mt-3 space-y-1.5 text-[14px] text-espresso/80">{p.details.map((d) => <li key={d} className="flex gap-2"><span className="text-ruby">·</span>{d}</li>)}</ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="fabric" className="border-espresso/10">
                <AccordionTrigger className="py-5 text-[15px] font-semibold hover:no-underline">Fabric details</AccordionTrigger>
                <AccordionContent className="pb-5 text-[14px] text-espresso/80">
                  <dl className="grid grid-cols-2 gap-y-2">
                    <dt className="text-espresso/60">Fabric</dt><dd>{p.material}</dd>
                    <dt className="text-espresso/60">Weave</dt><dd className="capitalize">{p.fabric.kind === 'solid' ? 'Plain' : p.fabric.kind}</dd>
                    <dt className="text-espresso/60">Colour family</dt><dd>{p.colourFamily}</dd>
                    <dt className="text-espresso/60">Fits</dt><dd className="capitalize">{p.fits.join(', ')}</dd>
                    <dt className="text-espresso/60">Made in</dt><dd>Tamilnadu</dd>
                  </dl>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="care" className="border-espresso/10">
                <AccordionTrigger className="py-5 text-[15px] font-semibold hover:no-underline">Care instructions</AccordionTrigger>
                <AccordionContent className="pb-5">
                  <ul className="grid grid-cols-1 gap-2 text-[14px] text-espresso/80 xs:grid-cols-2">{CARE.map((c) => <li key={c} className="flex items-center gap-2"><Icon.check className="size-4 text-ruby" />{c}</li>)}</ul>
                  <p className="mt-3 text-[13px] text-espresso/60">Gentle care, timeless wear.</p>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="size" className="border-espresso/10">
                <AccordionTrigger className="py-5 text-[15px] font-semibold hover:no-underline">Size & fit</AccordionTrigger>
                <AccordionContent className="pb-5"><SizeGuideTable /></AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="text-2xl font-semibold text-ruby sm:text-3xl">Goes well in the same box</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
          </section>
        )}
        <RecentlyViewed exclude={p.id} />
      </Container>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-espresso/10 bg-cream/95 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          {p.bundleEligible && (
            <Button variant="secondary" size="lg" className="!px-4" onClick={onAddBox} aria-label={`Add to my Rook Box, ${box.slots.length} of ${box.packSize}`}>
              <Icon.box className="size-[18px]" /><span className="tabular text-[13px]">{box.slots.length}/{box.packSize}</span>
            </Button>
          )}
          <Button size="lg" className="flex-1" onClick={onAddBag}>Add to cart · {money(priceOf(p) * qty)}</Button>
        </div>
      </div>
    </>
  )
}
