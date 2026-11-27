import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { create } from 'zustand'
import type { CollarSize, Fit } from '@/types'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button, Icon } from '@/components/common/ui'
import { useAllProducts, usePriceOf } from '@/hooks/useCatalog'
import { useCart } from '@/store/cart'
import { useToast } from '@/store/toast'
import { siblingsOf, stockOf } from '@/services/catalog'
import { cx, money } from '@/utils/format'
import { ProductImage, type ImageView } from './ProductImage'
import { Swatch } from './ShirtArt'
import { FitPicker, QtyStepper, SizePicker, WishButton } from './ProductBits'
import { SizeGuideDialog } from './SizeGuide'

export const useQuickView = create<{ id: string | null; focusAdd: boolean; open: (id: string, focusAdd?: boolean) => void; close: () => void }>((set) => ({
  id: null,
  focusAdd: false,
  open: (id, focusAdd = false) => set({ id, focusAdd }),
  close: () => set({ id: null }),
}))

export function QuickViewDialog() {
  const { id, close } = useQuickView()
  const all = useAllProducts()
  const priceOf = usePriceOf()
  const addSingle = useCart((s) => s.addSingle)
  const openDrawer = useCart((s) => s.openDrawer)
  const toast = useToast((s) => s.show)
  const [current, setCurrent] = useState<string | null>(null)
  const [view, setView] = useState<ImageView>('front')
  const [fit, setFit] = useState<Fit>('regular')
  const [size, setSize] = useState<CollarSize | null>(null)
  const [qty, setQty] = useState(1)
  const [err, setErr] = useState('')

  useEffect(() => {
    setCurrent(id)
    setView('front')
    setSize(null)
    setQty(1)
    setErr('')
  }, [id])

  const p = all.find((x) => x.id === current)
  useEffect(() => {
    if (p && !p.fits.includes(fit)) setFit(p.fits[0])
  }, [p, fit])

  const add = () => {
    if (!p) return
    if (!size) return setErr('Choose a collar size first.')
    if (stockOf(p, size, fit) < qty) return setErr('Not enough stock in that size.')
    addSingle(p.id, size, fit, qty)
    close()
    openDrawer(true)
    toast({ title: 'Added to cart', body: `${p.styleName} · ${p.colourName} · ${size}` })
  }

  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl bg-cream p-0 sm:max-w-3xl">
        {p && (
          <div className="grid md:grid-cols-2">
            <div className="p-4 md:p-5">
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-linen">
                <ProductImage p={p} view={view} />
                <WishButton p={p} className="absolute left-3 top-3" />
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2" role="tablist" aria-label="Views">
                {(['front', 'back', 'side', 'fabric'] as ImageView[]).map((v) => (
                  <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx('relative aspect-square overflow-hidden rounded-xl bg-linen transition', view === v ? 'ring-2 ring-ruby ring-offset-2 ring-offset-cream' : 'opacity-70 hover:opacity-100')}>
                    <ProductImage p={p} view={v} />
                    <span className="sr-only">{v}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="p-5 pt-0 md:p-7 md:pl-2">
              <p className="label-caps text-ruby">{p.category} · {p.tone}</p>
              <DialogTitle className="mt-2 text-[26px] font-semibold leading-tight text-ruby">{p.styleName}</DialogTitle>
              <DialogDescription className="mt-1 text-[15px] text-espresso/75">{p.colourName}</DialogDescription>
              <p className="tabular mt-3 text-2xl font-bold">{money(priceOf(p))}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {siblingsOf(p, all).map((s) => (
                  <button key={s.id} type="button" onClick={() => setCurrent(s.id)} aria-label={s.colourName} aria-pressed={s.id === p.id} className={cx('rounded-full p-0.5', s.id === p.id ? 'ring-2 ring-ruby' : 'ring-1 ring-transparent hover:ring-espresso/30')}>
                    <Swatch fabric={s.fabric} className="size-8" />
                  </button>
                ))}
              </div>
              <div className="mt-5">
                <FitPicker fits={p.fits} value={fit} onChange={(f) => { setFit(f); setSize(null) }} />
              </div>
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[13px] font-semibold">Collar size</p>
                  <SizeGuideDialog />
                </div>
                <SizePicker product={p} fit={fit} value={size} onChange={(s) => { setSize(s); setErr('') }} />
                {err && <p className="mt-2 text-[13px] font-semibold text-ruby" role="alert">{err}</p>}
              </div>
              <div className="mt-6 flex items-center gap-3">
                <QtyStepper value={qty} onChange={setQty} />
                <Button size="lg" className="flex-1" onClick={add}>
                  Add to cart
                </Button>
              </div>
              <Link to={`/product/${p.slug}`} onClick={close} className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ruby underline-offset-4 hover:underline">
                Full details & 3D view <Icon.arrow className="size-4" />
              </Link>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
