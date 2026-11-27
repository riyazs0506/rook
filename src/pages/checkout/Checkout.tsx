import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AnimatePresence, motion } from 'framer-motion'
import type { Order, PaymentMethod } from '@/types'
import { useAllProducts, usePricing, useQuote } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { Button, ButtonLink, Container, EmptyState, Icon, Notice, Spinner } from '@/components/common/ui'
import { CartLineItem, CouponField, OrderSummary } from '@/components/cart/CartParts'
import { Crown } from '@/components/brand/Logo'
import { Swatch } from '@/components/products/ShirtArt'
import { useCart } from '@/store/cart'
import { useAuth } from '@/store/auth'
import { useOrders } from '@/store/orders'
import { mockPayment, newOrderId, type PaymentOutcome } from '@/services/mock'
import { notify } from '@/services/notify'
import { cx, dateLong, money, uid } from '@/utils/format'

const STATES = ['Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Kerala', 'Puducherry', 'Telangana', 'Maharashtra', 'Delhi', 'Gujarat', 'West Bengal', 'Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Odisha', 'Punjab', 'Haryana', 'Bihar', 'Assam', 'Goa', 'Other']

const schema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email'),
  line1: z.string().trim().min(4, 'Enter house / street'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'Enter your city'),
  state: z.string().min(2, 'Choose a state'),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code'),
})
type Form = z.infer<typeof schema>

const STEPS = ['Cart', 'Details', 'Address', 'Delivery', 'Payment', 'Review'] as const

const input = 'h-12 w-full rounded-xl bg-linen px-4 text-[16px] text-espresso placeholder:text-espresso/40 outline-none ring-1 ring-transparent transition focus:bg-cream focus:ring-ruby aria-[invalid=true]:ring-ruby/60'
function Field({ label, error, children, className = '' }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[13px] font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-[12.5px] font-semibold text-ruby" role="alert">{error}</span>}
    </label>
  )
}

const PAYMENTS: { id: PaymentMethod; label: string; note: string }[] = [
  { id: 'upi', label: 'UPI', note: 'GPay, PhonePe, Paytm — simulated' },
  { id: 'card', label: 'Credit / debit card', note: 'Simulated — no card details are requested' },
  { id: 'netbanking', label: 'Net banking', note: 'Simulated bank redirect' },
  { id: 'cod', label: 'Cash on delivery', note: 'Pay when it arrives (demo)' },
]

function useOnline() {
  const [on, setOn] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const a = () => setOn(true)
    const b = () => setOn(false)
    window.addEventListener('online', a)
    window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return on
}

