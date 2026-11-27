// Price and validity calculation for the bag — the one place totals are worked out.
import type { CartLine, Coupon, DeliveryOption, PricingConfig, Product, Quote, QuoteLine } from '@/types'
import { priceOf } from '@/store/studio'

export function couponResult(code: string | null | undefined, coupons: Coupon[], subtotal: number): { coupon?: Coupon; discount: number; error?: string } {
  if (!code) return { discount: 0 }
  const c = coupons.find((x) => x.code.toUpperCase() === code.trim().toUpperCase())
  if (!c || !c.active) return { discount: 0, error: 'That code isn’t valid.' }
  if (subtotal < c.minSubtotal) return { discount: 0, error: `Add ₹${(c.minSubtotal - subtotal).toLocaleString('en-IN')} more to use ${c.code}.` }
  const discount = c.kind === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value
  return { coupon: c, discount: Math.min(discount, subtotal) }
}

export function deliveryFee(opt: DeliveryOption | undefined, subtotalAfterDiscount: number) {
  if (!opt) return 0
  if (opt.freeAbove && subtotalAfterDiscount >= opt.freeAbove) return 0
  return opt.fee
}

export function computeQuote(
  lines: CartLine[],
  products: Product[],
  pricing: PricingConfig,
  opts: { coupons?: Coupon[]; coupon?: string | null; delivery?: DeliveryOption['id'] } = {},
): Quote {
  const byId = new Map(products.map((p) => [p.id, p]))
  const demand = new Map<string, number>()
  const key = (pid: string, size: number, fit: string) => `${pid}|${size}-${fit}`
  for (const l of lines) {
    if (l.kind === 'single') demand.set(key(l.productId, l.size, l.fit), (demand.get(key(l.productId, l.size, l.fit)) ?? 0) + l.qty)
    else for (const s of l.shirts) demand.set(key(s.productId, s.size, s.fit), (demand.get(key(s.productId, s.size, s.fit)) ?? 0) + l.qty)
  }
  const stockIssue = (pid: string, size: number, fit: string): string | null => {
    const p = byId.get(pid)
    if (!p || p.status !== 'active') return 'This shirt is no longer available.'
    if (!p.fits.includes(fit as never)) return `${p.styleName} ${p.colourName} isn’t made in ${fit} fit.`
    const have = p.stock[`${size}-${fit}`] ?? 0
    const want = demand.get(key(pid, size, fit)) ?? 0
    if (have === 0) return `${p.styleName} ${p.colourName} · ${size} ${fit} is sold out.`
    if (want > have) return `Only ${have} left of ${p.styleName} ${p.colourName} · ${size} ${fit}.`
    return null
  }

  const out: QuoteLine[] = lines.map((l) => {
    if (l.kind === 'single') {
      const p = byId.get(l.productId)
      const unit = p ? priceOf(p, pricing) : pricing.single
      const issues = [stockIssue(l.productId, l.size, l.fit)].filter(Boolean) as string[]
      return { lineId: l.lineId, unitPrice: unit, total: unit * l.qty, issues }
    }
    const tier = pricing.tiers.find((t) => t.size === l.packSize)
    const issues: string[] = []
    if (!tier) issues.push('This pack size is no longer offered.')
    if (l.shirts.length !== l.packSize) issues.push(`This box needs ${l.packSize} shirts — it has ${l.shirts.length}.`)
    for (const s of l.shirts) {
      const p = byId.get(s.productId)
      if (p && !p.bundleEligible) issues.push(`${p.styleName} ${p.colourName} can’t go in a box.`)
      const si = stockIssue(s.productId, s.size, s.fit)
      if (si && !issues.includes(si)) issues.push(si)
    }
    const price = tier?.price ?? 0
    return { lineId: l.lineId, unitPrice: price, total: price * l.qty, issues }
  })

  const subtotal = out.reduce((a, l) => a + l.total, 0)
  const cr = couponResult(opts.coupon, opts.coupons ?? [], subtotal)
  const deliveryOpt = pricing.delivery.find((d) => d.id === (opts.delivery ?? 'standard'))
  const delivery = lines.length ? deliveryFee(deliveryOpt, subtotal - cr.discount) : 0
  return {
    lines: out,
    subtotal,
    discount: cr.discount,
    coupon: cr.coupon?.code,
    delivery,
    total: subtotal - cr.discount + delivery,
    shirtCount: lines.reduce((a, l) => a + (l.kind === 'single' ? l.qty : l.shirts.length * l.qty), 0),
    valid: lines.length > 0 && out.every((l) => l.issues.length === 0),
  }
}
