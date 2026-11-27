import { useMemo, useState } from 'react'
import { renderEmail, TEMPLATE_LIST, type TemplateKey } from '@/services/email'
import { useAllProducts } from '@/hooks/useCatalog'
import { useOrders } from '@/store/orders'
import { useAuth } from '@/store/auth'
import { useStudio } from '@/store/studio'
import { cx } from '@/utils/format'
import { Icon } from './ui'

/** Frontend-only email template previews: desktop / mobile, HTML / plain text. */
export function EmailPreview({ initial = 'order_confirmation' as TemplateKey }) {
  const [key, setKey] = useState<TemplateKey>(initial)
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [format, setFormat] = useState<'html' | 'text'>('html')
  const products = useAllProducts()
  const orders = useOrders((s) => s.orders)
  const user = useAuth((s) => s.user)
  const supportEmail = useStudio((s) => s.settings.supportEmail)
  const order = orders.find((o) => o.customerId === 'demo') ?? orders[0]
  const email = useMemo(
    () => renderEmail(key, { name: user?.name ?? order?.address.fullName ?? 'Arun Kumar', order, products: key === 'new_collection' ? products.filter((p) => p.styleId === 'campus-check') : products, storeUrl: location.origin, supportEmail }),
    [key, user, order, products, supportEmail],
  )
  const groups = [...new Set(TEMPLATE_LIST.map((t) => t.group))]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav aria-label="Email templates" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:block lg:space-y-5 lg:overflow-visible lg:px-0">
        {groups.map((g) => (
          <div key={g} className="contents lg:block">
            <p className="label-caps mb-2 hidden text-espresso/50 lg:block">{g}</p>
            {TEMPLATE_LIST.filter((t) => t.group === g).map((t) => (
              <button key={t.key} onClick={() => setKey(t.key)} aria-pressed={key === t.key} className={cx('shrink-0 rounded-full px-3.5 py-2 text-left text-[13px] font-semibold transition lg:block lg:w-full lg:rounded-xl', key === t.key ? 'bg-ruby text-cream' : 'bg-linen hover:bg-espresso/10 lg:bg-transparent')}>
                {t.name}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="min-w-0">
        <div className="rounded-2xl bg-linen p-4 text-[13.5px]">
          <p><span className="text-espresso/55">Subject:</span> <strong>{email.subject}</strong></p>
          <p className="mt-1"><span className="text-espresso/55">Preview text:</span> {email.preheader}</p>
          <p className="mt-1"><span className="text-espresso/55">From:</span> ROOK Heritage Wear &lt;{supportEmail}&gt;</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(['desktop', 'mobile'] as const).map((d) => (
            <button key={d} onClick={() => setDevice(d)} aria-pressed={device === d} className={cx('inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold capitalize', device === d ? 'bg-espresso text-cream' : 'bg-linen')}>
              {d === 'mobile' ? <Icon.phone className="size-4" /> : <Icon.grid className="size-4" />} {d}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-espresso/15" />
          {(['html', 'text'] as const).map((f) => (
            <button key={f} onClick={() => setFormat(f)} aria-pressed={format === f} className={cx('h-9 rounded-full px-3.5 text-[12.5px] font-semibold', format === f ? 'bg-espresso text-cream' : 'bg-linen')}>
              {f === 'html' ? 'HTML' : 'Plain text'}
            </button>
          ))}
          <span className="ml-auto rounded-full bg-cream px-3 py-1.5 text-[11.5px] font-semibold text-cocoa ring-1 ring-espresso/10">Preview only — never sent</span>
        </div>
        <div className="mt-4 flex justify-center rounded-2xl bg-espresso/[0.04] p-3 sm:p-6">
          <div className={cx('w-full overflow-hidden rounded-xl bg-white shadow-[var(--shadow-lift)] transition-all duration-500', device === 'mobile' ? 'max-w-[375px]' : 'max-w-[760px]')}>
            {format === 'html' ? (
              <iframe title={`${email.name} preview`} srcDoc={email.html} className="block h-[640px] w-full border-0" sandbox="" />
            ) : (
              <pre className="h-[640px] overflow-auto whitespace-pre-wrap p-6 font-mono text-[12.5px] leading-relaxed text-espresso">{email.text}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