export default function Checkout() {
  useSeo({ title: 'Checkout', noindex: true })
  const nav = useNavigate()
  const online = useOnline()
  const { lines, clear, delivery, setDelivery } = useCart()
  const { data: quote } = useQuote(lines)
  const { data: pricing } = usePricing()
  const { user, addresses, saveAddress } = useAuth()
  const addOrder = useOrders((s) => s.add)
  const [step, setStep] = useState(0)
  const [payment, setPayment] = useState<PaymentMethod>('upi')
  const [outcome, setOutcome] = useState<PaymentOutcome>('success')
  const [state, setState] = useState<'idle' | 'paying' | 'failed'>('idle')
  const [error, setError] = useState('')
  const [saveAddr, setSaveAddr] = useState(true)
  const [key] = useState(uid) // idempotency key — prevents duplicate demo orders
  const placed = useRef(false)
  const def = addresses.find((a) => a.isDefault) ?? addresses[0]

  const { register, trigger, getValues, setValue, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      fullName: def?.fullName ?? user?.name ?? '', phone: def?.phone ?? user?.phone ?? '', email: def?.email ?? user?.email ?? '',
      line1: def?.line1 ?? '', line2: def?.line2 ?? '', city: def?.city ?? '', state: def?.state ?? 'Tamil Nadu', pincode: def?.pincode ?? '',
    },
  })

  if (!lines.length && !placed.current) return <Navigate to="/cart" replace />

  const next = async () => {
    if (step === 1 && !(await trigger(['fullName', 'phone', 'email']))) return
    if (step === 2 && !(await trigger(['line1', 'city', 'state', 'pincode']))) return
    setStep((s) => Math.min(STEPS.length - 1, s + 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const place = async () => {
    if (!online) return setError('You’re offline. Checkout needs a connection.')
    if (!quote.valid) return setError('Your cart changed — please review it.')
    const existing = useOrders.getState().idempotency[key]
    if (existing) return nav(`/checkout/confirmation/${existing}`, { replace: true })
    setError('')
    setState('paying')
    try {
      const pay = payment === 'cod' ? { reference: 'cod' } : await mockPayment(outcome)
      const v = getValues()
      const now = new Date().toISOString()
      const order: Order = {
        id: newOrderId(),
        customerId: 'demo',
        createdAt: now,
        status: 'confirmed',
        history: [{ status: 'placed', at: now }, { status: 'confirmed', at: now }],
        lines,
        quote,
        address: { fullName: v.fullName, phone: v.phone, email: v.email, line1: v.line1, line2: v.line2, city: v.city, state: v.state, pincode: v.pincode },
        delivery,
        payment: { method: payment, status: payment === 'cod' ? 'cod' : 'paid', reference: pay.reference },
      }
      placed.current = true
      addOrder(order, key)
      if (saveAddr && user && !addresses.some((a) => a.line1 === v.line1 && a.pincode === v.pincode)) saveAddress({ ...order.address, label: 'Home', isDefault: addresses.length === 0 })
      notify('order_confirmed', { title: 'Your ROOK order has been confirmed.', body: `${order.id} · ${quote.shirtCount} shirt${quote.shirtCount === 1 ? '' : 's'} · ${money(quote.total)}`, url: `/account/orders/${order.id}` })
      if (payment !== 'cod') notify('payment_success', { title: 'Your payment was successful. Thank you for shopping with ROOK.', body: `Demo payment ${pay.reference} for ${order.id}.`, url: `/account/orders/${order.id}` })
      nav(`/checkout/confirmation/${order.id}`, { replace: true })
      clear()
    } catch (e) {
      setState('failed')
      setError((e as Error).message)
      notify('payment_failed', { title: 'Your demo payment didn’t go through', body: 'Nothing was charged. You can try again from checkout.', url: '/checkout' })
    }
  }

  const v = getValues()
  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <Link to="/cart" className="inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/65 hover:text-ruby"><Icon.back className="size-4" /> Back to cart</Link>
      <h1 className="mt-3 text-[34px] font-semibold text-ruby sm:text-5xl">Checkout</h1>
      <Notice className="mt-4 max-w-3xl">
        <strong>Demonstration checkout.</strong> No payment gateway is connected, no card or bank details are collected, and nothing is charged or shipped.
      </Notice>
      {!online && <Notice tone="warn" className="mt-3 max-w-3xl">You’re offline. You can review your order, but placing it needs a connection.</Notice>}

      <ol className="no-scrollbar mt-8 flex gap-2 overflow-x-auto" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step} aria-current={i === step ? 'step' : undefined} className={cx('flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition', i === step ? 'bg-ruby text-cream' : i < step ? 'bg-ruby/10 text-ruby hover:bg-ruby/15' : 'bg-linen text-espresso/50')}>
              <span className={cx('tabular grid size-5 place-items-center rounded-full text-[10.5px]', i === step ? 'bg-cream text-ruby' : i < step ? 'bg-ruby text-cream' : 'bg-espresso/10')}>{i < step ? <Icon.check className="size-3" /> : i + 1}</span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
        <div>
          <AnimatePresence mode="wait">
            <motion.section key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
              {step === 0 && (
                <>
                  <h2 className="text-xl font-semibold">1 · Review your cart</h2>
                  <ul className="mt-4 divide-y divide-espresso/10 border-y border-espresso/10">{lines.map((l) => <CartLineItem key={l.lineId} line={l} quote={quote} compact />)}</ul>
                  <div className="mt-5 max-w-md"><CouponField /></div>
                </>
              )}
              {step === 1 && (
                <>
                  <h2 className="text-xl font-semibold">2 · Your details</h2>
                  {!user && <p className="mt-2 text-[13.5px] text-espresso/70">Checking out as a guest. <Link to="/account/login?next=/checkout" className="font-semibold text-ruby underline">Sign in to the demo account</Link> to save addresses and track orders.</p>}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" error={errors.fullName?.message} className="sm:col-span-2"><input className={input} autoComplete="name" aria-invalid={!!errors.fullName} {...register('fullName')} /></Field>
                    <Field label="Mobile number" error={errors.phone?.message}><input className={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" aria-invalid={!!errors.phone} {...register('phone')} /></Field>
                    <Field label="Email" error={errors.email?.message}><input className={input} type="email" inputMode="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} /></Field>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <h2 className="text-xl font-semibold">3 · Delivery address</h2>
                  {addresses.length > 0 && (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {addresses.map((a) => (
                        <button key={a.id} type="button" onClick={() => (['line1', 'line2', 'city', 'state', 'pincode', 'fullName', 'phone'] as const).forEach((k) => setValue(k, a[k] ?? '', { shouldValidate: true }))} className="rounded-2xl bg-linen p-4 text-left text-[13px] ring-1 ring-transparent hover:ring-ruby">
                          <strong className="block text-[14px]">{a.label}{a.isDefault && ' · default'}</strong>
                          {a.line1}, {a.city} {a.pincode}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field label="House, street" error={errors.line1?.message} className="sm:col-span-2"><input className={input} autoComplete="address-line1" aria-invalid={!!errors.line1} {...register('line1')} /></Field>
                    <Field label="Area, landmark (optional)" className="sm:col-span-2"><input className={input} autoComplete="address-line2" {...register('line2')} /></Field>
                    <Field label="City" error={errors.city?.message}><input className={input} autoComplete="address-level2" aria-invalid={!!errors.city} {...register('city')} /></Field>
                    <Field label="PIN code" error={errors.pincode?.message}><input className={input} inputMode="numeric" autoComplete="postal-code" maxLength={6} aria-invalid={!!errors.pincode} {...register('pincode')} /></Field>
                    <Field label="State" error={errors.state?.message} className="sm:col-span-2">
                      <select className={input} autoComplete="address-level1" {...register('state')}>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
                    </Field>
                  </div>
                  {user && <label className="mt-4 flex items-center gap-2 text-[13.5px]"><input type="checkbox" className="size-4 accent-[#800102]" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} /> Save this address to my account</label>}
                </>
              )}
              {step === 3 && (
                <>
                  <h2 className="text-xl font-semibold">4 · Delivery option</h2>
                  <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Delivery option">
                    {pricing.delivery.map((d) => {
                      const free = d.freeAbove && quote.subtotal - quote.discount >= d.freeAbove
                      return (
                        <button key={d.id} type="button" role="radio" aria-checked={delivery === d.id} onClick={() => setDelivery(d.id)} className={cx('flex items-center gap-4 rounded-2xl p-4 text-left ring-1 transition', delivery === d.id ? 'bg-cream ring-2 ring-ruby' : 'bg-linen ring-transparent hover:ring-espresso/20')}>
                          <Icon.truck className="size-6 text-ruby" />
                          <span className="flex-1"><strong className="block text-[15px]">{d.label}</strong><span className="text-[13px] text-espresso/65">{d.eta}{d.freeAbove ? ` · free over ${money(d.freeAbove)}` : ''}</span></span>
                          <span className="tabular font-semibold">{free ? 'Free' : money(d.fee)}</span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-3 text-[12px] text-espresso/55">Delivery charges and times are demonstration values.</p>
                </>
              )}
              {step === 4 && (
                <>
                  <h2 className="text-xl font-semibold">5 · Payment method</h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                    {PAYMENTS.map((p) => (
                      <button key={p.id} type="button" role="radio" aria-checked={payment === p.id} onClick={() => setPayment(p.id)} className={cx('rounded-2xl p-4 text-left ring-1 transition', payment === p.id ? 'bg-cream ring-2 ring-ruby' : 'bg-linen ring-transparent hover:ring-espresso/20')}>
                        <strong className="block text-[15px]">{p.label}</strong>
                        <span className="text-[12.5px] text-espresso/65">{p.note}</span>
                      </button>
                    ))}
                  </div>
                  <Notice className="mt-4">This is a demonstration. You won’t be asked for UPI IDs, card numbers or bank logins.</Notice>
                </>
              )}
              {step === 5 && (
                <>
                  <h2 className="text-xl font-semibold">6 · Final order summary</h2>
                  <dl className="mt-5 grid gap-4 rounded-2xl bg-linen p-5 text-[14px] sm:grid-cols-2">
                    <div><dt className="text-espresso/60">Contact</dt><dd className="mt-1 font-semibold">{v.fullName}<br /><span className="font-medium">{v.phone} · {v.email}</span></dd></div>
                    <div><dt className="text-espresso/60">Deliver to</dt><dd className="mt-1">{v.line1}{v.line2 ? `, ${v.line2}` : ''}<br />{v.city}, {v.state} {v.pincode}</dd></div>
                    <div><dt className="text-espresso/60">Delivery</dt><dd className="mt-1">{pricing.delivery.find((d) => d.id === delivery)?.label}</dd></div>
                    <div><dt className="text-espresso/60">Payment</dt><dd className="mt-1">{PAYMENTS.find((p) => p.id === payment)?.label} (demo)</dd></div>
                  </dl>
                  {payment !== 'cod' && (
                    <fieldset className="mt-5 rounded-2xl border border-dashed border-espresso/20 p-4">
                      <legend className="px-1 text-[12.5px] font-semibold text-espresso/70">Demo: simulate the payment result</legend>
                      <div className="flex flex-wrap gap-2">
                        {(['success', 'failure'] as PaymentOutcome[]).map((o) => (
                          <button key={o} type="button" aria-pressed={outcome === o} onClick={() => setOutcome(o)} className={cx('h-9 rounded-full px-4 text-[13px] font-semibold capitalize', outcome === o ? 'bg-espresso text-cream' : 'bg-linen')}>
                            {o === 'success' ? 'Payment succeeds' : 'Payment fails'}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {state === 'failed' && (
                    <div className="mt-5 rounded-2xl bg-ruby/[0.08] p-5" role="alert">
                      <p className="flex items-center gap-2 font-semibold text-ruby"><Icon.alert className="size-5" /> Payment failed</p>
                      <p className="mt-1 text-[13.5px] text-espresso/80">{error}</p>
                    </div>
                  )}
                </>
              )}
            </motion.section>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? <Button variant="ghost" onClick={() => setStep((s) => s - 1)}><Icon.back className="size-4" /> Back</Button> : <span />}
            {step < STEPS.length - 1 ? (
              <Button size="lg" onClick={next} disabled={step === 0 && !quote.valid}>Continue <Icon.arrow className="size-4" /></Button>
            ) : (
              <Button size="lg" onClick={place} disabled={state === 'paying' || !online || !quote.valid}>
                {state === 'paying' ? <><Spinner /> Processing demo payment…</> : state === 'failed' ? 'Try again' : `Place demo order · ${money(quote.total)}`}
              </Button>
            )}
          </div>
          {error && state !== 'failed' && <p className="mt-3 text-right text-[13px] font-semibold text-ruby" role="alert">{error}</p>}
        </div>
        <div className="lg:sticky lg:top-[96px] lg:self-start">
          <OrderSummary quote={quote} />
        </div>
      </div>
    </Container>
  )
}

export function OrderConfirmation() {
  useSeo({ title: 'Order confirmed', noindex: true })
  const { orderId } = useParams()
  const order = useOrders((s) => s.orders.find((o) => o.id === orderId))
  const all = useAllProducts()
  if (!order)
    return (
      <Container>
        <EmptyState title="We couldn’t find that order" body="Demo orders live in this browser only." action={<ButtonLink to="/shop">Keep shopping</ButtonLink>} />
      </Container>
    )
  const byId = new Map(all.map((p) => [p.id, p]))
  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <div className="text-center">
        <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="mx-auto grid size-16 place-items-center rounded-full bg-ruby">
          <Crown className="h-auto w-9 text-cream" />
        </motion.span>
        <p className="label-caps mt-8 text-ruby">Order {order.id}</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-tight text-ruby sm:text-5xl">Thank you, {order.address.fullName.split(' ')[0]}.</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-espresso/75">Your demo order for {order.quote.shirtCount} shirt{order.quote.shirtCount === 1 ? '' : 's'} is confirmed — placed {dateLong(order.createdAt)}.</p>
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <OrderSummary quote={order.quote} title="Paid (demo)" />
        <div className="rounded-[24px] bg-linen p-6 text-[14px]">
          <p className="text-[17px] font-semibold">Delivery</p>
          <p className="mt-3">{order.address.fullName}<br />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />{order.address.city}, {order.address.state} {order.address.pincode}</p>
          <p className="mt-4 text-espresso/70">Estimated: 4–6 working days (demo)</p>
          <p className="mt-4 font-semibold">Shirts</p>
          <ul className="mt-2 space-y-1.5">
            {order.lines.flatMap((l) => (l.kind === 'single' ? [{ ...l, k: l.lineId }] : l.shirts.map((s, i) => ({ ...s, qty: 1, k: l.lineId + i })))).slice(0, 8).map((s) => {
              const p = byId.get(s.productId)
              return p ? <li key={s.k} className="flex items-center gap-2 text-[13px]"><Swatch fabric={p.fabric} className="size-4" />{p.styleName} · {p.colourName} · {s.size}{s.qty > 1 ? ` × ${s.qty}` : ''}</li> : null
            })}
          </ul>
        </div>
      </div>
      <Notice className="mt-6">Demo order stored in this browser. A confirmation email and app notification are shown as previews only — nothing was sent. See the notification in your <Link to="/account/notifications" className="font-semibold underline">notification centre</Link>.</Notice>
      <div className="mt-8 flex flex-col justify-center gap-3 xs:flex-row">
        <ButtonLink to={`/account/orders/${order.id}`}>Track this order</ButtonLink>
        <ButtonLink to="/shop" variant="secondary">Keep shopping</ButtonLink>
      </div>
    </Container>
  )
}
