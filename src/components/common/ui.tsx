import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cx } from '@/utils/format'
import { Crown } from '@/components/brand/Logo'
import {
  AlertTriangle, ArrowRight, Bell, Box, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, Eye, Heart, Home, Info, LayoutGrid, Lock, LogOut, Mail, MapPin, Menu, Minus, Package, Pencil, Plus, Receipt, RotateCcw, Ruler, Search, Shirt, ShoppingBag, SlidersHorizontal, Smartphone, Sparkles, Star, Trash2, Truck, User, WifiOff, X, type LucideIcon,
} from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'cream'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition-[background,color,box-shadow,transform] duration-200 ease-[var(--ease-soft)] active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100 select-none whitespace-nowrap'
const variants: Record<Variant, string> = {
  primary: 'bg-ruby text-cream hover:bg-box-ruby shadow-[0_8px_20px_-10px_rgb(128_1_2/0.7)]',
  secondary: 'bg-transparent text-ruby ring-1 ring-inset ring-ruby/35 hover:ring-ruby hover:bg-ruby/[0.04]',
  ghost: 'text-espresso hover:bg-espresso/[0.06]',
  cream: 'bg-cream text-ruby hover:bg-linen',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-6 text-sm',
  lg: 'h-13 px-7 text-[15px] min-h-[52px]',
}

export const btn = (v: Variant = 'primary', s: Size = 'md', extra = '') => cx(base, variants[v], sizes[s], extra)

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  ({ variant = 'primary', size = 'md', className = '', ...rest }, ref) => (
    <button ref={ref} className={btn(variant, size, className)} {...rest} />
  ),
)

export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...rest }: LinkProps & { variant?: Variant; size?: Size }) {
  return <Link className={btn(variant, size, className)} {...rest} />
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cx('mx-auto w-full max-w-[1320px] px-5 sm:px-6 md:px-8 xl:px-10', className)}>{children}</div>
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={cx('label-caps text-ruby', className)}>{children}</p>
}

export function SectionTitle({ eyebrow, title, intro, className = '' }: { eyebrow?: string; title: ReactNode; intro?: ReactNode; className?: string }) {
  return (
    <div className={cx('max-w-2xl', className)}>
      {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
      <h2 className="text-[28px] leading-[1.1] text-ruby sm:text-4xl lg:text-[44px]">{title}</h2>
      {intro && <p className="mt-4 text-[15px] leading-relaxed text-espresso/75 sm:text-base">{intro}</p>}
    </div>
  )
}

export function Pill({ active, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx(
        'h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold transition-colors',
        active ? 'bg-espresso text-cream' : 'bg-linen text-espresso hover:bg-espresso/10',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={cx('inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)} aria-hidden />
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-xl bg-linen', className)} />
}

export function Notice({ children, tone = 'info', className = '' }: { children: ReactNode; tone?: 'info' | 'warn'; className?: string }) {
  return (
    <div
      role={tone === 'warn' ? 'alert' : 'note'}
      className={cx(
        'rounded-xl px-4 py-3 text-[13px] leading-relaxed',
        tone === 'warn' ? 'bg-ruby/[0.08] text-ruby' : 'bg-linen text-cocoa',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center sm:py-24">
      <Crown className="h-auto w-20 text-ruby/80" />
      <h1 className="mt-6 text-2xl text-ruby">{title}</h1>
      {body && <p className="mt-3 max-w-md text-[15px] leading-relaxed text-espresso/70">{body}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}

/** Icons — Lucide, 1.6 stroke. Kept behind one map so the whole app stays consistent. */
const L = (C: LucideIcon) => (p: { className?: string; filled?: boolean }) => (
  <C className={p.className} strokeWidth={1.6} aria-hidden fill={p.filled ? 'currentColor' : 'none'} />
)
export const Icon = {
  bag: L(ShoppingBag), heart: L(Heart), user: L(User), home: L(Home), grid: L(LayoutGrid), closet: L(Shirt),
  menu: L(Menu), close: L(X), arrow: L(ArrowRight), back: L(ChevronLeft), plus: L(Plus), minus: L(Minus),
  check: L(Check), box: L(Package), cube: L(Box), truck: L(Truck), bell: L(Bell), search: L(Search),
  eye: L(Eye), filter: L(SlidersHorizontal), trash: L(Trash2), edit: L(Pencil), star: L(Star), sparkle: L(Sparkles),
  calendar: L(CalendarDays), refresh: L(RotateCcw), download: L(Download), mail: L(Mail), phone: L(Smartphone),
  lock: L(Lock), logout: L(LogOut), map: L(MapPin), receipt: L(Receipt), chevronDown: L(ChevronDown), chevronRight: L(ChevronRight),
  wifiOff: L(WifiOff), info: L(Info), alert: L(AlertTriangle), copy: L(Copy), external: L(ExternalLink), ruler: L(Ruler),
}
