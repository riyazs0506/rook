import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { CartLine, CollarSize, Fit, Product, Quote } from '@/types'
import { useAllProducts, usePricing } from '@/hooks/useCatalog'
import { useCart } from '@/store/cart'
import { useBox } from '@/store/box'
import { useStudio } from '@/store/studio'
import { couponResult } from '@/services/pricing'
import { stockOf } from '@/services/catalog'
import { Icon } from '@/components/common/ui'
import { QtyStepper } from '@/components/products/ProductBits'
import { FoldedShirt, Swatch } from '@/components/products/ShirtArt'
import { Tower } from '@/components/rook-box/Tower'
import { cx, money, perShirt } from '@/utils/format'

const select = 'h-9 rounded-full bg-linen px-3 text-[13px] font-semibold text-espresso outline-none focus-visible:ring-2 focus-visible:ring-ruby'

export function CartLineItem({ line, quote, compact = false }: { line: CartLine; quote?: Quote; compact?: boolean }) {
  const all = useAllProducts()
  const byId = new Map(all.map((p) => [p.id, p]))
  const { setQty, remove, updateSingle, openDrawer } = useCart()
  const loadBox = useBox((s) => s.load)
  const nav = useNavigate()
  const q = quote?.lines.find((l) => l.lineId === line.lineId)

  if (line.kind === 'single') {
    const p = byId.get(line.productId)
    return (
      <li className={cx('flex gap-4', compact ? 'py-4' : 'py-6')}>
        <Link to={p ? `/product/${p.slug}` : '#'} onClick={() => openDrawer(false)} className={cx('grid shrink-0 place-items-center rounded-2xl bg-linen', compact ? 'size-20' : 'size-24 sm:size-28')}>
          {p && <FoldedShirt fabric={p.fabric} band={false} className={compact ? 'size-16' : 'size-20 sm:size-24'} />}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="label-caps !text-[9.5px] text-espresso/55">Single shirt</p>
              <p className="mt-1 truncate text-[15px] font-semibold">{p ? `${p.styleName} · ${p.colourName}` : 'Shirt'}</p>
            </div>
            <p className="tabular shrink-0 text-[15px] font-semibold">{q ? money(q.total) : '—'}</p>
          </div>
          {p && (
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor={`sz-${line.lineId}`}>Collar size</label>
              <select id={`sz-${line.lineId}`} className={select} value={line.size} onChange={(e) => updateSingle(line.lineId, { size: Number(e.target.value) as CollarSize })}>
                {p.sizes.map((s) => (
                  <option key={s} value={s} disabled={stockOf(p, s, line.fit) === 0}>
                    Collar {s}{stockOf(p, s, line.fit) === 0 ? ' — sold out' : ''}
                  </option>
                ))}
              </select>
              {p.fits.length > 1 && (
                <>
                  <label className="sr-only" htmlFor={`fit-${line.lineId}`}>Fit</label>
                  <select id={`fit-${line.lineId}`} className={select} value={line.fit} onChange={(e) => updateSingle(line.lineId, { fit: e.target.value as Fit })}>
                    {p.fits.map((f) => <option key={f} value={f}>{f === 'slim' ? 'Slim fit' : 'Regular fit'}</option>)}
                  </select>
                </>
              )}
            </div>
          )}
          {q?.issues.map((i) => <p key={i} className="mt-2 text-[13px] font-semibold text-ruby" role="alert">{i}</p>)}
          <div className="mt-auto flex items-center justify-between pt-3">
            <QtyStepper small value={line.qty} onChange={(n) => setQty(line.lineId, n)} />
            <button onClick={() => remove(line.lineId)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/60 hover:text-ruby">
              <Icon.trash className="size-4" /> Remove
            </button>
          </div>
        </div>
      </li>
    )
  }

  return (
    <li className={compact ? 'py-4' : 'py-6'}>
      <div className="flex gap-4">
        <div className={cx('flex shrink-0 flex-col justify-end rounded-2xl bg-box-ruby p-3 text-cream', compact ? 'size-20' : 'size-24 sm:size-28')}>
          <Tower packSize={line.packSize} items={line.shirts.map((s, i) => ({ key: String(i), fabric: byId.get(s.productId)?.fabric ?? { kind: 'solid', base: '#eee' } }))} slabClass="h-[4px] sm:h-[5px]" showEmpty={false} className="[&>div:first-child]:mb-0.5 [&>div:first-child]:h-3 [&_ol]:gap-[2px]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="label-caps !text-[9.5px] text-ruby">Rook Box</p>
              <p className="mt-1 text-[15px] font-semibold">Box of {line.packSize} shirts</p>
              {q && <p className="tabular text-[13px] text-espresso/65">{money(perShirt(q.unitPrice, line.packSize))} a shirt</p>}
            </div>
            <p className="tabular shrink-0 text-[15px] font-semibold">{q ? money(q.total) : '—'}</p>
          </div>
          <details className="group mt-2">
            <summary className="cursor-pointer list-none text-[13px] font-semibold text-ruby">
              <span className="group-open:hidden">Show the {line.packSize} shirts</span>
              <span className="hidden group-open:inline">Hide shirts</span>
            </summary>
            <ol className="mt-3 space-y-2">
              {line.shirts.map((s, i) => {
                const sp = byId.get(s.productId)
                return (
                  <li key={i} className="flex items-center gap-2.5 text-[13px]">
                    <span className="tabular w-4 text-espresso/45">{i + 1}</span>
                    {sp && <Swatch fabric={sp.fabric} className="size-5" />}
                    <span className="min-w-0 flex-1 truncate">{sp ? `${sp.styleName} · ${sp.colourName}` : '—'}</span>
                    <span className="tabular shrink-0 text-espresso/65">{s.size} · <span className="capitalize">{s.fit}</span></span>
                  </li>
                )
              })}
            </ol>
          </details>
          {q?.issues.map((i) => <p key={i} className="mt-2 text-[13px] font-semibold text-ruby" role="alert">{i}</p>)}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <QtyStepper small value={line.qty} onChange={(n) => setQty(line.lineId, n)} max={5} />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  loadBox(line.packSize, line.shirts, line.lineId)
                  openDrawer(false)
                  nav('/rook-box')
                }}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/70 hover:text-ruby"
              >
                <Icon.edit className="size-4" /> Edit box
              </button>
              <button onClick={() => remove(line.lineId)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/60 hover:text-ruby">
                <Icon.trash className="size-4" /> Remove
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

export function CouponField() {
  const coupons = useStudio((s) => s.coupons)
  const { coupon, setCoupon, lines } = useCart()
  const [code, setCode] = useState(coupon ?? '')
  const [msg, setMsg] = useState<string | null>(null)
  const products = useAllProducts()
  const { data: pricing } = usePricing()
  const subtotal = lines.reduce((a, l) => {
    if (l.kind === 'single') {
      const p = products.find((x) => x.id === l.productId)
      return a + (p?.price ?? pricing.single) * l.qty
    }
    return a + (pricing.tiers.find((t) => t.size === l.packSize)?.price ?? 0) * l.qty
  }, 0)
  const apply = () => {
    const r = couponResult(code, coupons, subtotal)
    if (r.error) {
      setMsg(r.error)
      setCoupon(null)
    } else {
      setMsg(null)
      setCoupon(r.coupon!.code)
    }
  }
  if (coupon) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-[13px]">
        <span>
          <strong className="text-ruby">{coupon}</strong> applied
        </span>
        <button className="font-semibold text-espresso/60 hover:text-ruby" onClick={() => { setCoupon(null); setCode('') }}>
          Remove
        </button>
      </div>
    )
  }
  return (
    <div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); apply() }}>
        <label htmlFor="coupon" className="sr-only">Coupon code</label>
        <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="h-11 min-w-0 flex-1 rounded-full bg-cream px-4 text-[15px] uppercase tracking-wide outline-none ring-1 ring-espresso/10 focus:ring-ruby" />
        <button type="submit" className="h-11 rounded-full bg-espresso px-5 text-[13px] font-semibold text-cream disabled:opacity-40" disabled={!code}>Apply</button>
      </form>
      {msg && <p className="mt-2 text-[12.5px] font-semibold text-ruby" role="alert">{msg}</p>}
      <p className="mt-2 text-[11.5px] text-espresso/55">Demo codes: ROOKFIRST (10% over ₹999) · MAKER100 (₹100 off over ₹1,999)</p>
    </div>
  )
}

