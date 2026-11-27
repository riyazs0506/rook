import { useShallow } from 'zustand/react/shallow'
import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { CollarSize, Fit, Product, Weekday } from '@/types'
import { useAllProducts, useQuote } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { useMedia } from '@/hooks/useMedia'
import { Button, ButtonLink, Container, EmptyState, Eyebrow, Icon, Notice } from '@/components/common/ui'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { FitPicker, SizePicker } from '@/components/products/ProductBits'
import { FoldedShirt, Swatch } from '@/components/products/ShirtArt'
import { ProductImage } from '@/components/products/ProductImage'
import { Tower } from '@/components/rook-box/Tower'
import { WEEKDAYS, useCloset } from '@/store/closet'
import { useOrders } from '@/store/orders'
import { useWishlist } from '@/store/wishlist'
import { useRecent } from '@/store/recent'
import { useCart } from '@/store/cart'
import { useBox } from '@/store/box'
import { useToast } from '@/store/toast'
import { cx, dateLong, money, timeAgo } from '@/utils/format'

export type Source = 'purchased' | 'saved' | 'added'
export interface ClosetShirt {
  p: Product
  sources: Source[]
  sizes: CollarSize[]
  addedAt: string
}

const SOURCE_META: Record<Source, { label: string; cls: string }> = {
  purchased: { label: 'Purchased · sample', cls: 'bg-ruby text-cream' },
  saved: { label: 'Saved', cls: 'bg-cocoa text-cream' },
  added: { label: 'Added by you', cls: 'bg-cream text-espresso ring-1 ring-espresso/20' },
}

/** Every shirt in the closet, merged from sample purchases, the wishlist and manual additions. */
export function useClosetShirts() {
  const all = useAllProducts()
  const orders = useOrders((s) => s.orders)
  const wish = useWishlist((s) => s.ids)
  const manual = useCloset((s) => s.manual)
  return useMemo(() => {
    const map = new Map<string, ClosetShirt>()
    const touch = (pid: string, src: Source, at: string, size?: CollarSize) => {
      const p = all.find((x) => x.id === pid)
      if (!p) return
      const cur = map.get(pid) ?? { p, sources: [], sizes: [], addedAt: at }
      if (!cur.sources.includes(src)) cur.sources.push(src)
      if (size && !cur.sizes.includes(size)) cur.sizes.push(size)
      if (at > cur.addedAt) cur.addedAt = at
      map.set(pid, cur)
    }
    orders.filter((o) => o.customerId === 'demo' && o.status !== 'cancelled').forEach((o) =>
      o.lines.forEach((l) => (l.kind === 'single' ? touch(l.productId, 'purchased', o.createdAt, l.size) : l.shirts.forEach((s) => touch(s.productId, 'purchased', o.createdAt, s.size)))),
    )
    wish.forEach((id) => touch(id, 'saved', new Date(Date.UTC(2026, 10, 20)).toISOString()))
    manual.forEach((m) => touch(m.productId, 'added', m.addedAt, m.size))
    return [...map.values()].sort((a, b) => b.addedAt.localeCompare(a.addedAt))
  }, [all, orders, wish, manual])
}

const TABS: [string, string][] = [['/my-closet', 'Overview'], ['/my-closet/shirts', 'My Shirts'], ['/my-closet/collections', 'Collections'], ['/my-closet/planner', 'Weekly Planner'], ['/my-closet/boxes', 'Saved Boxes']]

export function ClosetLayout() {
  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <Eyebrow>My Closet</Eyebrow>
      <h1 className="mt-3 text-[34px] font-semibold leading-[1.05] text-ruby sm:text-5xl">Your digital wardrobe.</h1>
      <p className="mt-3 max-w-2xl text-[15px] text-espresso/70">Every ROOK shirt you’ve bought, saved or added — organised, planned for the week, and one tap from a reorder. Stored privately in this browser.</p>
      <nav className="no-scrollbar -mx-5 mt-7 flex gap-2 overflow-x-auto border-b border-espresso/10 px-5 pb-3 sm:mx-0 sm:px-0" aria-label="Closet">
        {TABS.map(([to, l]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => cx('relative shrink-0 rounded-full px-4 py-2 text-[13.5px] font-semibold transition', isActive ? 'bg-ruby text-cream' : 'text-espresso/75 hover:bg-linen')}>{l}</NavLink>
        ))}
      </nav>
      <div className="mt-8"><Outlet /></div>
    </Container>
  )
}

