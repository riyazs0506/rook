import { useShallow } from 'zustand/react/shallow'
import { useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import type { NotificationPrefs, Order, OrderStatus, SavedAddress } from '@/types'
import { useSeo } from '@/hooks/useSeo'
import { useAllProducts } from '@/hooks/useCatalog'
import { useInstall, isIOS, isStandalone } from '@/hooks/useInstall'
import { Button, ButtonLink, Container, EmptyState, Icon, Notice } from '@/components/common/ui'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { EmailPreview } from '@/components/common/EmailPreview'
import { IosInstallSteps } from '@/components/common/PwaPrompts'
import { Swatch } from '@/components/products/ShirtArt'
import type { TemplateKey } from '@/services/email'
import { pushSupported, requestPushPermission, showDevicePreview } from '@/services/notify'
import { resetAllDemoData } from '@/services/storage'
import { useAuth } from '@/store/auth'
import { useOrders } from '@/store/orders'
import { useCart } from '@/store/cart'
import { useWishlist } from '@/store/wishlist'
import { useCloset } from '@/store/closet'
import { unreadCount, useNotifications } from '@/store/notifications'
import { useToast } from '@/store/toast'
import { cx, dateLong, dateTime, money, STATUS_LABEL } from '@/utils/format'

const NAV: [string, string, keyof typeof Icon][] = [
  ['/account', 'Overview', 'user'],
  ['/account/orders', 'My orders', 'receipt'],
  ['/account/profile', 'Profile', 'edit'],
  ['/account/addresses', 'Saved addresses', 'map'],
  ['/wishlist', 'Wishlist', 'heart'],
  ['/my-closet', 'My Closet', 'closet'],
  ['/account/notifications', 'Notifications', 'bell'],
  ['/account/settings', 'Notification preferences', 'filter'],
  ['/account/email-previews', 'Email previews', 'mail'],
]

export function AccountLayout() {
  const { user, signOut } = useAuth()
  const loc = useLocation()
  const unread = useNotifications((s) => unreadCount(s.items))
  if (!user) return <Navigate to={`/account/login?next=${encodeURIComponent(loc.pathname)}`} replace />
  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
        <aside>
          <div className="flex items-center gap-3 rounded-2xl bg-linen p-4">
            <span className="grid size-11 place-items-center rounded-full bg-ruby text-[16px] font-bold text-cream">{user.name.slice(0, 1)}</span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold">{user.name}</p>
              <p className="truncate text-[12.5px] text-espresso/60">{user.email}</p>
            </div>
          </div>
          <nav className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:block lg:space-y-0.5 lg:px-0" aria-label="Account">
            {NAV.map(([to, label, icon]) => {
              const I = Icon[icon]
              return (
                <NavLink key={to} to={to} end className={({ isActive }) => cx('flex shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition lg:rounded-xl lg:py-2.5', isActive ? 'bg-ruby text-cream' : 'bg-linen hover:bg-espresso/10 lg:bg-transparent')}>
                  <I className="size-4" /> {label}
                  {to === '/account/notifications' && unread > 0 && <span className="tabular ml-auto rounded-full bg-cream px-1.5 text-[11px] text-ruby">{unread}</span>}
                </NavLink>
              )
            })}
            <button onClick={signOut} className="flex shrink-0 items-center gap-2.5 rounded-full bg-linen px-3.5 py-2 text-[13.5px] font-semibold text-espresso/70 hover:text-ruby lg:mt-3 lg:w-full lg:rounded-xl lg:bg-transparent lg:py-2.5">
              <Icon.logout className="size-4" /> Sign out
            </button>
          </nav>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </Container>
  )
}

function H({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  useSeo({ title, noindex: true })
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[30px] font-semibold text-ruby sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-[14.5px] text-espresso/70">{intro}</p>}
      </div>
      {children}
    </div>
  )
}

const statusTone = (s: OrderStatus) => (s === 'delivered' ? 'bg-emerald-700/10 text-emerald-800' : s === 'cancelled' || s === 'payment_failed' ? 'bg-ruby/10 text-ruby' : 'bg-cocoa/10 text-cocoa')
export const StatusBadge = ({ s }: { s: OrderStatus }) => <span className={cx('rounded-full px-2.5 py-1 text-[11.5px] font-semibold', statusTone(s))}>{STATUS_LABEL[s]}</span>

