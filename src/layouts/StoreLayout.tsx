import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Lockup, Wordmark } from '@/components/brand/Logo'
import { Container, Icon, Spinner } from '@/components/common/ui'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { QuickViewDialog } from '@/components/products/QuickView'
import { SearchDialog, useSearch } from '@/components/navigation/SearchDialog'
import { NotificationBell } from '@/components/navigation/NotificationBell'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { Intro } from '@/components/animations/Intro'
import { InstallPrompt, UpdatePrompt } from '@/components/common/PwaPrompts'
import { Toaster } from '@/components/common/Toaster'
import { COLLECTIONS } from '@/data/collections'
import { cartCount, useCart } from '@/store/cart'
import { useBox } from '@/store/box'
import { useWishlist } from '@/store/wishlist'
import { useStudio } from '@/store/studio'
import { cx } from '@/utils/format'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop', mega: true },
  { to: '/collections', label: 'Collections' },
  { to: '/rook-box', label: 'Rook Box' },
  { to: '/designer', label: '3D Designer' },
  { to: '/our-story', label: 'Our Story' },
]

function IconLink({ to, label, children, badge, className = '' }: { to: string; label: string; children: React.ReactNode; badge?: number; className?: string }) {
  return (
    <NavLink to={to} aria-label={badge ? `${label}, ${badge}` : label} className={({ isActive }) => cx('relative grid size-11 place-items-center rounded-full transition hover:bg-espresso/[0.06]', isActive && 'text-ruby', className)}>
      {children}
      {!!badge && <span className="tabular absolute right-1 top-1 grid min-w-[17px] place-items-center rounded-full bg-ruby px-1 text-[9.5px] font-bold leading-[17px] text-cream">{badge}</span>}
    </NavLink>
  )
}

