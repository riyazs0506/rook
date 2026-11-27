import { Link, useNavigate } from 'react-router-dom'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Icon } from '@/components/common/ui'
import { unreadCount, useNotifications } from '@/store/notifications'
import type { AppNotification, NotifCategory } from '@/types'
import { cx, timeAgo } from '@/utils/format'

export const CATEGORY_META: Record<NotifCategory, { label: string; icon: keyof typeof Icon }> = {
  orders: { label: 'Orders', icon: 'receipt' },
  payments: { label: 'Payments', icon: 'lock' },
  shipping: { label: 'Shipping', icon: 'truck' },
  promotions: { label: 'Promotions', icon: 'sparkle' },
  collections: { label: 'New collections', icon: 'closet' },
  wishlist: { label: 'Wishlist', icon: 'heart' },
  account: { label: 'Account', icon: 'user' },
}

export function NotificationRow({ n, onOpen, compact = false }: { n: AppNotification; onOpen: (n: AppNotification) => void; compact?: boolean }) {
  const I = Icon[CATEGORY_META[n.category].icon]
  return (
    <button type="button" onClick={() => onOpen(n)} className={cx('flex w-full gap-3 rounded-2xl text-left transition hover:bg-linen', compact ? 'p-2.5' : 'p-3.5', !n.read && 'bg-linen/60')}>
      <span className={cx('grid size-9 shrink-0 place-items-center rounded-full', n.read ? 'bg-linen text-espresso/60' : 'bg-ruby text-cream')}>
        <I className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={cx('text-[13.5px] leading-snug', n.read ? 'font-medium' : 'font-semibold')}>{n.title}</span>
          {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ruby" aria-label="Unread" />}
        </span>
        <span className={cx('mt-0.5 block text-[12.5px] leading-snug text-espresso/65', compact && 'line-clamp-2')}>{n.body}</span>
        <span className="mt-1 block text-[11px] text-espresso/45">{CATEGORY_META[n.category].label} · {timeAgo(n.createdAt)}</span>
      </span>
    </button>
  )
}

export function NotificationBell() {
  const { items, markRead, markAllRead } = useNotifications()
  const unread = unreadCount(items)
  const nav = useNavigate()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative grid size-11 place-items-center rounded-full hover:bg-espresso/[0.06]" aria-label={`Notifications, ${unread} unread`}>
          <Icon.bell className="size-[21px]" />
          {unread > 0 && <span className="tabular absolute right-1.5 top-1.5 grid min-w-[17px] place-items-center rounded-full bg-ruby px-1 text-[9.5px] font-bold leading-[17px] text-cream">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(92vw,380px)] rounded-3xl border-espresso/10 bg-cream p-2 shadow-[var(--shadow-lift)]">
        <div className="flex items-center justify-between px-2.5 py-2">
          <p className="text-[15px] font-semibold">Notifications</p>
          <button onClick={markAllRead} disabled={!unread} className="text-[12.5px] font-semibold text-ruby disabled:text-espresso/35">Mark all as read</button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {items.slice(0, 6).map((n) => (
            <NotificationRow key={n.id} n={n} compact onOpen={(x) => { markRead(x.id); nav(x.url) }} />
          ))}
          {!items.length && <p className="p-6 text-center text-[13px] text-espresso/60">You’re all caught up.</p>}
        </div>
        <Link to="/account/notifications" className="mt-1 block rounded-2xl p-3 text-center text-[13px] font-semibold text-ruby hover:bg-linen">
          Open notification centre
        </Link>
      </PopoverContent>
    </Popover>
  )
}