function OrderCard({ o }: { o: Order }) {
  const all = useAllProducts()
  const shirts = o.lines.flatMap((l) => (l.kind === 'single' ? Array(l.qty).fill(l.productId) : l.shirts.map((s) => s.productId)))
  return (
    <Link to={`/account/orders/${o.id}`} className="block rounded-2xl bg-linen p-5 transition hover:ring-1 hover:ring-ruby/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px] font-semibold">{o.id}</p>
        <StatusBadge s={o.status} />
      </div>
      <p className="mt-1 text-[13px] text-espresso/60">{dateLong(o.createdAt)} · {o.quote.shirtCount} shirts · <span className="tabular">{money(o.quote.total)}</span>{o.sample && ' · sample order'}</p>
      <div className="mt-3 flex gap-1">
        {shirts.slice(0, 10).map((pid, i) => { const p = all.find((x) => x.id === pid); return p ? <Swatch key={i} fabric={p.fabric} className="size-6" /> : null })}
      </div>
    </Link>
  )
}

export function AccountOverview() {
  const user = useAuth((s) => s.user)!
  const orders = useOrders(useShallow((s) => s.orders.filter((o) => o.customerId === 'demo')))
  const wish = useWishlist((s) => s.ids.length)
  const closet = useCloset()
  const notif = useNotifications((s) => s.items)
  const stats: [string, string | number, string][] = [
    ['Orders', orders.length, '/account/orders'],
    ['Wishlist', wish, '/wishlist'],
    ['Saved boxes', closet.savedBoxes.length, '/my-closet/boxes'],
    ['Unread notifications', unreadCount(notif), '/account/notifications'],
  ]
  return (
    <div>
      <H title={`Hello, ${user.name.split(' ')[0]}`} intro={`Member since ${dateLong(user.joinedAt)} · demo account`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([l, v, to]) => (
          <Link key={l} to={to} className="rounded-2xl bg-linen p-5 transition hover:ring-1 hover:ring-ruby/40">
            <p className="tabular text-3xl font-bold text-ruby">{v}</p>
            <p className="mt-1 text-[13px] text-espresso/65">{l}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Recent orders</h2><Link to="/account/orders" className="text-[13px] font-semibold text-ruby">All orders</Link></div>
          <div className="space-y-3">{orders.slice(0, 2).map((o) => <OrderCard key={o.id} o={o} />)}{!orders.length && <p className="text-[14px] text-espresso/60">No orders yet.</p>}</div>
        </section>
        <section className="rounded-[24px] bg-box-ruby p-6 text-cream">
          <p className="label-caps text-cream/70">My Closet</p>
          <p className="mt-2 text-2xl font-semibold">Plan this week’s shirts.</p>
          <p className="mt-2 text-[14px] text-cream/75">Your purchased and saved shirts live in your closet — assign one to every day.</p>
          <ButtonLink to="/my-closet/planner" variant="cream" className="mt-5">Open the planner</ButtonLink>
        </section>
      </div>
    </div>
  )
}

const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name'), email: z.string().trim().email('Enter a valid email'), phone: z.string().trim().regex(/^([6-9]\d{9})?$/, 'Enter a 10-digit mobile number') })
const input = 'h-12 w-full rounded-xl bg-linen px-4 text-[16px] outline-none ring-1 ring-transparent focus:bg-cream focus:ring-ruby aria-[invalid=true]:ring-ruby/60'

export function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast((s) => s.show)
  const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { name: user!.name, email: user!.email, phone: user!.phone } })
  return (
    <div className="max-w-xl">
      <H title="Profile" intro="Your details for orders and delivery updates." />
      <form className="space-y-4" noValidate onSubmit={handleSubmit((v) => { updateProfile(v); reset(v); toast({ title: 'Profile saved (in this browser)' }) })}>
        {(['name', 'email', 'phone'] as const).map((k) => (
          <label key={k} className="block">
            <span className="mb-1.5 block text-[13px] font-semibold capitalize">{k === 'phone' ? 'Mobile number' : k === 'name' ? 'Full name' : 'Email'}</span>
            <input className={input} type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'} aria-invalid={!!errors[k]} {...register(k)} />
            {errors[k] && <span className="mt-1.5 block text-[12.5px] font-semibold text-ruby" role="alert">{errors[k]?.message}</span>}
          </label>
        ))}
        <Button type="submit" size="lg" disabled={!isDirty}>Save changes</Button>
      </form>
      <Notice className="mt-8">Changing a password isn’t available in this demonstration — there is no real authentication.</Notice>
    </div>
  )
}

