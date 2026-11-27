import { Link } from 'react-router-dom'
import { useQuote } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { ButtonLink, Container, EmptyState, Icon, Notice } from '@/components/common/ui'
import { CartLineItem, CouponField, OrderSummary } from '@/components/cart/CartParts'
import { RecentlyViewed } from '@/components/products/Catalog'
import { useCart } from '@/store/cart'

export default function Cart() {
  useSeo({ title: 'Your cart', noindex: true })
  const lines = useCart((s) => s.lines)
  const clear = useCart((s) => s.clear)
  const { data: quote } = useQuote(lines)

  if (!lines.length)
    return (
      <Container className="pb-20">
        <EmptyState
          title="Your cart is empty"
          body="Pick a single shirt, or build a Rook Box of 3, 5, 7 or 10 at maker’s price."
          action={
            <div className="flex flex-col gap-3 xs:flex-row">
              <ButtonLink to="/shop">Shop shirts</ButtonLink>
              <ButtonLink to="/rook-box" variant="secondary">Build a Rook Box</ButtonLink>
            </div>
          }
        />
        <RecentlyViewed />
      </Container>
    )

  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-[34px] font-semibold text-ruby sm:text-5xl">Your cart</h1>
        <button onClick={clear} className="text-[13px] font-semibold text-espresso/60 hover:text-ruby">Empty cart</button>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div>
          <ul className="divide-y divide-espresso/10 border-y border-espresso/10">
            {lines.map((l) => <CartLineItem key={l.lineId} line={l} quote={quote} />)}
          </ul>
          <p className="mt-4 text-[13px] text-espresso/60">Your cart is saved in this browser, so it’s still here after a refresh.</p>
        </div>
        <div className="lg:sticky lg:top-[96px] lg:self-start">
          <OrderSummary quote={quote}>
            <div className="mt-5"><CouponField /></div>
            {!quote.valid && <Notice tone="warn" className="mt-5">Some items need attention before checkout.</Notice>}
            <ButtonLink to="/checkout" size="lg" className={`mt-6 w-full ${quote.valid ? '' : 'pointer-events-none opacity-45'}`} aria-disabled={!quote.valid}>
              Checkout <Icon.arrow className="size-4" />
            </ButtonLink>
            <Link to="/rook-box" className="mt-3 block text-center text-[13px] font-semibold text-espresso/65 hover:text-ruby">Add another Rook Box</Link>
          </OrderSummary>
        </div>
      </div>
    </Container>
  )
}
