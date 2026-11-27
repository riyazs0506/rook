import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { NotifCategory } from '@/types'
import { useSeo } from '@/hooks/useSeo'
import { Button, EmptyState, Icon } from '@/components/common/ui'
import { CATEGORY_META, NotificationRow } from '@/components/navigation/NotificationBell'
import { unreadCount, useNotifications } from '@/store/notifications'
import { SAMPLE_NOTIFICATIONS } from '@/data/samples'
import { cx } from '@/utils/format'

type Filter = 'all' | 'unread' | 'read' | NotifCategory

export default function NotificationCentre() {
  useSeo({ title: 'Notifications', noindex: true })
  const { items, markRead, markAllRead, remove, clearAll } = useNotifications()
  const [filter, setFilter] = useState<Filter>('all')
  const nav = useNavigate()
  const list = items.filter((n) => filter === 'all' || (filter === 'unread' ? !n.read : filter === 'read' ? n.read : n.category === filter))
  const unread = unreadCount(items)
  const filters: [Filter, string][] = [['all', 'All'], ['unread', `Unread${unread ? ` · ${unread}` : ''}`], ['read', 'Read'], ...(Object.keys(CATEGORY_META) as NotifCategory[]).map((c) => [c, CATEGORY_META[c].label] as [Filter, string])]

  // Group by day for a timeline
  const groups = list.reduce<Record<string, typeof list>>((a, n) => {
    const d = new Date(n.createdAt)
    const today = new Date()
    const diff = Math.floor((today.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
    const k = diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? 'This week' : 'Earlier'
    ;(a[k] ??= []).push(n)
    return a
  }, {})

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-semibold text-ruby sm:text-4xl">Notifications</h1>
          <p className="mt-2 text-[14.5px] text-espresso/70">Order, payment and delivery updates, offers and account activity — kept in this browser.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={markAllRead} disabled={!unread}><Icon.check className="size-4" /> Mark all as read</Button>
          <Link to="/account/settings" className="inline-flex h-9 items-center gap-1 rounded-full px-4 text-[13px] font-semibold text-espresso/70 hover:text-ruby"><Icon.filter className="size-4" /> Preferences</Link>
        </div>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter notifications">
        {filters.map(([f, l]) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cx('h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold transition', filter === f ? 'bg-espresso text-cream' : 'bg-linen hover:bg-espresso/10')}>{l}</button>
        ))}
      </div>
      <div className="mt-6 space-y-8">
        {Object.entries(groups).map(([g, ns]) => (
          <section key={g}>
            <h2 className="label-caps mb-2 text-espresso/50">{g}</h2>
            <ul className="space-y-1">
              <AnimatePresence initial={false}>
                {ns.map((n) => (
                  <motion.li key={n.id} layout exit={{ opacity: 0, x: 40 }} className="group flex items-start gap-1">
                    <div className="flex-1"><NotificationRow n={n} onOpen={(x) => { markRead(x.id); nav(x.url) }} /></div>
                    <div className="flex flex-col gap-1 pt-2">
                      {!n.read && <button onClick={() => markRead(n.id)} className="grid size-9 place-items-center rounded-full text-espresso/50 hover:bg-linen hover:text-ruby" aria-label="Mark as read"><Icon.check className="size-4" /></button>}
                      <button onClick={() => remove(n.id)} className="grid size-9 place-items-center rounded-full text-espresso/50 hover:bg-linen hover:text-ruby" aria-label="Delete notification"><Icon.trash className="size-4" /></button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        ))}
      </div>
      {!list.length && (
        <EmptyState
          title={items.length ? 'Nothing in this view' : 'No notifications'}
          body={items.length ? 'Try another filter.' : 'Order updates and offers will appear here.'}
          action={!items.length ? <Button variant="secondary" onClick={() => useNotifications.setState({ items: SAMPLE_NOTIFICATIONS })}>Restore sample notifications</Button> : undefined}
        />
      )}
      {items.length > 0 && <button onClick={clearAll} className="mt-10 text-[13px] font-semibold text-espresso/55 hover:text-ruby">Delete all notifications</button>}
    </div>
  )
}
