import { Link } from 'react-router-dom'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ButtonLink, Icon } from '@/components/common/ui'
import { cartCount, useCart } from '@/store/cart'
import { useQuote, usePricing } from '@/hooks/useCatalog'
import { money } from '@/utils/format'
import { CartLineItem } from './CartParts'

export function CartDrawer() {
  const { lines, drawerOpen, openDrawer } = useCart()
  const { data: quote } = useQuote(lines)
  const { data: pricing } = usePricing()
  const n = cartCount(lines)
  const free = pricing.delivery.find((d) => d.id === 'standard')?.freeAbove
  const toFree = free ? free - (quote.subtotal - quote.discount) : 0
  return (
    <Sheet open={drawerOpen} onOpenChange={openDrawer}>
      <SheetContent side="right" className="pb-safe pt-safe gap-0 bg-cream p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="border-b border-espresso/10 px-5 py-4">
          <SheetTitle className="text-xl font-semibold text-ruby">Your cart</SheetTitle>
          <SheetDescription className="text-[13px] text-espresso/65">{n ? `${n} shirt${n === 1 ? '' : 's'}` : 'Nothing here yet'}</SheetDescription>
        </SheetHeader>
        {lines.length ? (
          <>
            {free && toFree > 0 && (
              <p className="bg-linen px-5 py-2.5 text-[12.5px] text-cocoa">
                Add <strong className="text-ruby">{money(toFree)}</strong> more for free standard delivery (demo rate).
              </p>
            )}
            <ul className="flex-1 divide-y divide-espresso/10 overflow-y-auto px-5">
              {lines.map((l) => <CartLineItem key={l.lineId} line={l} quote={quote} compact />)}
            </ul>
            <div className="border-t border-espresso/10 bg-linen/60 px-5 py-4">
              <div className="tabular flex items-baseline justify-between text-[15px]">
                <span className="font-semibold">Subtotal</span>
                <span className="text-xl font-bold text-ruby">{money(quote.subtotal - quote.discount)}</span>
              </div>
              <p className="mt-0.5 text-[12px] text-espresso/55">Delivery and coupons at checkout · Prices include all taxes</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <ButtonLink to="/cart" variant="secondary" onClick={() => openDrawer(false)}>View cart</ButtonLink>
                <ButtonLink to="/checkout" onClick={() => openDrawer(false)} className={quote.valid ? '' : 'pointer-events-none opacity-45'} aria-disabled={!quote.valid}>
                  Checkout
                </ButtonLink>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <Icon.bag className="size-10 text-ruby/70" />
            <p className="mt-4 text-lg font-semibold text-ruby">Your cart is empty</p>
            <p className="mt-2 text-[14px] text-espresso/70">Pick a single shirt, or build a Rook Box of 3, 5, 7 or 10.</p>
            <div className="mt-6 flex flex-col gap-2">
              <ButtonLink to="/shop" onClick={() => openDrawer(false)}>Shop shirts</ButtonLink>
              <Link to="/rook-box" onClick={() => openDrawer(false)} className="py-2 text-[13px] font-semibold text-ruby">Build a Rook Box</Link>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
