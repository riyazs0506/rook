import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3, Boxes, Brush, ClipboardList, Film, Gauge, Megaphone, Package, Settings, Shirt, ShoppingBag, Users, BellRing, Mail, ExternalLink, Menu,
} from 'lucide-react'
import { Wordmark } from '@/components/brand/Logo'
import { Spinner } from '@/components/common/ui'
import { Toaster } from '@/components/common/Toaster'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useStudio } from '@/store/studio'
import { cx } from '@/utils/format'

const NAV = [
  { to: '/rook-studio', label: 'Dashboard', icon: Gauge, end: true },
  { to: '/rook-studio/products', label: 'Products', icon: Shirt },
  { to: '/rook-studio/inventory', label: 'Inventory', icon: Boxes },
  { to: '/rook-studio/rook-box', label: 'Rook Box', icon: Package },
  { to: '/rook-studio/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/rook-studio/customers', label: 'Customers', icon: Users },
  { to: '/rook-studio/content', label: 'Content', icon: Brush },
  { to: '/rook-studio/media', label: '3D & Media', icon: Film },
  { to: '/rook-studio/marketing', label: 'Marketing', icon: Megaphone },
  { to: '/rook-studio/notifications', label: 'Notifications', icon: BellRing },
  { to: '/rook-studio/emails', label: 'Email templates', icon: Mail },
  { to: '/rook-studio/reports', label: 'Reports', icon: BarChart3 },
  { to: '/rook-studio/audit', label: 'Activity log', icon: ClipboardList },
  { to: '/rook-studio/settings', label: 'Settings', icon: Settings },
]

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-0.5" aria-label="ROOK Studio">
      {NAV.map(({ to, label, icon: I, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition', isActive ? 'bg-ruby text-cream' : 'text-espresso/75 hover:bg-espresso/[0.06] hover:text-espresso')}>
          <I className="size-[18px]" strokeWidth={1.7} /> {label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function StudioLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { studioSurface, studioDensity } = useStudio((s) => s.settings)
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }) }, [pathname])
  return (
    <div className={cx('min-h-dvh', studioSurface === 'cream' ? 'bg-cream' : 'bg-linen', studioDensity === 'compact' && '[&_section]:p-4 text-[95%]')}>
      <a href="#studio-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-ruby focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-espresso/10 bg-cream px-4 py-5 lg:flex">
        <Link to="/rook-studio" className="flex items-center gap-2 px-2"><Wordmark className="h-7 w-auto" /><span className="label-caps mt-1 !text-[10px] text-espresso/55">Studio</span></Link>
        <div className="mt-6 flex-1 overflow-y-auto"><SideNav /></div>
        <Link to="/" className="mt-4 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-espresso/70 hover:bg-espresso/[0.06]"><ExternalLink className="size-4" /> View storefront</Link>
      </aside>
      <div className="lg:pl-64">
        <header className="pt-safe sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-espresso/10 bg-cream/95 px-4 backdrop-blur lg:px-8">
          <button onClick={() => setOpen(true)} className="-ml-1 grid size-10 place-items-center rounded-full hover:bg-espresso/[0.06] lg:hidden" aria-label="Open Studio menu"><Menu className="size-5" /></button>
          <Link to="/rook-studio" className="flex items-center gap-2 lg:hidden"><Wordmark className="h-6 w-auto" /><span className="label-caps !text-[9px] text-espresso/55">Studio</span></Link>
          <p className="ml-auto hidden text-[12px] text-espresso/60 sm:block">Admin demo · all figures are sample data · changes stay in this browser</p>
          <span className="ml-auto grid size-8 place-items-center rounded-full bg-ruby text-[12px] font-bold text-cream sm:ml-3" title="Demo admin">RS</span>
        </header>
        <main id="studio-main" className="px-4 py-6 lg:px-8 lg:py-8">
          <Suspense fallback={<div className="grid min-h-[40vh] place-items-center"><Spinner className="size-6 text-ruby" /></div>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="pt-safe gap-0 bg-cream p-4 data-[side=left]:w-72">
          <SheetTitle className="px-2 py-2"><Wordmark className="h-7 w-auto" /></SheetTitle>
          <SheetDescription className="sr-only">Studio navigation</SheetDescription>
          <div className="mt-3 flex-1 overflow-y-auto"><SideNav onNavigate={() => setOpen(false)} /></div>
          <Link to="/" className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold text-espresso/70"><ExternalLink className="size-4" /> View storefront</Link>
        </SheetContent>
      </Sheet>
      <Toaster />
    </div>
  )
}