function ShopMega({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18 }}
      className="absolute inset-x-0 top-full z-40 border-t border-espresso/10 bg-cream shadow-[var(--shadow-lift)]"
      onMouseLeave={onClose}
    >
      <Container className="grid grid-cols-[1fr_1fr_1.4fr] gap-10 py-8">
        <div>
          <p className="label-caps text-espresso/50">Shop by type</p>
          <ul className="mt-4 space-y-1">
            {[['/shop', 'All shirts'], ['/shop/formal', 'Formal shirts'], ['/shop/casual', 'Casual shirts'], ['/shop/printed', 'Printed shirts'], ['/shop/white', 'White shirts']].map(([to, l]) => (
              <li key={to}><Link onClick={onClose} to={to} className="block py-1.5 text-[15px] font-semibold hover:text-ruby">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-caps text-espresso/50">Collections</p>
          <ul className="mt-4 space-y-1">
            {COLLECTIONS.filter((c) => ['everyday', 'new-arrivals'].includes(c.slug)).map((c) => (
              <li key={c.slug}><Link onClick={onClose} to={`/collections/${c.slug}`} className="block py-1.5 text-[15px] font-semibold hover:text-ruby">{c.title}</Link></li>
            ))}
            <li><Link onClick={onClose} to="/collections" className="block py-1.5 text-[15px] font-semibold hover:text-ruby">All collections</Link></li>
            <li><Link onClick={onClose} to="/my-closet" className="block py-1.5 text-[15px] font-semibold hover:text-ruby">My Closet</Link></li>
          </ul>
        </div>
        <Link onClick={onClose} to="/rook-box" className="group relative flex items-end overflow-hidden rounded-2xl bg-box-ruby p-6 text-cream">
          <div className="absolute -right-6 -top-4 flex w-44 rotate-6 flex-col gap-1 opacity-90">
            {[{ kind: 'oxford', base: '#F7F4EE' }, { kind: 'oxford', base: '#A9C1DD' }, { kind: 'check', base: '#F4F6FA', accent: '#8FA9CF' }].map((f, i) => (
              <FoldedShirt key={i} fabric={f as never} band={false} className="h-16 w-full" />
            ))}
          </div>
          <div className="relative">
            <p className="label-caps text-cream/70">Build your own</p>
            <p className="mt-2 text-2xl font-semibold">The Rook Box</p>
            <p className="mt-1 text-[13px] text-cream/80">3, 5, 7 or 10 shirts — your mix, your sizes.</p>
            <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold">Start building <Icon.arrow className="size-4 transition group-hover:translate-x-0.5" /></span>
          </div>
        </Link>
      </Container>
    </motion.div>
  )
}

function Header({ onMenu }: { onMenu: () => void }) {
  const [scrolled, setScrolled] = useState(false)
  const [mega, setMega] = useState(false)
  const openSearch = useSearch((s) => s.set)
  const n = useCart((s) => cartCount(s.lines))
  const openDrawer = useCart((s) => s.openDrawer)
  const wish = useWishlist((s) => s.ids.length)
  const { pathname } = useLocation()
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => setMega(false), [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={cx('pt-safe sticky top-0 z-40 transition-[background,box-shadow] duration-300', scrolled || mega ? 'bg-cream/95 shadow-[0_1px_0_rgb(58_20_7/0.08)] backdrop-blur-md' : 'bg-cream')}>
      <Container className="relative flex h-16 items-center gap-1 lg:h-[76px]">
        <button onClick={onMenu} className="-ml-2 grid size-11 place-items-center rounded-full hover:bg-espresso/[0.06] lg:hidden" aria-label="Open menu">
          <Icon.menu className="size-6" />
        </button>
        <Link to="/" className="ml-1 lg:ml-0" aria-label="ROOK Heritage Wear — home">
          <Wordmark className="h-[28px] w-auto xs:h-[30px] lg:h-[34px]" />
        </Link>
        <nav className="ml-10 hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((item) =>
            item.mega ? (
              <div key={item.to} onMouseEnter={() => { clearTimeout(timer.current); setMega(true) }} onMouseLeave={() => { timer.current = window.setTimeout(() => setMega(false), 180) }}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) => cx('group relative inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors', isActive ? 'text-ruby' : 'text-espresso/80 hover:text-ruby')}
                  aria-expanded={mega}
                  onFocus={() => setMega(true)}
                >
                  {item.label}
                  <Icon.chevronDown className={cx('size-3.5 transition', mega && 'rotate-180')} />
                </NavLink>
              </div>
            ) : (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cx('relative rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors', isActive ? 'text-ruby' : 'text-espresso/80 hover:text-ruby')}>
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && <motion.span layoutId="nav-underline" className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-ruby" />}
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center">
          <button onClick={() => openSearch(true)} className="grid size-11 place-items-center rounded-full hover:bg-espresso/[0.06]" aria-label="Search (Ctrl K)">
            <Icon.search className="size-[21px]" />
          </button>
          <span className="hidden lg:block"><NotificationBell /></span>
          <IconLink to="/account" label="Account" className="hidden lg:grid"><Icon.user className="size-[21px]" /></IconLink>
          <IconLink to="/wishlist" label="Wishlist" badge={wish} className="hidden xs:grid"><Icon.heart className="size-[21px]" /></IconLink>
          <button onClick={() => openDrawer(true)} className="relative -mr-2 grid size-11 place-items-center rounded-full hover:bg-espresso/[0.06] lg:mr-0" aria-label={`Cart, ${n} shirt${n === 1 ? '' : 's'}`}>
            <Icon.bag className="size-[21px]" />
            {n > 0 && (
              <motion.span key={n} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="tabular absolute right-1 top-1 grid min-w-[17px] place-items-center rounded-full bg-ruby px-1 text-[9.5px] font-bold leading-[17px] text-cream">
                {n}
              </motion.span>
            )}
          </button>
        </div>
      </Container>
      <AnimatePresence>{mega && <div onMouseEnter={() => clearTimeout(timer.current)}><ShopMega onClose={() => setMega(false)} /></div>}</AnimatePresence>
    </header>
  )
}

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const loc = useLocation()
  useEffect(() => { onClose() }, [loc.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  const groups: [string, [string, string][]][] = [
    ['Shop', [['/', 'Home'], ['/shop', 'All shirts'], ['/shop/formal', 'Formal'], ['/shop/casual', 'Casual'], ['/shop/printed', 'Printed'], ['/shop/white', 'White'], ['/collections', 'Collections'], ['/collections/new-arrivals', 'New arrivals']]],
    ['Rook', [['/rook-box', 'Build a Rook Box'], ['/designer', '3D Shirt Designer'], ['/my-closet', 'My Closet'], ['/our-story', 'Our Story']]],
    ['You', [['/account', 'Account'], ['/account/orders', 'My orders'], ['/account/notifications', 'Notifications'], ['/wishlist', 'Wishlist'], ['/faq', 'Help & FAQ']]],
  ]
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" className="pt-safe pb-safe gap-0 bg-cream p-0 data-[side=left]:w-[min(88vw,360px)]">
        <div className="flex h-16 items-center px-5">
          <SheetTitle><Wordmark className="h-7 w-auto" /></SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Mobile">
          {groups.map(([title, links]) => (
            <div key={title} className="mt-3">
              <p className="label-caps px-3 py-2 text-espresso/45">{title}</p>
              {links.map(([to, l]) => (
                <NavLink key={to} to={to} end className={({ isActive }) => cx('flex h-12 items-center rounded-xl px-3 text-[15px] font-semibold', isActive ? 'bg-linen text-ruby' : 'text-espresso')}>
                  {l}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-espresso/10 px-5 py-5">
          <p className="tamil text-lg font-semibold text-ruby" lang="ta">ஒவ்வொரு நாளுக்கும் ஒரு சட்டை</p>
          <p className="mt-1 text-[13px] text-espresso/70">A shirt for every day.</p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function TabBar() {
  const boxCount = useBox((s) => s.slots.length)
  const tabs = [
    { to: '/', label: 'Home', icon: Icon.home, end: true },
    { to: '/shop', label: 'Shop', icon: Icon.grid },
    { to: '/rook-box', label: 'Rook Box', icon: Icon.box, primary: true },
    { to: '/my-closet', label: 'Closet', icon: Icon.closet },
    { to: '/account', label: 'Account', icon: Icon.user },
  ]
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-espresso/10 bg-cream/95 backdrop-blur-md lg:hidden" aria-label="Quick">
      <ul className="mx-auto grid h-[62px] max-w-xl grid-cols-5">
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink to={t.to} end={t.end} className={({ isActive }) => cx('relative flex h-full flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold', isActive ? 'text-ruby' : 'text-espresso/65')}>
              {t.primary ? (
                <span className="relative -mt-1 grid size-10 place-items-center rounded-full bg-ruby text-cream shadow-[0_6px_14px_-6px_rgb(128_1_2/0.8)]">
                  <t.icon className="size-[20px]" />
                  {boxCount > 0 && <span className="tabular absolute -right-1 -top-1 grid min-w-[17px] place-items-center rounded-full bg-cream px-1 text-[9.5px] font-bold leading-[17px] text-ruby ring-1 ring-ruby/30">{boxCount}</span>}
                </span>
              ) : (
                <t.icon className="size-[22px]" />
              )}
              <span>{t.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Footer() {
  const cols = [
    { title: 'Shop', links: [['/shop', 'All shirts'], ['/shop/formal', 'Formal'], ['/shop/casual', 'Casual'], ['/shop/printed', 'Printed'], ['/shop/white', 'White'], ['/collections/new-arrivals', 'New arrivals']] },
    { title: 'Rook', links: [['/rook-box', 'Build a Rook Box'], ['/designer', '3D Shirt Designer'], ['/my-closet', 'My Closet'], ['/our-story', 'Our Story'], ['/collections', 'Collections'], ['/rook-studio', 'ROOK Studio (admin demo)']] },
    { title: 'Help', links: [['/faq', 'FAQ'], ['/contact', 'Contact'], ['/shipping-policy', 'Shipping'], ['/return-policy', 'Returns'], ['/privacy-policy', 'Privacy'], ['/terms', 'Terms']] },
  ]
  return (
    <footer className="bg-ruby text-cream">
      <Container className="pb-28 pt-16 lg:pb-14 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Lockup tone="cream" className="h-auto w-[200px]" />
            <p className="mt-8 text-2xl font-semibold leading-tight">A shirt for every day.</p>
            <p className="tamil mt-2 text-lg text-cream/85" lang="ta">ஒவ்வொரு நாளுக்கும் ஒரு சட்டை</p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="label-caps text-cream/60">{c.title}</p>
                <ul className="mt-4 space-y-1">
                  {c.links.map(([to, label]) => (
                    <li key={to}><Link to={to} className="inline-block py-1.5 text-[14px] text-cream/90 hover:text-cream">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-cream/15 pt-6 text-[12.5px] text-cream/70 sm:flex-row sm:justify-between">
          <p>Straight from the maker, at maker’s price.</p>
          <p>Designed and made in Tamilnadu · © {2026} Rook Heritage Wear · Frontend demonstration</p>
        </div>
      </Container>
    </footer>
  )
}

function Announcement() {
  const text = useStudio((s) => s.content.announcement)
  if (!text) return null
  return (
    <Link to="/rook-box" className="block bg-espresso px-4 py-2 text-center text-[12px] font-semibold text-cream/90 hover:text-cream">
      {text}
    </Link>
  )
}

export default function StoreLayout() {
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const outlet = useOutlet()
  const reduce = useReducedMotion()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }, [pathname])
  const hideTabs = pathname.startsWith('/product/') || pathname.startsWith('/checkout')
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-ruby focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
      <Intro />
      <Announcement />
      <Header onMenu={() => setMenu(true)} />
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
      <main id="main" className="flex-1">
        {/* Enter-only page transition: the previous page unmounts at once, so it never re-renders under the new URL. */}
        <motion.div key={pathname.split('/').slice(0, 2).join('/')} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
          <Suspense fallback={<Container className="grid min-h-[50vh] place-items-center"><Spinner className="size-6 text-ruby" /></Container>}>{outlet}</Suspense>
        </motion.div>
      </main>
      <Footer />
      {!hideTabs && <TabBar />}
      <CartDrawer />
      <QuickViewDialog />
      <SearchDialog />
      <InstallPrompt />
      <UpdatePrompt />
      <Toaster />
    </div>
  )
}