function SourceBadges({ sources }: { sources: Source[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {sources.map((s) => <span key={s} className={cx('rounded-full px-2 py-0.5 text-[10px] font-semibold', SOURCE_META[s].cls)}>{SOURCE_META[s].label}</span>)}
    </div>
  )
}

function ReorderDialog({ p, size: initial, onClose }: { p: Product | null; size?: CollarSize; onClose: () => void }) {
  const [fit, setFit] = useState<Fit>('regular')
  const [size, setSize] = useState<CollarSize | null>(initial ?? null)
  const addSingle = useCart((s) => s.addSingle)
  const openDrawer = useCart((s) => s.openDrawer)
  return (
    <Dialog open={!!p} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
        {p && (
          <>
            <DialogTitle className="text-xl font-semibold text-ruby">Reorder {p.styleName}</DialogTitle>
            <DialogDescription className="text-[13.5px] text-espresso/70">{p.colourName} — availability is checked live below.</DialogDescription>
            <FitPicker fits={p.fits} value={p.fits.includes(fit) ? fit : p.fits[0]} onChange={(f) => { setFit(f); setSize(null) }} />
            <SizePicker product={p} fit={p.fits.includes(fit) ? fit : p.fits[0]} value={size} onChange={setSize} />
            <Button size="lg" disabled={!size} onClick={() => { addSingle(p.id, size!, p.fits.includes(fit) ? fit : p.fits[0]); onClose(); openDrawer(true) }}>{size ? `Add to cart · collar ${size}` : 'Choose a size'}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ShirtTile({ s, onReorder, onPlan }: { s: ClosetShirt; onReorder: (s: ClosetShirt) => void; onPlan: (s: ClosetShirt) => void }) {
  const { favourites, toggleFavourite, collections, toggleInCollection, removeManual } = useCloset()
  const fav = favourites.includes(s.p.id)
  return (
    <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-linen">
        <Link to={`/product/${s.p.slug}`} aria-label={`${s.p.styleName} ${s.p.colourName}`}><ProductImage p={s.p} /></Link>
        <button onClick={() => toggleFavourite(s.p.id)} aria-pressed={fav} aria-label={fav ? 'Remove from favourites' : 'Mark as favourite'} className="absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-cream/90 text-ruby">
          <Icon.star className="size-[18px]" filled={fav} />
        </button>
        <div className="absolute bottom-2.5 left-2.5 right-2.5"><SourceBadges sources={s.sources} /></div>
      </div>
      <p className="mt-2.5 truncate text-[14px] font-semibold">{s.p.styleName}</p>
      <p className="text-[12.5px] text-espresso/60">{s.p.colourName}{s.sizes.length ? ` · collar ${s.sizes.join(', ')}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button onClick={() => onPlan(s)} className="inline-flex h-8 items-center gap-1 rounded-full bg-linen px-3 text-[12px] font-semibold hover:bg-espresso/10"><Icon.calendar className="size-3.5" /> Plan</button>
        <Popover>
          <PopoverTrigger asChild><button className="inline-flex h-8 items-center gap-1 rounded-full bg-linen px-3 text-[12px] font-semibold hover:bg-espresso/10"><Icon.plus className="size-3.5" /> Collection</button></PopoverTrigger>
          <PopoverContent className="w-60 rounded-2xl bg-cream p-2" align="start">
            {collections.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] hover:bg-linen">
                <input type="checkbox" className="size-4 accent-[#800102]" checked={c.productIds.includes(s.p.id)} onChange={() => toggleInCollection(c.id, s.p.id)} /> {c.name}
              </label>
            ))}
            <Link to="/my-closet/collections" className="block rounded-xl px-2.5 py-2 text-[12.5px] font-semibold text-ruby hover:bg-linen">Manage collections</Link>
          </PopoverContent>
        </Popover>
        <button onClick={() => onReorder(s)} className="inline-flex h-8 items-center gap-1 rounded-full bg-ruby px-3 text-[12px] font-semibold text-cream"><Icon.refresh className="size-3.5" /> Reorder</button>
        {s.sources.length === 1 && s.sources[0] === 'added' && <button onClick={() => removeManual(s.p.id)} className="inline-flex h-8 items-center rounded-full px-2 text-[12px] font-semibold text-espresso/55 hover:text-ruby">Remove</button>}
      </div>
    </motion.article>
  )
}

function AddShirtDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const all = useAllProducts().filter((p) => p.status === 'active')
  const addManual = useCloset((s) => s.addManual)
  const toast = useToast((s) => s.show)
  const [pid, setPid] = useState<string | null>(null)
  const [size, setSize] = useState<CollarSize | ''>('')
  const [note, setNote] = useState('')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-2xl">
        <DialogTitle className="text-xl font-semibold text-ruby">Add a shirt you own</DialogTitle>
        <DialogDescription className="text-[13.5px] text-espresso/70">Bought a ROOK shirt in a store, or got one as a gift? Add it so you can plan with it.</DialogDescription>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {all.map((p) => (
            <button key={p.id} onClick={() => setPid(p.id)} aria-pressed={pid === p.id} className={cx('rounded-xl bg-linen p-1.5 text-left transition', pid === p.id ? 'ring-2 ring-ruby' : 'hover:ring-1 hover:ring-espresso/20')}>
              <FoldedShirt fabric={p.fabric} band={false} className="aspect-square w-full" />
              <span className="mt-1 block truncate text-[10.5px] font-semibold">{p.colourName}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[13px] font-semibold">Collar size (optional)
            <select value={size} onChange={(e) => setSize(e.target.value ? (Number(e.target.value) as CollarSize) : '')} className="mt-1.5 h-11 w-full rounded-xl bg-linen px-3 text-[15px]">
              <option value="">—</option>{[36, 38, 40, 42, 44].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="block text-[13px] font-semibold">Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={60} placeholder="e.g. birthday gift" className="mt-1.5 h-11 w-full rounded-xl bg-linen px-3 text-[15px] outline-none focus:ring-2 focus:ring-ruby" />
          </label>
        </div>
        <Button size="lg" disabled={!pid} onClick={() => { addManual(pid!, size || undefined, note || undefined); onOpenChange(false); setPid(null); toast({ title: 'Added to your closet' }) }}>Add to my closet</Button>
      </DialogContent>
    </Dialog>
  )
}

function PlanDialog({ shirt, onClose }: { shirt: ClosetShirt | null; onClose: () => void }) {
  const { week, assign } = useCloset()
  const toast = useToast((s) => s.show)
  const all = useAllProducts()
  return (
    <Dialog open={!!shirt} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
        {shirt && (
          <>
            <DialogTitle className="text-xl font-semibold text-ruby">Plan {shirt.p.colourName} {shirt.p.styleName}</DialogTitle>
            <DialogDescription className="text-[13.5px] text-espresso/70">Choose a day this week.</DialogDescription>
            <div className="grid grid-cols-2 gap-2">
              {WEEKDAYS.map((d) => {
                const cur = all.find((p) => p.id === week[d.key])
                return (
                  <button key={d.key} onClick={() => { assign(d.key, shirt.p.id); onClose(); toast({ title: `Planned for ${d.label}`, action: { label: 'Open planner', to: '/my-closet/planner' } }) }} className="flex items-center gap-2 rounded-xl bg-linen p-3 text-left hover:ring-1 hover:ring-ruby">
                    <span className="flex-1 text-[13.5px] font-semibold">{d.label}</span>
                    {cur && <Swatch fabric={cur.fabric} className="size-5" />}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function ClosetOverview() {
  useSeo({ title: 'My Closet', noindex: true })
  const shirts = useClosetShirts()
  const { favourites, savedBoxes, week, collections } = useCloset()
  const recentIds = useRecent((s) => s.ids)
  const all = useAllProducts()
  const orders = useOrders(useShallow((s) => s.orders.filter((o) => o.customerId === 'demo' && o.status !== 'cancelled')))
  const { addSingle, addBox, openDrawer } = useCart()
  const toast = useToast((s) => s.show)
  const stats: [string, number, string][] = [
    ['Total shirts', shirts.length, '/my-closet/shirts'],
    ['Purchased', shirts.filter((s) => s.sources.includes('purchased')).length, '/my-closet/shirts?src=purchased'],
    ['Saved', shirts.filter((s) => s.sources.includes('saved')).length, '/my-closet/shirts?src=saved'],
    ['Favourites', favourites.length, '/my-closet/shirts?f=favourites'],
    ['Collections', collections.length, '/my-closet/collections'],
    ['Saved boxes', savedBoxes.length, '/my-closet/boxes'],
  ]
  const recent = recentIds.map((id) => all.find((p) => p.id === id)).filter(Boolean).slice(0, 6) as Product[]
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map(([l, v, to]) => (
          <Link key={l} to={to} className="rounded-2xl bg-linen p-5 transition hover:ring-1 hover:ring-ruby/40">
            <p className="tabular text-3xl font-bold text-ruby">{v}</p>
            <p className="mt-1 text-[13px] text-espresso/65">{l}</p>
          </Link>
        ))}
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">This week</h2><Link to="/my-closet/planner" className="text-[13px] font-semibold text-ruby">Open planner</Link></div>
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {WEEKDAYS.map((d) => {
            const p = all.find((x) => x.id === week[d.key])
            return (
              <li key={d.key}>
                <Link to="/my-closet/planner" className="flex aspect-[3/4] items-center justify-center rounded-xl bg-linen p-1 sm:rounded-2xl">{p ? <FoldedShirt fabric={p.fabric} band={false} className="w-full" /> : <Icon.plus className="size-5 text-espresso/30" />}</Link>
                <p className="mt-1.5 text-center text-[11px] font-semibold text-espresso/70 sm:text-[12px]">{d.short}</p>
              </li>
            )
          })}
        </ol>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Recently added</h2><Link to="/my-closet/shirts" className="text-[13px] font-semibold text-ruby">All shirts</Link></div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {shirts.slice(0, 6).map((s) => (
            <Link key={s.p.id} to={`/product/${s.p.slug}`} className="group">
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-linen"><ProductImage p={s.p} /></div>
              <p className="mt-1.5 truncate text-[12.5px] font-semibold">{s.p.colourName}</p>
              <p className="text-[11px] text-espresso/55">{timeAgo(s.addedAt)}</p>
            </Link>
          ))}
        </div>
        {!shirts.length && <p className="text-[14px] text-espresso/60">Nothing yet — save shirts with the heart, or add one you own.</p>}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Reorder from past orders</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {orders.slice(0, 4).map((o) => (
            <div key={o.id} className="flex items-center gap-4 rounded-2xl bg-linen p-4">
              <div className="flex -space-x-2">{o.lines.flatMap((l) => (l.kind === 'single' ? [l.productId] : l.shirts.map((s) => s.productId))).slice(0, 5).map((pid, i) => { const p = all.find((x) => x.id === pid); return p ? <Swatch key={i} fabric={p.fabric} className="size-8 rounded-full ring-2 ring-linen" /> : null })}</div>
              <div className="min-w-0 flex-1 text-[13px]"><p className="font-semibold">{o.id}{o.sample && <span className="font-medium text-espresso/50"> · sample</span>}</p><p className="text-espresso/60">{dateLong(o.createdAt)} · {o.quote.shirtCount} shirts</p></div>
              <Button size="sm" onClick={() => { o.lines.forEach((l) => (l.kind === 'single' ? addSingle(l.productId, l.size, l.fit, l.qty) : addBox(l.packSize, l.shirts))); openDrawer(true); toast({ title: 'Added to cart again' }) }}>Reorder</Button>
            </div>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold">Recently viewed</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto">
            {recent.map((p) => (
              <Link key={p.id} to={`/product/${p.slug}`} className="w-32 shrink-0">
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-linen"><ProductImage p={p} /></div>
                <p className="mt-1.5 truncate text-[12.5px] font-semibold">{p.styleName}</p>
                <p className="truncate text-[11.5px] text-espresso/55">{p.colourName}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

type ShirtFilter = 'all' | 'formal' | 'casual' | 'white' | 'colour' | 'printed' | 'favourites'
export function MyShirts() {
  useSeo({ title: 'My Shirts', noindex: true })
  const shirts = useClosetShirts()
  const favourites = useCloset((s) => s.favourites)
  const params = new URLSearchParams(location.search)
  const [filter, setFilter] = useState<ShirtFilter>((params.get('f') as ShirtFilter) || 'all')
  const [src, setSrc] = useState<Source | 'any'>((params.get('src') as Source) || 'any')
  const [add, setAdd] = useState(false)
  const [reorder, setReorder] = useState<ClosetShirt | null>(null)
  const [plan, setPlan] = useState<ClosetShirt | null>(null)
  const list = shirts.filter(
    (s) =>
      (src === 'any' || s.sources.includes(src)) &&
      (filter === 'all' || (filter === 'favourites' ? favourites.includes(s.p.id) : s.p.category === filter || s.p.tone === filter)),
  )
  const F: [ShirtFilter, string][] = [['all', 'All'], ['formal', 'Formal'], ['casual', 'Casual'], ['white', 'White'], ['colour', 'Colour'], ['printed', 'Printed'], ['favourites', 'Favourites']]
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="no-scrollbar -mx-5 flex flex-1 gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
          {F.map(([k, l]) => <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={cx('h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold', filter === k ? 'bg-espresso text-cream' : 'bg-linen')}>{l}</button>)}
        </div>
        <Button size="sm" onClick={() => setAdd(true)}><Icon.plus className="size-4" /> Add a shirt</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
        <span className="text-espresso/55">Source:</span>
        {(['any', 'purchased', 'saved', 'added'] as const).map((k) => (
          <button key={k} onClick={() => setSrc(k)} aria-pressed={src === k} className={cx('rounded-full px-3 py-1.5 font-semibold capitalize', src === k ? 'bg-ruby text-cream' : 'bg-linen')}>{k === 'any' ? 'Everything' : k === 'added' ? 'Added by you' : k}</button>
        ))}
      </div>
      <Notice className="mt-4">Purchased shirts come from sample orders and orders you place in this demo. Saved shirts come from your wishlist. “Added by you” are shirts you added manually.</Notice>
      <motion.div layout className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <AnimatePresence>{list.map((s) => <ShirtTile key={s.p.id} s={s} onReorder={setReorder} onPlan={setPlan} />)}</AnimatePresence>
      </motion.div>
      {!list.length && <EmptyState title="No shirts here" body="Try another filter, save shirts with the heart, or add one you own." action={<Button onClick={() => setAdd(true)}>Add a shirt</Button>} />}
      <AddShirtDialog open={add} onOpenChange={setAdd} />
      <ReorderDialog p={reorder?.p ?? null} size={reorder?.sizes[0]} onClose={() => setReorder(null)} />
      <PlanDialog shirt={plan} onClose={() => setPlan(null)} />
    </div>
  )
}

export function Collections() {
  useSeo({ title: 'Closet collections', noindex: true })
  const { collections, createCollection, renameCollection, deleteCollection, toggleInCollection, favourites } = useCloset()
  const shirts = useClosetShirts()
  const all = useAllProducts()
  const [name, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [rename, setRename] = useState('')
  const current = collections.find((c) => c.id === open)
  const favCol = { id: 'fav', name: 'Favourites', productIds: favourites }
  return (
    <div>
      <form className="flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { createCollection(name.trim()); setName('') } }}>
        <label htmlFor="new-col" className="sr-only">New collection name</label>
        <input id="new-col" value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection, e.g. Special Occasions" className="h-11 min-w-0 flex-1 rounded-full bg-linen px-4 text-[15px] outline-none focus:ring-2 focus:ring-ruby" />
        <Button type="submit" disabled={!name.trim()}>Create</Button>
      </form>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[favCol, ...collections].map((c) => (
          <button key={c.id} onClick={() => c.id !== 'fav' && (setOpen(c.id), setRename(c.name))} className={cx('rounded-[22px] bg-linen p-5 text-left transition', c.id !== 'fav' && 'hover:ring-1 hover:ring-ruby/40')}>
            <div className="flex h-24 items-end gap-1">
              {c.productIds.slice(0, 5).map((pid) => { const p = all.find((x) => x.id === pid); return p ? <FoldedShirt key={pid} fabric={p.fabric} band={false} className="h-full w-auto" /> : null })}
              {!c.productIds.length && <span className="text-[13px] text-espresso/45">Empty — add shirts</span>}
            </div>
            <p className="mt-4 flex items-center gap-2 text-[16px] font-semibold">{c.id === 'fav' && <Icon.star className="size-4 text-ruby" filled />}{c.name}</p>
            <p className="text-[12.5px] text-espresso/60">{c.productIds.length} shirts{c.id === 'fav' && ' · star shirts in My Shirts'}</p>
          </button>
        ))}
      </div>
      <Dialog open={!!current} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-2xl">
          {current && (
            <>
              <DialogTitle className="text-xl font-semibold text-ruby">{current.name}</DialogTitle>
              <DialogDescription className="text-[13.5px] text-espresso/70">Tick shirts from your closet to include them.</DialogDescription>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); renameCollection(current.id, rename.trim() || current.name) }}>
                <input value={rename} onChange={(e) => setRename(e.target.value)} aria-label="Collection name" className="h-10 min-w-0 flex-1 rounded-full bg-linen px-4 text-[14px]" />
                <Button type="submit" size="sm" variant="secondary">Rename</Button>
              </form>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {shirts.map((s) => {
                  const on = current.productIds.includes(s.p.id)
                  return (
                    <button key={s.p.id} onClick={() => toggleInCollection(current.id, s.p.id)} aria-pressed={on} className={cx('relative rounded-xl bg-linen p-1.5 text-left', on && 'ring-2 ring-ruby')}>
                      <FoldedShirt fabric={s.p.fabric} band={false} className="aspect-square w-full" />
                      <span className="mt-1 block truncate text-[10.5px] font-semibold">{s.p.colourName}</span>
                      {on && <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-ruby text-cream"><Icon.check className="size-3" /></span>}
                    </button>
                  )
                })}
              </div>
              {!shirts.length && <p className="text-[13px] text-espresso/60">Your closet is empty.</p>}
              <button onClick={() => { deleteCollection(current.id); setOpen(null) }} className="text-left text-[13px] font-semibold text-espresso/60 hover:text-ruby">Delete this collection</button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function Planner() {
  useSeo({ title: 'Weekly outfit planner', noindex: true })
  const shirts = useClosetShirts()
  const all = useAllProducts()
  const { week, assign, clearWeek, plans, savePlan, loadPlan, deletePlan, createCollection } = useCloset()
  const toast = useToast((s) => s.show)
  const canDrag = useMedia('(hover: hover) and (pointer: fine)')
  const [pickDay, setPickDay] = useState<Weekday | null>(null)
  const [preview, setPreview] = useState<Weekday | null>(null)
  const [over, setOver] = useState<Weekday | null>(null)
  const [planName, setPlanName] = useState('')
  const previewP = preview ? all.find((p) => p.id === week[preview]) : undefined
  const planned = Object.values(week).filter(Boolean).length

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-espresso/70">{canDrag ? 'Drag a shirt onto a day, or tap a day to choose.' : 'Tap a day to choose a shirt.'} <span className="tabular font-semibold text-espresso">{planned}/7 planned</span></p>
          <Button variant="ghost" size="sm" onClick={clearWeek} disabled={!planned}>Clear week</Button>
        </div>
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {WEEKDAYS.map((d) => {
            const p = all.find((x) => x.id === week[d.key])
            return (
              <li
                key={d.key}
                onDragOver={(e) => { e.preventDefault(); setOver(d.key) }}
                onDragLeave={() => setOver(null)}
                onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/plain'); if (id) assign(d.key, id) }}
                className={cx('flex flex-col rounded-2xl bg-linen p-2.5 transition', over === d.key && 'ring-2 ring-ruby')}
              >
                <p className="px-1 text-[12.5px] font-semibold">{d.label}</p>
                <button onClick={() => (p ? setPreview(d.key) : setPickDay(d.key))} className="relative mt-2 grid aspect-[3/4] place-items-center rounded-xl bg-cream/70" aria-label={p ? `Preview ${d.label}: ${p.styleName} ${p.colourName}` : `Choose a shirt for ${d.label}`}>
                  <AnimatePresence mode="wait">
                    {p ? (
                      <motion.span key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="block w-full p-1.5"><FoldedShirt fabric={p.fabric} band={false} className="w-full" /></motion.span>
                    ) : (
                      <motion.span key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-1 text-espresso/40"><Icon.plus className="size-5" /><span className="text-[11px] font-semibold">Add</span></motion.span>
                    )}
                  </AnimatePresence>
                </button>
                {p ? (
                  <div className="mt-2 px-1">
                    <p className="truncate text-[11.5px] font-semibold">{p.colourName}</p>
                    <div className="mt-1 flex gap-2 text-[11px] font-semibold">
                      <button className="text-ruby" onClick={() => setPickDay(d.key)}>Change</button>
                      <button className="text-espresso/55 hover:text-ruby" onClick={() => assign(d.key, null)}>Clear</button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 px-1 text-[11px] text-espresso/45">No shirt yet</p>
                )}
              </li>
            )
          })}
        </ol>

        {canDrag && (
          <section className="mt-8">
            <h2 className="text-[15px] font-semibold">Your shirts — drag onto a day</h2>
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-2">
              {shirts.map((s) => (
                <div key={s.p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', s.p.id)} className="w-24 shrink-0 cursor-grab rounded-xl bg-linen p-1.5 active:cursor-grabbing" title={`${s.p.styleName} ${s.p.colourName}`}>
                  <FoldedShirt fabric={s.p.fabric} band={false} className="aspect-square w-full" />
                  <p className="mt-1 truncate text-[10.5px] font-semibold">{s.p.colourName}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {!shirts.length && <Notice className="mt-6">Your closet is empty. <Link to="/my-closet/shirts" className="font-semibold underline">Add shirts</Link> to start planning.</Notice>}
      </div>

      <aside className="space-y-4">
        <div className="rounded-[22px] bg-linen p-5">
          <h2 className="text-[15px] font-semibold">Save this week</h2>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); savePlan(planName.trim() || `Week of ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`); setPlanName(''); toast({ title: 'Week saved' }) }}>
            <input value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Name, e.g. Exam week" aria-label="Plan name" className="h-10 min-w-0 flex-1 rounded-full bg-cream px-4 text-[14px] outline-none focus:ring-2 focus:ring-ruby" />
            <Button type="submit" size="sm" disabled={!planned}>Save</Button>
          </form>
          <button
            disabled={!planned}
            onClick={() => { createCollection(planName.trim() || 'Outfit collection', [...new Set(Object.values(week).filter(Boolean) as string[])]); toast({ title: 'Outfit collection created', action: { label: 'View', to: '/my-closet/collections' } }) }}
            className="mt-3 text-[12.5px] font-semibold text-ruby disabled:text-espresso/35"
          >
            Save these shirts as an outfit collection
          </button>
        </div>
        <div className="rounded-[22px] bg-linen p-5">
          <h2 className="text-[15px] font-semibold">Saved weeks</h2>
          {plans.length ? (
            <ul className="mt-3 space-y-2">
              {plans.map((pl) => (
                <li key={pl.id} className="rounded-xl bg-cream p-3">
                  <div className="flex items-center justify-between"><p className="truncate text-[13.5px] font-semibold">{pl.name}</p><span className="text-[11px] text-espresso/50">{timeAgo(pl.savedAt)}</span></div>
                  <div className="mt-2 flex gap-1">{WEEKDAYS.map((d) => { const p = all.find((x) => x.id === pl.days[d.key]); return p ? <Swatch key={d.key} fabric={p.fabric} className="size-5" /> : <span key={d.key} className="size-5 rounded-full bg-espresso/10" /> })}</div>
                  <div className="mt-2 flex gap-3 text-[12px] font-semibold"><button className="text-ruby" onClick={() => { loadPlan(pl.id); toast({ title: `Loaded “${pl.name}”` }) }}>Load</button><button className="text-espresso/55 hover:text-ruby" onClick={() => deletePlan(pl.id)}>Delete</button></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13px] text-espresso/60">No saved weeks yet.</p>
          )}
        </div>
      </aside>

      <Dialog open={!!pickDay} onOpenChange={(o) => !o && setPickDay(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-3xl bg-cream p-6 sm:max-w-2xl">
          <DialogTitle className="text-xl font-semibold text-ruby">{WEEKDAYS.find((d) => d.key === pickDay)?.label}</DialogTitle>
          <DialogDescription className="text-[13.5px] text-espresso/70">Choose a shirt from your closet.</DialogDescription>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {shirts.map((s) => (
              <button key={s.p.id} onClick={() => { assign(pickDay!, s.p.id); setPickDay(null) }} className={cx('rounded-xl bg-linen p-1.5 text-left hover:ring-1 hover:ring-ruby', week[pickDay ?? 'mon'] === s.p.id && 'ring-2 ring-ruby')}>
                <FoldedShirt fabric={s.p.fabric} band={false} className="aspect-square w-full" />
                <span className="mt-1 block truncate text-[10.5px] font-semibold">{s.p.colourName}</span>
                <span className="block truncate text-[10px] text-espresso/55">{s.p.styleName}</span>
              </button>
            ))}
          </div>
          {!shirts.length && <Notice>Your closet is empty — <Link className="font-semibold underline" to="/my-closet/shirts">add shirts first</Link>.</Notice>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-lg">
          {previewP && preview && (
            <>
              <DialogTitle className="text-xl font-semibold text-ruby">{WEEKDAYS.find((d) => d.key === preview)?.label}’s outfit</DialogTitle>
              <DialogDescription className="text-[13.5px] text-espresso/70">{previewP.styleName} · {previewP.colourName} · {previewP.category}</DialogDescription>
              <div className="grid grid-cols-3 gap-2">
                {(['front', 'back', 'side'] as const).map((v) => <div key={v} className="relative aspect-square overflow-hidden rounded-xl bg-linen"><ProductImage p={previewP} view={v} /></div>)}
              </div>
              <p className="text-[13.5px] text-espresso/80"><strong>Wear with:</strong> {previewP.category === 'formal' ? 'charcoal or navy trousers, dark brown shoes' : 'chinos or denim, white trainers or loafers'}.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => { setPickDay(preview); setPreview(null) }}>Change shirt</Button>
                <ButtonLink to={`/product/${previewP.slug}`}>View shirt</ButtonLink>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function SavedBoxes() {
  useSeo({ title: 'Saved boxes', noindex: true })
  const savedBoxes = useCloset((s) => s.savedBoxes)
  return (
    <div>
      <p className="text-[14px] text-espresso/70">Boxes you saved from the Rook Box builder. Rebuild one to change it, or add it straight to your cart.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {savedBoxes.map((b) => <SavedBoxCard key={b.id} id={b.id} />)}
      </div>
      {!savedBoxes.length && (
        <EmptyState title="No saved boxes yet" body="Build a box, then choose “Save to closet” on the preview." action={<ButtonLink to="/rook-box">Build a Rook Box</ButtonLink>} />
      )}
    </div>
  )
}

function SavedBoxCard({ id }: { id: string }) {
  const b = useCloset((s) => s.savedBoxes.find((x) => x.id === id))!
  const deleteBox = useCloset((s) => s.deleteBox)
  const all = useAllProducts()
  const load = useBox((s) => s.load)
  const { addBox, openDrawer } = useCart()
  const nav = useNavigate()
  const toast = useToast((s) => s.show)
  const { data: q } = useQuote([{ lineId: 'saved', kind: 'box', packSize: b.packSize, shirts: b.shirts, qty: 1 }])
  return (
    <div className="rounded-[22px] bg-linen p-5">
      <div className="flex gap-4">
        <div className="flex w-20 shrink-0 flex-col justify-end rounded-xl bg-box-ruby p-2.5 text-cream">
          <Tower packSize={b.packSize} items={b.shirts.map((s, i) => ({ key: String(i), fabric: all.find((p) => p.id === s.productId)?.fabric ?? { kind: 'solid', base: '#eee' } }))} slabClass="h-[5px]" showEmpty={false} className="[&>div:first-child]:mb-0.5 [&>div:first-child]:h-3 [&_ol]:gap-[2px]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{b.name}</p>
          <p className="text-[12.5px] text-espresso/60">Box of {b.packSize} · saved {dateLong(b.createdAt)}</p>
          <p className="tabular mt-1 text-[14px] font-semibold text-ruby">{money(q.total - q.delivery)}</p>
          {!q.valid && <p className="mt-1 text-[12px] font-semibold text-ruby">Some shirts are unavailable — rebuild to replace them.</p>}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="sm" variant="secondary" onClick={() => { load(b.packSize, b.shirts); nav('/rook-box') }}>Rebuild</Button>
        <Button size="sm" disabled={!q.valid} onClick={() => { addBox(b.packSize, b.shirts); openDrawer(true); toast({ title: 'Saved box added to cart' }) }}>Add to cart</Button>
      </div>
      <button onClick={() => deleteBox(b.id)} className="mt-3 text-[12px] font-semibold text-espresso/55 hover:text-ruby">Delete</button>
    </div>
  )
}