const addrSchema = z.object({
  label: z.string().trim().min(1, 'Name this address'),
  fullName: z.string().trim().min(2, 'Enter a name'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, '10-digit mobile number'),
  email: z.string().trim().email('Valid email'),
  line1: z.string().trim().min(4, 'House / street'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City'),
  state: z.string().trim().min(2, 'State'),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, '6-digit PIN'),
  isDefault: z.boolean().optional(),
})

export function Addresses() {
  const { addresses, saveAddress, removeAddress, setDefaultAddress, user } = useAuth()
  const [editing, setEditing] = useState<SavedAddress | 'new' | null>(null)
  const form = useForm<z.infer<typeof addrSchema>>({ resolver: zodResolver(addrSchema) })
  const open = (a: SavedAddress | 'new') => {
    setEditing(a)
    form.reset(a === 'new' ? { label: 'Home', fullName: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', state: 'Tamil Nadu', line1: '', city: '', pincode: '' } : a)
  }
  return (
    <div>
      <H title="Saved addresses" intro="Used to fill checkout in one tap."><Button onClick={() => open('new')}><Icon.plus className="size-4" /> Add address</Button></H>
      {addresses.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-2xl bg-linen p-5 text-[14px]">
              <div className="flex items-center justify-between"><p className="font-semibold">{a.label}</p>{a.isDefault && <span className="rounded-full bg-ruby px-2.5 py-0.5 text-[11px] font-semibold text-cream">Default</span>}</div>
              <p className="mt-2 text-espresso/80">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p>
              <div className="mt-4 flex flex-wrap gap-3 text-[13px] font-semibold">
                <button className="text-ruby" onClick={() => open(a)}>Edit</button>
                {!a.isDefault && <button className="text-espresso/70 hover:text-ruby" onClick={() => setDefaultAddress(a.id)}>Make default</button>}
                <button className="text-espresso/60 hover:text-ruby" onClick={() => removeAddress(a.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No saved addresses" body="Add one now, or save it during checkout." />
      )}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-lg">
          <DialogTitle className="text-xl font-semibold text-ruby">{editing === 'new' ? 'Add address' : 'Edit address'}</DialogTitle>
          <DialogDescription className="sr-only">Address details</DialogDescription>
          <form noValidate className="grid gap-3 sm:grid-cols-2" onSubmit={form.handleSubmit((v) => { saveAddress({ ...v, id: editing !== 'new' ? editing?.id : undefined }); setEditing(null) })}>
            {([['label', 'Label (e.g. Home)'], ['fullName', 'Full name'], ['phone', 'Mobile'], ['email', 'Email'], ['line1', 'House, street'], ['line2', 'Area (optional)'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code']] as const).map(([k, l]) => (
              <label key={k} className={cx('block', ['line1', 'line2'].includes(k) && 'sm:col-span-2')}>
                <span className="mb-1 block text-[12.5px] font-semibold">{l}</span>
                <input className={input} aria-invalid={!!form.formState.errors[k]} {...form.register(k)} />
                {form.formState.errors[k] && <span className="mt-1 block text-[12px] font-semibold text-ruby">{form.formState.errors[k]?.message}</span>}
              </label>
            ))}
            <label className="flex items-center gap-2 text-[13.5px] sm:col-span-2"><input type="checkbox" className="size-4 accent-[#800102]" {...form.register('isDefault')} /> Make this my default address</label>
            <Button type="submit" size="lg" className="sm:col-span-2">Save address</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function Orders() {
  const orders = useOrders(useShallow((s) => s.orders.filter((o) => o.customerId === 'demo')))
  const [filter, setFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all')
  const list = orders.filter((o) => filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(o.status) : o.status === filter))
  return (
    <div>
      <H title="My orders" intro="Demo orders from this browser, plus two sample orders." />
      <div className="mb-5 flex flex-wrap gap-2">
        {(['all', 'active', 'delivered', 'cancelled'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cx('h-9 rounded-full px-4 text-[13px] font-semibold capitalize', filter === f ? 'bg-espresso text-cream' : 'bg-linen')}>{f}</button>
        ))}
      </div>
      <div className="space-y-3">{list.map((o) => <OrderCard key={o.id} o={o} />)}</div>
      {!list.length && <EmptyState title="No orders here" body="Orders you place in this demo appear here." action={<ButtonLink to="/shop">Start shopping</ButtonLink>} />}
    </div>
  )
}

const TRACK: OrderStatus[] = ['placed', 'confirmed', 'processing', 'packed', 'dispatched', 'out_for_delivery', 'delivered']

export function OrderTimeline({ o }: { o: Order }) {
  const reached = (s: OrderStatus) => o.history.find((h) => h.status === s)
  const cancelled = o.status === 'cancelled'
  const steps: OrderStatus[] = cancelled ? [...TRACK.filter((s) => reached(s)), 'cancelled'] : TRACK
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const h = reached(s)
        const last = i === steps.length - 1
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && <span className={cx('absolute left-[11px] top-6 h-[calc(100%-12px)] w-0.5', h && reached(steps[i + 1]) ? 'bg-ruby' : 'bg-espresso/15')} aria-hidden />}
            <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05 }} className={cx('relative z-10 grid size-6 shrink-0 place-items-center rounded-full', h ? (s === 'cancelled' ? 'bg-espresso text-cream' : 'bg-ruby text-cream') : 'bg-linen ring-2 ring-espresso/15')}>
              {h && <Icon.check className="size-3.5" />}
            </motion.span>
            <div className="-mt-0.5">
              <p className={cx('text-[14px] font-semibold', !h && 'text-espresso/45')}>{STATUS_LABEL[s]}</p>
              {h && <p className="text-[12.5px] text-espresso/60">{dateTime(h.at)}{h.note ? ` · ${h.note}` : ''}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function OrderDetail() {
  const { orderId } = useParams()
  const o = useOrders((s) => s.orders.find((x) => x.id === orderId && x.customerId === 'demo'))
  const setStatus = useOrders((s) => s.setStatus)
  const all = useAllProducts()
  const { addSingle, addBox, openDrawer } = useCart()
  const toast = useToast((s) => s.show)
  const nav = useNavigate()
  const [confirm, setConfirm] = useState(false)
  useSeo({ title: o ? `Order ${o.id}` : 'Order', noindex: true })
  if (!o) return <EmptyState title="Order not found" action={<ButtonLink to="/account/orders">Back to orders</ButtonLink>} />
  const byId = new Map(all.map((p) => [p.id, p]))
  const reorder = () => {
    o.lines.forEach((l) => (l.kind === 'single' ? addSingle(l.productId, l.size, l.fit, l.qty) : addBox(l.packSize, l.shirts)))
    openDrawer(true)
    toast({ title: 'Added to cart again', body: 'Stock is checked again at checkout.' })
  }
  const canCancel = ['placed', 'confirmed', 'processing'].includes(o.status)
  return (
    <div>
      <button onClick={() => nav('/account/orders')} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-espresso/65 hover:text-ruby"><Icon.back className="size-4" /> All orders</button>
      <H title={`Order ${o.id}`} intro={`Placed ${dateLong(o.createdAt)}${o.sample ? ' · sample order' : ''}`}><StatusBadge s={o.status} /></H>
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-[24px] bg-linen p-6">
            <h2 className="mb-5 text-lg font-semibold">Tracking</h2>
            <OrderTimeline o={o} />
            {o.tracking && <p className="mt-5 rounded-xl bg-cream p-3 text-[13px]"><Icon.truck className="mr-1.5 inline size-4 text-ruby" />{o.tracking.carrier} · {o.tracking.number} <span className="text-espresso/50">(demo tracking)</span></p>}
          </section>
          <section className="rounded-[24px] bg-linen p-6">
            <h2 className="mb-4 text-lg font-semibold">Items</h2>
            <ul className="divide-y divide-espresso/10">
              {o.lines.map((l) => (
                <li key={l.lineId} className="py-3 text-[14px]">
                  {l.kind === 'single' ? (
                    (() => { const p = byId.get(l.productId); return <div className="flex items-center gap-3">{p && <Swatch fabric={p.fabric} className="size-7" />}<span className="flex-1">{p?.styleName} · {p?.colourName} <span className="text-espresso/60">· {l.size} · {l.fit} × {l.qty}</span></span><span className="tabular font-semibold">{money(o.quote.lines.find((q) => q.lineId === l.lineId)?.total ?? 0)}</span></div> })()
                  ) : (
                    <div>
                      <div className="flex justify-between"><strong>Rook Box of {l.packSize}</strong><span className="tabular font-semibold">{money(o.quote.lines.find((q) => q.lineId === l.lineId)?.total ?? 0)}</span></div>
                      <ol className="mt-2 grid gap-1 sm:grid-cols-2">{l.shirts.map((s, i) => { const p = byId.get(s.productId); return <li key={i} className="flex items-center gap-2 text-[12.5px] text-espresso/75">{p && <Swatch fabric={p.fabric} className="size-4" />}{p?.colourName} {p?.styleName} · {s.size}</li> })}</ol>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="space-y-4">
          <div className="rounded-[24px] bg-linen p-6 text-[14px]">
            <dl className="tabular space-y-2">
              <div className="flex justify-between"><dt className="text-espresso/65">Subtotal</dt><dd>{money(o.quote.subtotal)}</dd></div>
              {o.quote.discount > 0 && <div className="flex justify-between text-ruby"><dt>Discount</dt><dd>−{money(o.quote.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-espresso/65">Delivery</dt><dd>{o.quote.delivery ? money(o.quote.delivery) : 'Free'}</dd></div>
              <div className="flex justify-between border-t border-espresso/10 pt-2 text-[16px] font-bold"><dt>Total</dt><dd className="text-ruby">{money(o.quote.total)}</dd></div>
            </dl>
            <p className="mt-4 text-espresso/70">Payment: <span className="uppercase">{o.payment.method}</span> · {o.payment.status} (demo)</p>
            <p className="mt-3 text-espresso/70">{o.address.fullName}<br />{o.address.line1}, {o.address.city} {o.address.pincode}</p>
          </div>
          <Button className="w-full" onClick={reorder}><Icon.refresh className="size-4" /> Reorder</Button>
          {canCancel && <Button variant="secondary" className="w-full" onClick={() => setConfirm(true)}>Cancel order</Button>}
          <ButtonLink to="/account/email-previews?t=order_confirmation" variant="ghost" className="w-full"><Icon.mail className="size-4" /> View confirmation email</ButtonLink>
        </aside>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-sm">
          <DialogTitle className="text-lg font-semibold text-ruby">Cancel this order?</DialogTitle>
          <DialogDescription className="text-[14px] text-espresso/75">This demo order will be marked as cancelled. Nothing is refunded because nothing was charged.</DialogDescription>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setConfirm(false)}>Keep it</Button>
            <Button onClick={() => { setStatus(o.id, 'cancelled', 'Cancelled by you (demo)'); setConfirm(false); toast({ title: 'Order cancelled' }) }}>Cancel order</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PrefRow({ k, label, note, disabled }: { k: keyof NotificationPrefs; label: string; note?: string; disabled?: boolean }) {
  const { prefs, setPrefs } = useAuth()
  return (
    <label className={cx('flex items-center justify-between gap-4 py-3.5', disabled && 'opacity-60')}>
      <span><span className="block text-[14.5px] font-semibold">{label}</span>{note && <span className="block text-[12.5px] text-espresso/60">{note}</span>}</span>
      <Switch checked={prefs[k]} disabled={disabled} onCheckedChange={(v) => setPrefs({ [k]: v })} aria-label={label} />
    </label>
  )
}

export function Preferences() {
  const { prefs, setPrefs } = useAuth()
  const toast = useToast((s) => s.show)
  const { deferred, installed, install } = useInstall()
  const [explain, setExplain] = useState(false)
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(pushSupported() ? Notification.permission : 'unsupported')
  const [iosHelp, setIosHelp] = useState(false)
  const enablePush = async () => {
    setExplain(false)
    const r = await requestPushPermission()
    setPerm(r)
    if (r === 'granted') {
      setPrefs({ push: true })
      toast({ title: 'Notifications on for this device' })
    } else toast({ title: 'Notifications stay off', body: r === 'denied' ? 'You can change this in your browser settings.' : undefined })
  }
  return (
    <div className="max-w-2xl">
      <H title="Notification preferences" intro="Choose how ROOK keeps you updated. In this demo, emails and push messages are previews — nothing is sent." />
      <section className="rounded-[24px] bg-linen px-6 py-3">
        <h2 className="pt-3 text-[13px] font-semibold uppercase tracking-[0.2em] text-espresso/55">Email</h2>
        <div className="divide-y divide-espresso/10">
          <PrefRow k="orderEmail" label="Order emails" note="Confirmation and order updates — required to fulfil your order" disabled />
          <PrefRow k="paymentEmail" label="Payment emails" note="Receipts and failed payments — required" disabled />
          <PrefRow k="shippingEmail" label="Shipping emails" note="Dispatch, out for delivery and delivered" />
          <PrefRow k="promoEmail" label="Offers & new collections" note="Optional — you can unsubscribe any time" />
          <PrefRow k="newsletter" label="Newsletter" />
          <PrefRow k="closetReminders" label="Closet reminders" note="Weekly outfit plan and reorder reminders" />
        </div>
        <Link to="/account/email-previews" className="mb-3 mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-ruby"><Icon.mail className="size-4" /> Preview the emails</Link>
      </section>

      <section className="mt-6 rounded-[24px] bg-linen px-6 py-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.2em] text-espresso/55">Push notifications</h2>
        <p className="mt-2 text-[14px] text-espresso/75">Stay updated on your orders, delivery and special ROOK collections.</p>
        <p className="mt-2 text-[13px] text-espresso/60">This device: <strong>{perm === 'unsupported' ? 'not supported in this browser' : perm === 'granted' ? 'allowed' : perm === 'denied' ? 'blocked in browser settings' : 'not asked yet'}</strong></p>
        {isIOS() && !isStandalone() && <Notice className="mt-3">On iPhone and iPad, web notifications work only after adding ROOK to your Home Screen. <button className="font-semibold underline" onClick={() => setIosHelp(true)}>Show me how</button></Notice>}
        <div className="mt-4 flex flex-wrap gap-2">
          {perm !== 'granted' ? (
            <Button onClick={() => setExplain(true)} disabled={perm === 'unsupported' || perm === 'denied'}><Icon.bell className="size-4" /> Enable notifications</Button>
          ) : (
            <Button variant="secondary" onClick={() => showDevicePreview('Your ROOK package is on its way.', 'This is a local preview on this device — not a real push message.', '/account/orders')}>Send a test preview to this device</Button>
          )}
        </div>
        <div className="mt-4 divide-y divide-espresso/10">
          <PrefRow k="push" label="Order & delivery alerts" disabled={perm !== 'granted'} />
          <PrefRow k="promoPush" label="Offers & new collections" disabled={perm !== 'granted' || !prefs.push} />
        </div>
      </section>

      <section className="mt-6 rounded-[24px] bg-linen px-6 py-5">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.2em] text-espresso/55">Install the app</h2>
        <p className="mt-2 text-[14px] text-espresso/75">{installed || isStandalone() ? 'ROOK is installed on this device.' : 'Add ROOK to your home screen or desktop for an app-like experience.'}</p>
        {!installed && !isStandalone() && (
          <div className="mt-3">
            {deferred ? <Button onClick={install}><Icon.download className="size-4" /> Install ROOK</Button> : isIOS() ? <Button onClick={() => setIosHelp(true)}>How to install on iPhone</Button> : <p className="text-[13px] text-espresso/60">Use your browser’s “Install app” option (Chrome, Edge) — or “Add to Home Screen” on mobile.</p>}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-[24px] border border-dashed border-espresso/20 px-6 py-5">
        <h2 className="text-[15px] font-semibold">Demo data</h2>
        <p className="mt-1 text-[13.5px] text-espresso/70">Everything you do here is stored in this browser. Reset it to start fresh.</p>
        <Button variant="secondary" className="mt-3" onClick={async () => { await resetAllDemoData(); location.href = '/' }}>Reset all demo data</Button>
      </section>

      <Dialog open={explain} onOpenChange={setExplain}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-sm">
          <span className="grid size-12 place-items-center rounded-full bg-ruby text-cream"><Icon.bell className="size-6" /></span>
          <DialogTitle className="text-xl font-semibold text-ruby">Turn on notifications?</DialogTitle>
          <DialogDescription className="text-[14px] text-espresso/75">Stay updated on your orders, delivery and special ROOK collections. Your browser will ask you to confirm next.</DialogDescription>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setExplain(false)}>Not now</Button>
            <Button onClick={enablePush}>Enable</Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={iosHelp} onOpenChange={setIosHelp}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-sm">
          <DialogTitle className="text-xl font-semibold text-ruby">Install ROOK on iPhone</DialogTitle>
          <DialogDescription className="sr-only">Steps</DialogDescription>
          <IosInstallSteps />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function EmailPreviews() {
  const [sp] = useSearchParams()
  return (
    <div>
      <H title="Email previews" intro="The emails ROOK would send — desktop and mobile layouts, HTML and plain text. Previews only: no email is sent from this demo." />
      <EmailPreview initial={(sp.get('t') as TemplateKey) || 'order_confirmation'} />
    </div>
  )
}
