import { useState } from 'react'
import type { Coupon } from '@/types'
import { useStudio, type Campaign } from '@/store/studio'
import { usePrefs } from '@/store/prefs'
import { useToast } from '@/store/toast'
import { SAMPLE_SUBSCRIBERS } from '@/data/samples'
import { notify } from '@/services/notify'
import { Button, Icon } from '@/components/common/ui'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmailPreview } from '@/components/common/EmailPreview'
import { Crown } from '@/components/brand/Logo'
import { cx, dateLong, money } from '@/utils/format'
import { Card, field, SampleTag, StudioHeader, td, th } from './StudioKit'

const tabList = 'h-auto flex-wrap justify-start gap-1 rounded-2xl bg-cream p-1 ring-1 ring-espresso/[0.07]'
const tabTrig = 'rounded-xl px-4 py-2 text-[13px] font-semibold data-[state=active]:bg-ruby data-[state=active]:text-cream'

export function MarketingAdmin() {
  const { coupons, upsertCoupon, deleteCoupon, campaigns, upsertCampaign } = useStudio()
  const localSub = usePrefs((s) => s.newsletterEmail)
  const toast = useToast((s) => s.show)
  const [c, setC] = useState<Coupon | null>(null)
  const [cp, setCp] = useState<Campaign | null>(null)
  const subs = [...(localSub ? [{ email: localSub, name: 'Subscribed in this browser', since: new Date().toISOString() }] : []), ...SAMPLE_SUBSCRIBERS]
  return (
    <div>
      <StudioHeader title="Marketing" intro="Coupons, offers and campaigns, and newsletter subscribers. Campaigns are previews — nothing is sent." />
      <Tabs defaultValue="coupons">
        <TabsList className={tabList}>
          <TabsTrigger className={tabTrig} value="coupons">Coupons</TabsTrigger>
          <TabsTrigger className={tabTrig} value="campaigns">Offers & campaigns</TabsTrigger>
          <TabsTrigger className={tabTrig} value="subscribers">Subscribers</TabsTrigger>
        </TabsList>
        <TabsContent value="coupons" className="mt-4">
          <Card title="Coupon codes" action={<Button size="sm" onClick={() => setC({ code: '', kind: 'percent', value: 10, minSubtotal: 999, description: '', active: true })}><Icon.plus className="size-4" /> New coupon</Button>}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="border-b border-espresso/10"><tr><th className={th}>Code</th><th className={th}>Discount</th><th className={th}>Minimum</th><th className={th}>Description</th><th className={th}>Active</th><th className={th} /></tr></thead>
                <tbody className="divide-y divide-espresso/[0.07]">
                  {coupons.map((x) => (
                    <tr key={x.code}>
                      <td className={cx(td, 'font-mono font-semibold')}>{x.code}</td>
                      <td className={td}>{x.kind === 'percent' ? `${x.value}%` : money(x.value)}</td>
                      <td className={cx(td, 'tabular')}>{money(x.minSubtotal)}</td>
                      <td className={td}>{x.description}</td>
                      <td className={td}><Switch checked={x.active} onCheckedChange={(v) => upsertCoupon({ ...x, active: v })} aria-label={`${x.code} active`} /></td>
                      <td className={cx(td, 'text-right')}><button className="text-[12.5px] font-semibold text-ruby" onClick={() => setC(x)}>Edit</button> · <button className="text-[12.5px] font-semibold text-espresso/55" onClick={() => deleteCoupon(x.code)}>Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[12.5px] text-espresso/55">Active coupons work at the storefront checkout in this browser.</p>
          </Card>
        </TabsContent>
        <TabsContent value="campaigns" className="mt-4">
          <Card title="Campaigns" action={<Button size="sm" onClick={() => setCp({ id: `cp${Date.now()}`, name: '', channel: 'email', subject: '', body: '', status: 'draft', createdAt: new Date().toISOString() })}><Icon.plus className="size-4" /> New campaign</Button>}>
            <div className="grid gap-3 lg:grid-cols-2">
              {campaigns.map((x) => (
                <div key={x.id} className="rounded-xl bg-linen p-4">
                  <div className="flex items-center justify-between gap-2"><strong className="text-[14px]">{x.name}</strong><span className={cx('rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize', x.status === 'sent' ? 'bg-emerald-700/10 text-emerald-800' : x.status === 'scheduled' ? 'bg-amber-100 text-amber-900' : 'bg-espresso/10')}>{x.status === 'sent' ? 'sent (sample)' : x.status}</span></div>
                  <p className="mt-1 text-[12.5px] capitalize text-espresso/60">{x.channel} · {dateLong(x.createdAt)}</p>
                  <p className="mt-2 text-[13.5px] font-semibold">{x.subject}</p>
                  <p className="text-[13px] text-espresso/70">{x.body}</p>
                  <div className="mt-3 flex gap-3 text-[12.5px] font-semibold">
                    <button className="text-ruby" onClick={() => setCp(x)}>Edit</button>
                    {x.channel !== 'email' && <button className="text-espresso/70 hover:text-ruby" onClick={() => { notify('new_collection', { title: x.subject, body: x.body, url: '/collections/new-arrivals' }); toast({ title: 'Shown to the demo customer', body: 'As an in-app notification in this browser.' }) }}>Show to demo customer</button>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
        <TabsContent value="subscribers" className="mt-4">
          <Card title={`Newsletter subscribers · ${subs.length}`} action={<SampleTag />}>
            <ul className="divide-y divide-espresso/10">
              {subs.map((s) => <li key={s.email} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]"><span><strong>{s.email}</strong><span className="block text-[12px] text-espresso/55">{s.name}</span></span><span className="text-[12px] text-espresso/55">since {dateLong(s.since)}</span></li>)}
            </ul>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!c} onOpenChange={(o) => !o && setC(null)}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
          {c && (
            <>
              <DialogTitle className="text-lg font-semibold">{coupons.some((x) => x.code === c.code) ? 'Edit coupon' : 'New coupon'}</DialogTitle>
              <DialogDescription className="sr-only">Coupon details</DialogDescription>
              <div className="grid gap-3">
                <input className={cx(field, 'font-mono uppercase')} value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="CODE" aria-label="Code" />
                <div className="grid grid-cols-2 gap-2">
                  <select className={field} value={c.kind} onChange={(e) => setC({ ...c, kind: e.target.value as Coupon['kind'] })} aria-label="Type"><option value="percent">Percent off</option><option value="flat">Flat ₹ off</option></select>
                  <input type="number" min={1} className={field} value={c.value} onChange={(e) => setC({ ...c, value: Number(e.target.value) })} aria-label="Value" />
                </div>
                <input type="number" min={0} className={field} value={c.minSubtotal} onChange={(e) => setC({ ...c, minSubtotal: Number(e.target.value) })} aria-label="Minimum subtotal" placeholder="Minimum subtotal" />
                <input className={field} value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} placeholder="Description" aria-label="Description" />
                <Button disabled={c.code.length < 3 || c.value <= 0 || (c.kind === 'percent' && c.value > 90)} onClick={() => { upsertCoupon(c); setC(null) }}>Save coupon</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!cp} onOpenChange={(o) => !o && setCp(null)}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-md">
          {cp && (
            <>
              <DialogTitle className="text-lg font-semibold">Campaign</DialogTitle>
              <DialogDescription className="sr-only">Campaign details</DialogDescription>
              <div className="grid gap-3">
                <input className={field} value={cp.name} onChange={(e) => setCp({ ...cp, name: e.target.value })} placeholder="Campaign name" aria-label="Name" />
                <select className={field} value={cp.channel} onChange={(e) => setCp({ ...cp, channel: e.target.value as Campaign['channel'] })} aria-label="Channel"><option value="email">Email</option><option value="push">Push</option><option value="banner">Site banner</option></select>
                <input className={field} value={cp.subject} onChange={(e) => setCp({ ...cp, subject: e.target.value })} placeholder="Subject / title" aria-label="Subject" />
                <textarea rows={3} className={cx(field, 'h-auto py-2')} value={cp.body} onChange={(e) => setCp({ ...cp, body: e.target.value })} placeholder="Message" aria-label="Message" />
                <select className={field} value={cp.status} onChange={(e) => setCp({ ...cp, status: e.target.value as Campaign['status'] })} aria-label="Status"><option value="draft">Draft</option><option value="scheduled">Scheduled</option></select>
                <Button disabled={!cp.name || !cp.subject} onClick={() => { upsertCampaign(cp); setCp(null) }}>Save campaign</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function NotificationsAdmin() {
  const { rules, setRule } = useStudio()
  const toast = useToast((s) => s.show)
  const [title, setTitle] = useState('Your ROOK package is on its way.')
  const [body, setBody] = useState('Order RK-DEMO-1077 left the workshop with Demo Courier.')
  return (
    <div>
      <StudioHeader title="Notifications" intro="Which events notify customers, and on which channels. Email and push are previews in this frontend demo; in-app notifications work in this browser." />
      <Card title="Notification events">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead className="border-b border-espresso/10"><tr><th className={th}>Event</th><th className={th}>Email</th><th className={th}>Push</th><th className={th}>In-app</th></tr></thead>
            <tbody className="divide-y divide-espresso/[0.07]">
              {rules.map((r) => (
                <tr key={r.key}>
                  <td className={td}><strong>{r.label}</strong>{r.required && <span className="ml-2 rounded bg-espresso/10 px-1.5 text-[10.5px] font-semibold">required</span>}</td>
                  {(['email', 'push', 'inApp'] as const).map((ch) => (
                    <td key={ch} className={td}><Switch checked={r[ch]} disabled={r.required && ch !== 'push'} onCheckedChange={(v) => setRule(r.key, { [ch]: v })} aria-label={`${r.label} ${ch}`} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-espresso/55">Required transactional messages (orders, payments, account) can’t be switched off.</p>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Push notification preview">
          <div className="grid gap-3">
            <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Push title" />
            <textarea rows={2} className={cx(field, 'h-auto py-2')} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Push message" />
          </div>
          <div className="mx-auto mt-5 w-full max-w-[340px] rounded-[30px] bg-espresso p-3 shadow-[var(--shadow-lift)]">
            <div className="rounded-[22px] bg-[linear-gradient(160deg,#5E2C16,#3A1407)] p-3 pb-16 pt-8">
              <p className="tabular text-center text-3xl font-semibold text-cream/90">9:41</p>
              <div className="mt-6 rounded-2xl bg-cream/90 p-3 backdrop-blur">
                <div className="flex items-center gap-2 text-[11px] text-espresso/60"><span className="grid size-5 place-items-center rounded-md bg-ruby"><Crown className="h-auto w-3.5 text-cream" /></span>ROOK · now</div>
                <p className="mt-1 text-[13px] font-semibold text-espresso">{title}</p>
                <p className="text-[12.5px] text-espresso/75">{body}</p>
              </div>
            </div>
          </div>
          <Button className="mt-4 w-full" variant="secondary" onClick={() => { notify('order_dispatched', { title, body, url: '/account/notifications' }); toast({ title: 'Added to the demo customer’s notifications', body: 'Shown on this device too if notifications are enabled.' }) }}>Send to demo customer (in-app)</Button>
        </Card>
        <Card title="Email template preview" action={<a href="/rook-studio/emails" className="text-[12.5px] font-semibold text-ruby">Open full previews</a>}>
          <div className="max-h-[560px] overflow-y-auto"><EmailPreview initial="order_dispatched" /></div>
        </Card>
      </div>
    </div>
  )
}

export function EmailsAdmin() {
  return (
    <div>
      <StudioHeader title="Email templates" intro="Branded templates with desktop and mobile previews, subject lines and plain-text versions. Previews only — no email is sent from this demo." />
      <EmailPreview />
    </div>
  )
}
