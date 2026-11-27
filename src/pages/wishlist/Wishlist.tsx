import { useState } from 'react'
import type { CollarSize, Fit, Product } from '@/types'
import { useAllProducts } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { Button, ButtonLink, Container, EmptyState, Icon } from '@/components/common/ui'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { FitPicker, ProductCard, SizePicker } from '@/components/products/ProductBits'
import { useWishlist } from '@/store/wishlist'
import { useCart } from '@/store/cart'
import { useCloset } from '@/store/closet'
import { useToast } from '@/store/toast'

export default function Wishlist() {
  useSeo({ title: 'Wishlist', noindex: true })
  const { ids, remove } = useWishlist()
  const all = useAllProducts()
  const addSingle = useCart((s) => s.addSingle)
  const openDrawer = useCart((s) => s.openDrawer)
  const addManual = useCloset((s) => s.addManual)
  const toast = useToast((s) => s.show)
  const [moving, setMoving] = useState<Product | null>(null)
  const [fit, setFit] = useState<Fit>('regular')
  const [size, setSize] = useState<CollarSize | null>(null)
  const list = ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as Product[]

  const move = () => {
    if (!moving || !size) return
    addSingle(moving.id, size, fit)
    remove(moving.id)
    setMoving(null)
    openDrawer(true)
    toast({ title: 'Moved to cart', body: `${moving.styleName} · ${moving.colourName} · ${size}` })
  }

  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px] font-semibold text-ruby sm:text-5xl">Wishlist</h1>
          <p className="mt-2 text-[14px] text-espresso/65">{list.length ? `${list.length} saved shirt${list.length === 1 ? '' : 's'} · saved in this browser` : 'Saved in this browser'}</p>
        </div>
        {list.length > 0 && <ButtonLink to="/my-closet/shirts" variant="secondary"><Icon.closet className="size-4" /> See them in My Closet</ButtonLink>}
      </div>
      {list.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p) => (
            <div key={p.id}>
              <ProductCard p={p} compact />
              <div className="mt-3 grid gap-2">
                <Button size="sm" onClick={() => { setMoving(p); setFit(p.fits[0]); setSize(null) }}><Icon.bag className="size-4" /> Move to cart</Button>
                <div className="flex justify-between px-1">
                  <button className="text-[12.5px] font-semibold text-espresso/60 hover:text-ruby" onClick={() => { addManual(p.id); toast({ title: 'Added to your wardrobe', action: { label: 'Open closet', to: '/my-closet/shirts' } }) }}>Add to wardrobe</button>
                  <button className="text-[12.5px] font-semibold text-espresso/60 hover:text-ruby" onClick={() => remove(p.id)}>Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing saved yet" body="Tap the heart on any shirt to keep it here — then move it to your cart when you’re ready." action={<ButtonLink to="/shop">Browse shirts</ButtonLink>} />
      )}
      <Dialog open={!!moving} onOpenChange={(o) => !o && setMoving(null)}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
          {moving && (
            <>
              <DialogTitle className="text-xl font-semibold text-ruby">{moving.styleName} · {moving.colourName}</DialogTitle>
              <DialogDescription className="text-[13.5px] text-espresso/70">Choose a fit and collar size to move it to your cart.</DialogDescription>
              <FitPicker fits={moving.fits} value={fit} onChange={(f) => { setFit(f); setSize(null) }} />
              <SizePicker product={moving} fit={fit} value={size} onChange={setSize} />
              <Button size="lg" disabled={!size} onClick={move}>{size ? `Move to cart · collar ${size}` : 'Choose a collar size'}</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  )
}
