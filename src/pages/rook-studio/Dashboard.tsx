import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SAMPLE_CUSTOMERS, SAMPLE_MONTHLY, SAMPLE_PACK_MIX } from '@/data/samples'
import { useStudio } from '@/store/studio'
import { useOrders } from '@/store/orders'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { money, STATUS_LABEL, timeAgo } from '@/utils/format'
import { Card, CHART, SampleTag, Stat, StudioHeader } from './StudioKit'

const PIE = [CHART.ruby, CHART.copper, CHART.cocoa, CHART.sand, CHART.espresso]
export const inrShort = (n: number) => (n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${Math.round(n / 1000)}k`)

export default function Dashboard() {
  const products = useStudio((s) => s.products)
  const audit = useStudio((s) => s.audit)
  const threshold = useStudio((s) => s.settings.lowStockThreshold)
  const orders = useOrders((s) => s.orders)
  const revenue = SAMPLE_MONTHLY.reduce((a, m) => a + m.revenue, 0)
  const nov = SAMPLE_MONTHLY[SAMPLE_MONTHLY.length - 1]
  const oct = SAMPLE_MONTHLY[SAMPLE_MONTHLY.length - 2]
  const growth = Math.round(((nov.revenue - oct.revenue) / oct.revenue) * 100)
  const low = products.filter((p) => Object.values(p.stock).some((n) => n > 0 && n <= threshold)).length
  const best = [...products].filter((p) => p.bestseller).sort((a, b) => a.bestseller! - b.bestseller!).slice(0, 5)
  return (
    <div>
      <StudioHeader title="Dashboard" intro={<>Good morning. Here’s how ROOK is doing — <SampleTag /></>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat tone="ruby" label="Revenue · 6 months" value={inrShort(revenue)} hint={`November ${money(nov.revenue)} · ${growth >= 0 ? '+' : ''}${growth}% vs October`} />
        <Stat label="Orders · November" value={nov.orders} hint={`${orders.length} orders in the demo list`} />
        <Stat label="Products" value={products.filter((p) => p.status === 'active').length} hint={`${low} with low stock`} />
        <Stat label="Customers" value={SAMPLE_CUSTOMERS.length} hint="Sample customer list" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card title="Revenue by month" action={<SampleTag />}>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={SAMPLE_MONTHLY} margin={{ left: 0, right: 8, top: 8 }}>
                <defs><linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={CHART.ruby} stopOpacity={0.35} /><stop offset="1" stopColor={CHART.ruby} stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#3A140712" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5E2C16' }} />
                <YAxis tickFormatter={inrShort} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5E2C16' }} width={56} />
                <Tooltip formatter={(v) => money(Number(v))} contentStyle={{ borderRadius: 12, border: 'none', background: '#FDF1E6' }} />
                <Area type="monotone" dataKey="revenue" stroke={CHART.ruby} strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Order mix" action={<SampleTag />}>
          <div className="h-48">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={SAMPLE_PACK_MIX} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2} stroke="none">
                  {SAMPLE_PACK_MIX.map((_, i) => <Cell key={i} fill={PIE[i]} />)}
                </Pie>
                <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, border: 'none', background: '#FDF1E6' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-1.5 text-[12.5px]">
            {SAMPLE_PACK_MIX.map((m, i) => <li key={m.name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: PIE[i] }} />{m.name} <span className="tabular ml-auto text-espresso/60">{m.value}%</span></li>)}
          </ul>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Bestselling products" action={<Link to="/rook-studio/reports" className="text-[12.5px] font-semibold text-ruby">Reports</Link>}>
          <ol className="space-y-3">
            {best.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className="tabular w-4 text-[12px] font-bold text-espresso/45">{i + 1}</span>
                <span className="grid size-10 place-items-center rounded-lg bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="size-8" /></span>
                <Link to={`/rook-studio/products/${p.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-semibold hover:text-ruby">{p.styleName} · {p.colourName}</Link>
              </li>
            ))}
          </ol>
        </Card>
        <Card title="Recent orders" action={<Link to="/rook-studio/orders" className="text-[12.5px] font-semibold text-ruby">All orders</Link>}>
          <ul className="divide-y divide-espresso/10">
            {orders.slice(0, 6).map((o) => (
              <li key={o.id}>
                <Link to={`/rook-studio/orders/${o.id}`} className="flex items-center gap-3 py-2.5 text-[13px] hover:text-ruby">
                  <span className="min-w-0 flex-1"><strong className="block">{o.id}</strong><span className="text-espresso/55">{o.address.fullName} · {timeAgo(o.createdAt)}</span></span>
                  <span className="text-[11.5px] text-espresso/60">{STATUS_LABEL[o.status]}</span>
                  <span className="tabular font-semibold">{money(o.quote.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent activity" action={<Link to="/rook-studio/audit" className="text-[12.5px] font-semibold text-ruby">Activity log</Link>}>
          <ul className="space-y-3">
            {audit.slice(0, 7).map((a) => (
              <li key={a.id} className="flex gap-3 text-[13px]">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ruby" />
                <span className="min-w-0 flex-1"><strong>{a.action}</strong> <span className="text-espresso/65">{a.detail}</span><span className="block text-[11.5px] text-espresso/45">{timeAgo(a.at)}</span></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
