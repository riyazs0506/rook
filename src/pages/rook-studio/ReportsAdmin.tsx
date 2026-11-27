import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useStudio, type StudioSettings } from '@/store/studio'
import { useOrders } from '@/store/orders'
import { useToast } from '@/store/toast'
import { SAMPLE_CUSTOMERS, SAMPLE_MONTHLY, SAMPLE_TRAFFIC } from '@/data/samples'
import { resetAllDemoData } from '@/services/storage'
import { Button } from '@/components/common/ui'
import { Switch } from '@/components/ui/switch'
import { IntroPlayer } from '@/components/animations/Intro'
import { money, STATUS_LABEL, timeAgo, cx } from '@/utils/format'
import { useState } from 'react'
import { Card, CHART, field, SampleTag, StudioHeader, td, th } from './StudioKit'
import { inrShort } from './Dashboard'

const tip = { borderRadius: 12, border: 'none', background: '#FDF1E6' }
const axis = { fontSize: 12, fill: '#5E2C16' }

export function ReportsAdmin() {
  const products = useStudio((s) => s.products)
  const orders = useOrders((s) => s.orders)
  // Units sold per product, from the sample + demo orders.
  const perf = useMemo(() => {
    const units = new Map<string, number>()
    orders.filter((o) => o.status !== 'cancelled').forEach((o) => o.lines.forEach((l) => (l.kind === 'single' ? units.set(l.productId, (units.get(l.productId) ?? 0) + l.qty) : l.shirts.forEach((s) => units.set(s.productId, (units.get(s.productId) ?? 0) + l.qty)))))
    return [...units.entries()].map(([id, n]) => ({ name: products.find((p) => p.id === id)?.colourName ?? id, units: n })).sort((a, b) => b.units - a.units).slice(0, 8)
  }, [orders, products])
  const statusData = useMemo(() => {
    const m = new Map<string, number>()
    orders.forEach((o) => m.set(STATUS_LABEL[o.status], (m.get(STATUS_LABEL[o.status]) ?? 0) + 1))
    return [...m.entries()].map(([name, value]) => ({ name, value }))
  }, [orders])
  const cities = useMemo(() => {
    const m = new Map<string, number>()
    SAMPLE_CUSTOMERS.forEach((c) => m.set(c.city, (m.get(c.city) ?? 0) + 1))
    return [...m.entries()].map(([city, customers]) => ({ city, customers })).sort((a, b) => b.customers - a.customers)
  }, [])
  const aov = Math.round(SAMPLE_MONTHLY.reduce((a, m) => a + m.revenue, 0) / SAMPLE_MONTHLY.reduce((a, m) => a + m.orders, 0))
  const PIE = [CHART.ruby, CHART.copper, CHART.cocoa, CHART.sand, CHART.espresso, CHART.box, '#9b6b4f', '#c9a98a']
  return (
    <div>
      <StudioHeader title="Reports" intro={<>Sales, products, orders and customers. <SampleTag /></>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <Card title="Sales · revenue and orders" action={<span className="tabular text-[12.5px] text-espresso/60">Avg. order {money(aov)}</span>}>
          <div className="h-64"><ResponsiveContainer>
            <LineChart data={SAMPLE_MONTHLY}>
              <CartesianGrid stroke="#3A140712" vertical={false} />
              <XAxis dataKey="month" tick={axis} tickLine={false} axisLine={false} />
              <YAxis yAxisId="r" tickFormatter={inrShort} tick={axis} tickLine={false} axisLine={false} width={56} />
              <YAxis yAxisId="o" orientation="right" tick={axis} tickLine={false} axisLine={false} width={32} />
              <Tooltip contentStyle={tip} formatter={(v, n) => (n === 'Revenue' ? money(Number(v)) : v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="r" name="Revenue" dataKey="revenue" stroke={CHART.ruby} strokeWidth={2.5} dot={false} />
              <Line yAxisId="o" name="Orders" dataKey="orders" stroke={CHART.copper} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer></div>
        </Card>
        <Card title="Product performance · units in listed orders">
          <div className="h-64"><ResponsiveContainer>
            <BarChart data={perf} layout="vertical" margin={{ left: 12 }}>
              <CartesianGrid stroke="#3A140712" horizontal={false} />
              <XAxis type="number" tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={110} />
              <Tooltip contentStyle={tip} />
              <Bar dataKey="units" fill={CHART.ruby} radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer></div>
        </Card>
        <Card title="Order analytics · status">
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-56"><ResponsiveContainer><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} stroke="none" paddingAngle={2}>{statusData.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}</Pie><Tooltip contentStyle={tip} /></PieChart></ResponsiveContainer></div>
            <ul className="space-y-1.5 text-[13px]">{statusData.map((s, i) => <li key={s.name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: PIE[i % PIE.length] }} />{s.name}<span className="tabular ml-auto font-semibold">{s.value}</span></li>)}</ul>
          </div>
        </Card>
        <Card title="Customer analytics · visits and carts this week">
          <div className="h-56"><ResponsiveContainer>
            <BarChart data={SAMPLE_TRAFFIC}>
              <CartesianGrid stroke="#3A140712" vertical={false} />
              <XAxis dataKey="day" tick={axis} tickLine={false} axisLine={false} />
              <YAxis tick={axis} tickLine={false} axisLine={false} width={40} />
              <Tooltip contentStyle={tip} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar name="Visits" dataKey="visits" fill={CHART.sand} radius={[6, 6, 0, 0]} />
              <Bar name="Carts" dataKey="carts" fill={CHART.ruby} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer></div>
          <p className="mt-3 text-[12.5px] text-espresso/60">Customers by city: {cities.map((c) => `${c.city} ${c.customers}`).join(' · ')}</p>
        </Card>
      </div>
    </div>
  )
}

export function AuditAdmin() {
  const audit = useStudio((s) => s.audit)
  return (
    <div>
      <StudioHeader title="Activity log" intro="Changes made in ROOK Studio in this browser." />
      <div className="overflow-x-auto rounded-2xl bg-cream ring-1 ring-espresso/[0.07]">
        <table className="w-full min-w-[520px]">
          <thead className="border-b border-espresso/10"><tr><th className={th}>When</th><th className={th}>Action</th><th className={th}>Detail</th></tr></thead>
          <tbody className="divide-y divide-espresso/[0.07]">{audit.map((a) => <tr key={a.id}><td className={cx(td, 'whitespace-nowrap text-espresso/60')}>{timeAgo(a.at)}</td><td className={cx(td, 'font-semibold')}>{a.action}</td><td className={td}>{a.detail}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}

export function SettingsAdmin() {
  const { settings, setSettings, resetCatalog } = useStudio()
  const toast = useToast((s) => s.show)
  const [admin, setAdmin] = useState({ name: 'Rook Studio Admin', email: 'admin@rook.example' })
  const [intro, setIntro] = useState(false)
  const set = (s: Partial<StudioSettings>) => setSettings(s)
  return (
    <div>
      <StudioHeader title="Settings" intro="Admin profile, theme, store configuration and demo settings." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <Card title="Admin profile">
          <div className="grid gap-3">
            <input className={field} value={admin.name} onChange={(e) => setAdmin({ ...admin, name: e.target.value })} aria-label="Admin name" />
            <input className={field} value={admin.email} onChange={(e) => setAdmin({ ...admin, email: e.target.value })} aria-label="Admin email" />
            <p className="text-[12.5px] text-espresso/55">Demo admin — roles and permissions need a backend and aren’t enforced here.</p>
            <Button variant="secondary" onClick={() => toast({ title: 'Profile saved (demo)' })}>Save profile</Button>
          </div>
        </Card>
        <Card title="Theme">
          <div className="min-w-0 space-y-4">
            <div><p className="mb-2 text-[13px] font-semibold">Studio surface</p><div className="flex gap-2">{(['linen', 'cream'] as const).map((s) => <button key={s} onClick={() => set({ studioSurface: s })} aria-pressed={settings.studioSurface === s} className={cx('h-10 rounded-xl px-4 text-[13px] font-semibold capitalize ring-1', settings.studioSurface === s ? 'ring-2 ring-ruby' : 'ring-espresso/10', s === 'linen' ? 'bg-linen' : 'bg-cream')}>{s}</button>)}</div></div>
            <div><p className="mb-2 text-[13px] font-semibold">Density</p><div className="flex gap-2">{(['comfortable', 'compact'] as const).map((s) => <button key={s} onClick={() => set({ studioDensity: s })} aria-pressed={settings.studioDensity === s} className={cx('h-10 rounded-xl bg-cream px-4 text-[13px] font-semibold capitalize ring-1', settings.studioDensity === s ? 'ring-2 ring-ruby' : 'ring-espresso/10')}>{s}</button>)}</div></div>
          </div>
        </Card>
        <Card title="Store configuration">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-[12.5px] font-semibold">Store name<input className={cx(field, 'mt-1')} value={settings.storeName} onChange={(e) => set({ storeName: e.target.value })} /></label>
            <label className="block text-[12.5px] font-semibold">Support email<input className={cx(field, 'mt-1')} value={settings.supportEmail} onChange={(e) => set({ supportEmail: e.target.value })} /></label>
            <label className="block text-[12.5px] font-semibold">Support phone<input className={cx(field, 'mt-1')} value={settings.supportPhone} onChange={(e) => set({ supportPhone: e.target.value })} /></label>
            <label className="block text-[12.5px] font-semibold">Low-stock threshold<input type="number" min={1} className={cx(field, 'mt-1')} value={settings.lowStockThreshold} onChange={(e) => set({ lowStockThreshold: Math.max(1, Number(e.target.value)) })} /></label>
          </div>
        </Card>
        <Card title="Frontend demo settings">
          <div className="min-w-0 space-y-4">
            <div className="flex items-center justify-between gap-3"><span><span className="block text-[13.5px] font-semibold">Brand introduction</span><span className="text-[12px] text-espresso/55">Plays on the homepage for first-time visits</span></span><Switch checked={settings.introEnabled} onCheckedChange={(v) => set({ introEnabled: v })} /></div>
            <label className="block text-[12.5px] font-semibold">How often
              <select className={cx(field, 'mt-1')} value={settings.introFrequency} onChange={(e) => set({ introFrequency: e.target.value as StudioSettings['introFrequency'] })} disabled={!settings.introEnabled}>
                <option value="session">Once per browser session</option><option value="day">Once a day</option><option value="always">Every visit to the homepage</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setIntro(true)}>Play intro now</Button>
              <Button variant="secondary" size="sm" onClick={() => { resetCatalog(); toast({ title: 'Studio data restored to samples' }) }}>Restore sample catalogue & prices</Button>
              <Button variant="ghost" size="sm" onClick={async () => { await resetAllDemoData(); location.href = '/rook-studio' }}>Reset all demo data</Button>
            </div>
          </div>
        </Card>
      </div>
      {intro && <IntroPlayer onDone={() => setIntro(false)} />}
    </div>
  )
}
