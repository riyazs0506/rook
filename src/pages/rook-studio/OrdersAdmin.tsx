import { useShallow } from 'zustand/react/shallow'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { OrderStatus } from '@/types'
import { useOrders } from '@/store/orders'
import { useStudio } from '@/store/studio'
import { useAuth } from '@/store/auth'
import { useToast } from '@/store/toast'
import { SAMPLE_CUSTOMERS } from '@/data/samples'
import { notify, type EventKey } from '@/services/notify'
import { Button, ButtonLink, EmptyState, Icon } from '@/components/common/ui'
import { Swatch } from '@/components/products/ShirtArt'
import { OrderTimeline, StatusBadge } from '@/pages/account/AccountPages'
import { cx, dateLong, dateTime, money, STATUS_LABEL } from '@/utils/format'
import { Card, field, SampleTag, StudioHeader, td, th } from './StudioKit'

const FLOW: OrderStatus[] = ['placed', 'confirmed', 'processing', 'packed', 'dispatched', 'out_for_delivery', 'delivered']
const EVENT: Partial<Record<OrderStatus, { key: EventKey; title: string }>> = {
  confirmed: { key: 'order_confirmed', title: 'Your ROOK order has been confirmed.' },
  processing: { key: 'order_processing', title: 'We’re preparing your ROOK order.' },
  packed: { key: 'order_processing', title: 'Your ROOK order is packed.' },
  dispatched: { key: 'order_dispatched', title: 'Your ROOK package is on its way.' },
  out_for_delivery: { key: 'out_for_delivery', title: 'Your ROOK order is arriving soon.' },
  delivered: { key: 'order_delivered', title: 'Your ROOK order has been delivered.' },
  cancelled: { key: 'order_cancelled', title: 'Your ROOK order was cancelled.' },
}

