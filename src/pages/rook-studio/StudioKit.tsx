import type { ReactNode } from 'react'
import { useSeo } from '@/hooks/useSeo'
import { cx } from '@/utils/format'

export function StudioHeader({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  useSeo({ title: `${title} · ROOK Studio`, noindex: true })
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] font-semibold text-espresso sm:text-3xl">{title}</h1>
        {intro && <p className="mt-1.5 max-w-2xl text-[14px] text-espresso/65">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('min-w-0 rounded-2xl bg-cream p-5 shadow-[0_1px_0_rgb(58_20_7/0.06)] ring-1 ring-espresso/[0.07]', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'default' | 'ruby' }) {
  return (
    <div className={cx('rounded-2xl p-5 ring-1', tone === 'ruby' ? 'bg-ruby text-cream ring-ruby' : 'bg-cream ring-espresso/[0.07]')}>
      <p className={cx('text-[12.5px] font-semibold', tone === 'ruby' ? 'text-cream/75' : 'text-espresso/60')}>{label}</p>
      <p className="tabular mt-2 text-[28px] font-bold leading-none">{value}</p>
      {hint && <p className={cx('mt-2 text-[12px]', tone === 'ruby' ? 'text-cream/70' : 'text-espresso/55')}>{hint}</p>}
    </div>
  )
}

export const SampleTag = () => <span className="rounded-full bg-linen px-2 py-0.5 text-[10.5px] font-semibold text-cocoa ring-1 ring-espresso/10">Sample data</span>

export const th = 'px-3 py-2.5 text-left text-[11.5px] font-semibold uppercase tracking-wider text-espresso/55'
export const td = 'px-3 py-3 align-middle text-[13.5px]'
export const field = 'h-10 w-full rounded-xl bg-linen px-3 text-[14px] outline-none ring-1 ring-transparent focus:bg-cream focus:ring-ruby'
export const CHART = { ruby: '#800102', box: '#6B0406', cocoa: '#5E2C16', espresso: '#3A1407', copper: '#C0723F', sand: '#D9A77E', linen: '#F4E2D4' }