export function OrderSummary({ quote, children, title = 'Order summary', showDelivery = true }: { quote: Quote; children?: ReactNode; title?: string; showDelivery?: boolean }) {
  return (
    <div className="rounded-[24px] bg-linen p-6">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <dl className="tabular mt-5 space-y-3 text-[14px]">
        <div className="flex justify-between"><dt className="text-espresso/70">Shirts</dt><dd>{quote.shirtCount}</dd></div>
        <div className="flex justify-between"><dt className="text-espresso/70">Subtotal</dt><dd>{money(quote.subtotal)}</dd></div>
        {quote.discount > 0 && <div className="flex justify-between text-ruby"><dt>Discount {quote.coupon && `(${quote.coupon})`}</dt><dd>−{money(quote.discount)}</dd></div>}
        {showDelivery && <div className="flex justify-between"><dt className="text-espresso/70">Delivery <span className="text-[11px]">(demo rate)</span></dt><dd>{quote.delivery === 0 ? 'Free' : money(quote.delivery)}</dd></div>}
        <div className="flex items-baseline justify-between border-t border-espresso/10 pt-4">
          <dt className="text-[15px] font-semibold">Total</dt>
          <dd className="text-2xl font-bold text-ruby">{money(quote.total)}</dd>
        </div>
        <p className="text-right text-[12px] text-espresso/55">Prices include all taxes</p>
      </dl>
      {children}
    </div>
  )
}

export function MiniProductRow({ p, right }: { p: Product; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-linen">
        <FoldedShirt fabric={p.fabric} band={false} className="size-12" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">{p.styleName}</p>
        <p className="text-[12.5px] text-espresso/60">{p.colourName}</p>
      </div>
      {right}
    </div>
  )
}