export function OrdersAdmin() {
  const orders = useOrders((s) => s.orders)
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | OrderStatus>('all')
  const list = orders.filter((o) => (status === 'all' || o.status === status) && `${o.id} ${o.address.fullName} ${o.address.city}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <StudioHeader title="Orders" intro={<>{orders.length} orders — sample orders plus demo orders placed in this browser. <SampleTag /></>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, customer or city" aria-label="Search orders" className={cx(field, 'max-w-xs bg-cream')} />
        <select value={status} onChange={(e) => setStatus(e.target.value as never)} className={cx(field, 'w-auto bg-cream')} aria-label="Status">
          <option value="all">All statuses</option>
          {[...FLOW, 'cancelled' as const].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:hidden">
        {list.map((o) => (
          <Link key={o.id} to={`/rook-studio/orders/${o.id}`} className="rounded-2xl bg-cream p-4 ring-1 ring-espresso/[0.07]">
            <div className="flex items-center justify-between"><strong className="text-[14px]">{o.id}</strong><StatusBadge s={o.status} /></div>
            <p className="mt-1 text-[12.5px] text-espresso/60">{o.address.fullName} · {o.address.city} · {dateLong(o.createdAt)}</p>
            <p className="tabular mt-1 text-[14px] font-semibold">{money(o.quote.total)} · {o.quote.shirtCount} shirts</p>
          </Link>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl bg-cream ring-1 ring-espresso/[0.07] md:block">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-espresso/10"><tr><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Customer</th><th className={th}>Items</th><th className={th}>Payment</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead>
          <tbody className="divide-y divide-espresso/[0.07]">
            {list.map((o) => (
              <tr key={o.id} className="cursor-pointer hover:bg-linen/60" onClick={() => nav(`/rook-studio/orders/${o.id}`)}>
                <td className={cx(td, 'font-semibold')}><Link to={`/rook-studio/orders/${o.id}`} onClick={(e) => e.stopPropagation()}>{o.id}</Link>{o.customerId === 'demo' && !o.sample && <span className="ml-2 rounded bg-ruby/10 px-1.5 text-[10.5px] text-ruby">this browser</span>}</td>
                <td className={td}>{dateLong(o.createdAt)}</td>
                <td className={td}>{o.address.fullName}<span className="block text-[12px] text-espresso/55">{o.address.city}</span></td>
                <td className={cx(td, 'tabular')}>{o.quote.shirtCount} shirts</td>
                <td className={cx(td, 'uppercase')}>{o.payment.method}</td>
                <td className={cx(td, 'tabular font-semibold')}>{money(o.quote.total)}</td>
                <td className={td}><StatusBadge s={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!list.length && <EmptyState title="No orders match" />}
    </div>
  )
}

export function OrderAdminDetail() {
  const { orderId } = useParams()
  const o = useOrders((s) => s.orders.find((x) => x.id === orderId))
  const setStatus = useOrders((s) => s.setStatus)
  const products = useStudio((s) => s.products)
  const log = useStudio((s) => s.log)
  const toast = useToast((s) => s.show)
  const [note, setNote] = useState('')
  if (!o) return <EmptyState title="Order not found" action={<ButtonLink to="/rook-studio/orders">Back to orders</ButtonLink>} />
  const byId = new Map(products.map((p) => [p.id, p]))
  const idx = FLOW.indexOf(o.status)
  const next = idx >= 0 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null
  const update = (s: OrderStatus) => {
    setStatus(o.id, s, note || undefined)
    log('Order status', `${o.id} → ${STATUS_LABEL[s]}`)
    const ev = EVENT[s]
    if (ev && o.customerId === 'demo') notify(ev.key, { title: ev.title, body: `Order ${o.id}${s === 'dispatched' ? ' left the workshop with Demo Courier.' : '.'}`, url: `/account/orders/${o.id}` })
    toast({ title: `Marked as ${STATUS_LABEL[s].toLowerCase()}`, body: o.customerId === 'demo' ? 'The demo customer got an in-app notification.' : 'Sample customer — no notification shown.' })
    setNote('')
  }
  const customer = SAMPLE_CUSTOMERS.find((c) => c.id === o.customerId)
  return (
    <div>
      <Link to="/rook-studio/orders" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/65 hover:text-ruby"><Icon.back className="size-4" /> Orders</Link>
      <StudioHeader title={`Order ${o.id}`} intro={`${dateTime(o.createdAt)} · ${o.sample ? 'sample order' : 'placed in this browser'}`}><StatusBadge s={o.status} /></StudioHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card title="Update status">
            <div className="flex flex-wrap gap-2">
              {next && <Button onClick={() => update(next)}>Mark as {STATUS_LABEL[next].toLowerCase()} <Icon.arrow className="size-4" /></Button>}
              {!['delivered', 'cancelled'].includes(o.status) && <Button variant="secondary" onClick={() => update('cancelled')}>Cancel order</Button>}
              {['delivered', 'cancelled'].includes(o.status) && <p className="text-[13px] text-espresso/60">This order is {STATUS_LABEL[o.status].toLowerCase()}.</p>}
            </div>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note for the timeline" aria-label="Status note" className={cx(field, 'mt-3')} />
          </Card>
          <Card title="Items">
            <ul className="divide-y divide-espresso/10">
              {o.lines.map((l) => (
                <li key={l.lineId} className="py-3 text-[13.5px]">
                  {l.kind === 'single' ? (() => { const p = byId.get(l.productId); return <div className="flex items-center gap-3">{p && <Swatch fabric={p.fabric} className="size-6" />}<span className="flex-1">{p?.styleName} · {p?.colourName} · {l.size} {l.fit} × {l.qty}</span></div> })() : (
                    <div>
                      <strong>Rook Box of {l.packSize}{l.qty > 1 && ` × ${l.qty}`}</strong>
                      <ol className="mt-2 grid gap-1 sm:grid-cols-2">{l.shirts.map((s, i) => { const p = byId.get(s.productId); return <li key={i} className="flex items-center gap-2 text-[12.5px] text-espresso/75">{p && <Swatch fabric={p.fabric} className="size-4" />}{i + 1}. {p?.colourName} {p?.styleName} · {s.size} {s.fit}</li> })}</ol>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <dl className="tabular mt-3 space-y-1 border-t border-espresso/10 pt-3 text-[13.5px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.quote.subtotal)}</dd></div>
              {o.quote.discount > 0 && <div className="flex justify-between text-ruby"><dt>Discount {o.quote.coupon}</dt><dd>−{money(o.quote.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{o.quote.delivery ? money(o.quote.delivery) : 'Free'}</dd></div>
              <div className="flex justify-between text-[15px] font-bold"><dt>Total</dt><dd>{money(o.quote.total)}</dd></div>
            </dl>
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <Card title="Customer">
            <p className="text-[14px] font-semibold">{o.address.fullName}</p>
            <p className="text-[13px] text-espresso/65">{o.address.email} · {o.address.phone}</p>
            <p className="mt-3 text-[13px]">{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ''}<br />{o.address.city}, {o.address.state} {o.address.pincode}</p>
            {customer && <Link to={`/rook-studio/customers/${customer.id}`} className="mt-3 inline-block text-[13px] font-semibold text-ruby">View customer</Link>}
            <p className="mt-3 text-[12.5px] text-espresso/60">Payment: {o.payment.method.toUpperCase()} · {o.payment.status} · {o.payment.reference}</p>
          </Card>
          <Card title="Timeline"><OrderTimeline o={o} /></Card>
        </div>
      </div>
    </div>
  )
}

export function CustomersAdmin() {
  const orders = useOrders((s) => s.orders)
  const user = useAuth((s) => s.user)
  const [q, setQ] = useState('')
  const rows = [
    ...(user ? [{ id: 'demo', name: `${user.name} (demo account)`, email: user.email, city: '—', joinedAt: user.joinedAt, newsletter: false }] : []),
    ...SAMPLE_CUSTOMERS,
  ].filter((c) => `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <StudioHeader title="Customers" intro={<>Sample customers for the demonstration. <SampleTag /></>} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers" aria-label="Search customers" className={cx(field, 'mb-4 max-w-xs bg-cream')} />
      <div className="overflow-x-auto rounded-2xl bg-cream ring-1 ring-espresso/[0.07]">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-espresso/10"><tr><th className={th}>Customer</th><th className={th}>City</th><th className={th}>Joined</th><th className={th}>Orders</th><th className={th}>Spent</th><th className={th}>Newsletter</th></tr></thead>
          <tbody className="divide-y divide-espresso/[0.07]">
            {rows.map((c) => {
              const os = orders.filter((o) => o.customerId === c.id)
              return (
                <tr key={c.id} className="hover:bg-linen/60">
                  <td className={td}><Link to={`/rook-studio/customers/${c.id}`} className="font-semibold hover:text-ruby">{c.name}</Link><span className="block text-[12px] text-espresso/55">{c.email}</span></td>
                  <td className={td}>{c.city}</td>
                  <td className={td}>{dateLong(c.joinedAt)}</td>
                  <td className={cx(td, 'tabular')}>{os.length}</td>
                  <td className={cx(td, 'tabular')}>{money(os.reduce((a, o) => a + o.quote.total, 0))}</td>
                  <td className={td}>{c.newsletter ? 'Subscribed' : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function CustomerDetail() {
  const { customerId } = useParams()
  const orders = useOrders(useShallow((s) => s.orders.filter((o) => o.customerId === customerId)))
  const user = useAuth((s) => s.user)
  const c = customerId === 'demo' && user ? { name: user.name, email: user.email, phone: user.phone, city: '—', joinedAt: user.joinedAt, newsletter: false } : SAMPLE_CUSTOMERS.find((x) => x.id === customerId)
  if (!c) return <EmptyState title="Customer not found" action={<ButtonLink to="/rook-studio/customers">Back</ButtonLink>} />
  const spent = orders.reduce((a, o) => a + o.quote.total, 0)
  return (
    <div>
      <Link to="/rook-studio/customers" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/65 hover:text-ruby"><Icon.back className="size-4" /> Customers</Link>
      <StudioHeader title={c.name} intro={`${c.email}${c.phone ? ` · ${c.phone}` : ''} · ${c.city}`} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card title="Profile">
          <dl className="space-y-2 text-[13.5px]">
            <div className="flex justify-between"><dt className="text-espresso/60">Joined</dt><dd>{dateLong(c.joinedAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-espresso/60">Orders</dt><dd className="tabular">{orders.length}</dd></div>
            <div className="flex justify-between"><dt className="text-espresso/60">Total spent</dt><dd className="tabular">{money(spent)}</dd></div>
            <div className="flex justify-between"><dt className="text-espresso/60">Average order</dt><dd className="tabular">{orders.length ? money(Math.round(spent / orders.length)) : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-espresso/60">Newsletter</dt><dd>{c.newsletter ? 'Subscribed' : 'No'}</dd></div>
          </dl>
          <p className="mt-4"><SampleTag /></p>
        </Card>
        <Card title="Order history">
          <ul className="divide-y divide-espresso/10">
            {orders.map((o) => (
              <li key={o.id}><Link to={`/rook-studio/orders/${o.id}`} className="flex items-center gap-3 py-2.5 text-[13.5px] hover:text-ruby"><strong className="flex-1">{o.id}</strong><span className="text-espresso/60">{dateLong(o.createdAt)}</span><StatusBadge s={o.status} /><span className="tabular w-20 text-right font-semibold">{money(o.quote.total)}</span></Link></li>
            ))}
          </ul>
          {!orders.length && <p className="text-[13px] text-espresso/60">No orders yet.</p>}
        </Card>
      </div>
    </div>
  )
}
