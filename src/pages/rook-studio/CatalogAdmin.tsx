import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { BundleTier, Category, CollarSize, ColourFamily, Fit, PatternKind, PricingConfig, Product, Tone } from '@/types'
import { useStudio } from '@/store/studio'
import { useToast } from '@/store/toast'
import { COLOUR_FAMILIES } from '@/data/products'
import { Button, ButtonLink, EmptyState, Icon } from '@/components/common/ui'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { ProductImage } from '@/components/products/ProductImage'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { Tower } from '@/components/rook-box/Tower'
import { totalStock } from '@/services/catalog'
import { cx, money, perShirt } from '@/utils/format'
import { Card, field, SampleTag, StudioHeader, td, th } from './StudioKit'

const SIZES: CollarSize[] = [36, 38, 40, 42, 44]

export function ProductsAdmin() {
  const products = useStudio((s) => s.products)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'draft'>('all')
  const [cat, setCat] = useState<'all' | Category>('all')
  const list = products.filter((p) => (status === 'all' || p.status === status) && (cat === 'all' || p.category === cat) && `${p.styleName} ${p.colourName} ${p.slug}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div>
      <StudioHeader title="Products" intro={`${products.length} products · edits appear in the storefront immediately (this browser only).`}>
        <ButtonLink to="/rook-studio/products/new"><Icon.plus className="size-4" /> Add product</ButtonLink>
      </StudioHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" aria-label="Search products" className={cx(field, 'max-w-xs bg-cream')} />
        <select value={status} onChange={(e) => setStatus(e.target.value as never)} className={cx(field, 'w-auto bg-cream')} aria-label="Status"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option></select>
        <select value={cat} onChange={(e) => setCat(e.target.value as never)} className={cx(field, 'w-auto bg-cream')} aria-label="Category"><option value="all">All categories</option><option value="formal">Formal</option><option value="casual">Casual</option></select>
      </div>
      {/* Cards on phones, table on larger screens */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:hidden">
        {list.map((p) => (
          <Link key={p.id} to={`/rook-studio/products/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-cream p-3 ring-1 ring-espresso/[0.07]">
            <span className="grid size-14 place-items-center rounded-xl bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="size-12" /></span>
            <span className="min-w-0 flex-1"><strong className="block truncate text-[14px]">{p.styleName} · {p.colourName}</strong><span className="text-[12px] capitalize text-espresso/60">{p.category} · {p.tone} · stock {totalStock(p)}</span></span>
            <StatusPill s={p.status} />
          </Link>
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl bg-cream ring-1 ring-espresso/[0.07] md:block">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-espresso/10"><tr><th className={th}>Product</th><th className={th}>Category</th><th className={th}>Colour</th><th className={th}>Fits</th><th className={th}>Stock</th><th className={th}>Price</th><th className={th}>Box</th><th className={th}>Status</th></tr></thead>
          <tbody className="divide-y divide-espresso/[0.07]">
            {list.map((p) => <ProductRow key={p.id} p={p} />)}
          </tbody>
        </table>
      </div>
      {!list.length && <EmptyState title="No products match" />}
    </div>
  )
}

function StatusPill({ s }: { s: Product['status'] }) {
  return <span className={cx('rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold capitalize', s === 'active' ? 'bg-emerald-700/10 text-emerald-800' : 'bg-espresso/10 text-espresso/70')}>{s}</span>
}

function ProductRow({ p }: { p: Product }) {
  const pricing = useStudio((s) => s.pricing)
  const nav = useNavigate()
  return (
    <tr className="cursor-pointer hover:bg-linen/60" onClick={() => nav(`/rook-studio/products/${p.id}`)}>
      <td className={td}>
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-lg bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="size-9" /></span>
          <span><Link to={`/rook-studio/products/${p.id}`} className="font-semibold hover:text-ruby" onClick={(e) => e.stopPropagation()}>{p.styleName}</Link><span className="block text-[12px] text-espresso/55">{p.slug}</span></span>
        </div>
      </td>
      <td className={cx(td, 'capitalize')}>{p.category} · {p.tone}</td>
      <td className={td}>{p.colourName}</td>
      <td className={cx(td, 'capitalize')}>{p.fits.join(', ')}</td>
      <td className={cx(td, 'tabular')}>{totalStock(p)}</td>
      <td className={cx(td, 'tabular')}>{money(p.price ?? pricing.single)}</td>
      <td className={td}>{p.bundleEligible ? 'Yes' : 'No'}</td>
      <td className={td}><StatusPill s={p.status} /></td>
    </tr>
  )
}

const blank = (): Product => ({
  id: `p_new_${Date.now().toString(36)}`,
  slug: '',
  styleId: '',
  styleName: '',
  colourName: '',
  colourFamily: 'White',
  category: 'formal',
  tone: 'white',
  everyday: false,
  fabric: { kind: 'oxford', base: '#F7F4EE', accent: '#7E9CC4' },
  material: '100% cotton, 120 GSM',
  description: '',
  details: ['Classic collar', 'Crown embroidered on the left chest'],
  fits: ['regular', 'slim'],
  sizes: SIZES,
  stock: Object.fromEntries(SIZES.flatMap((s) => (['regular', 'slim'] as Fit[]).map((f) => [`${s}-${f}`, 10]))),
  bundleEligible: true,
  isNew: true,
  status: 'draft',
  createdAt: new Date().toISOString(),
  has3D: true,
})

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function ProductEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const products = useStudio((s) => s.products)
  const { upsertProduct, deleteProduct } = useStudio()
  const toast = useToast((s) => s.show)
  const existing = products.find((p) => p.id === id)
  const [p, setP] = useState<Product>(() => (existing ? structuredClone(existing) : blank()))
  const [errors, setErrors] = useState<string[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  if (id && id !== 'new' && !existing) return <EmptyState title="Product not found" action={<ButtonLink to="/rook-studio/products">Back to products</ButtonLink>} />
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }))

  const save = () => {
    const errs: string[] = []
    if (p.styleName.trim().length < 2) errs.push('Style name is required.')
    if (p.colourName.trim().length < 2) errs.push('Colour name is required.')
    if (!p.fits.length) errs.push('Choose at least one fit.')
    const slug = p.slug || slugify(`${p.styleName}-${p.colourName}`)
    if (products.some((x) => x.slug === slug && x.id !== p.id)) errs.push('Another product already uses this URL slug.')
    setErrors(errs)
    if (errs.length) return
    upsertProduct({ ...p, slug, styleId: p.styleId || slugify(p.styleName) })
    toast({ title: 'Product saved', body: p.status === 'active' ? 'Live in the storefront (this browser).' : 'Saved as draft.' })
    nav('/rook-studio/products')
  }
  const onPhotos = (files: FileList | null) => {
    if (!files) return
    Array.from(files).slice(0, 4).forEach((f) => {
      if (!f.type.startsWith('image/') || f.size > 2_000_000) return toast({ title: 'Images must be under 2 MB' })
      const r = new FileReader()
      r.onload = () => setP((x) => ({ ...x, photos: [...(x.photos ?? []), String(r.result)].slice(0, 6) }))
      r.readAsDataURL(f)
    })
  }

  return (
    <div>
      <StudioHeader title={existing ? `Edit · ${existing.styleName} ${existing.colourName}` : 'Add product'} intro="Saved in this browser’s storage for the demo.">
        <Button variant="ghost" onClick={() => nav('/rook-studio/products')}>Cancel</Button>
        <Button onClick={save}>Save product</Button>
      </StudioHeader>
      {errors.length > 0 && <div className="mb-4 rounded-xl bg-ruby/10 p-4 text-[13.5px] font-semibold text-ruby" role="alert">{errors.map((e) => <p key={e}>{e}</p>)}</div>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Card title="Details">
            <div className="grid gap-3 sm:grid-cols-2">
              <L label="Style name"><input className={field} value={p.styleName} onChange={(e) => set('styleName', e.target.value)} placeholder="e.g. Everyday Oxford" /></L>
              <L label="Colour name"><input className={field} value={p.colourName} onChange={(e) => set('colourName', e.target.value)} placeholder="e.g. Sky" /></L>
              <L label="URL slug" className="sm:col-span-2"><input className={field} value={p.slug} onChange={(e) => set('slug', slugify(e.target.value))} placeholder={slugify(`${p.styleName}-${p.colourName}`) || 'auto from name'} /></L>
              <L label="Category"><select className={field} value={p.category} onChange={(e) => set('category', e.target.value as Category)}><option value="formal">Formal</option><option value="casual">Casual</option></select></L>
              <L label="Type"><select className={field} value={p.tone} onChange={(e) => set('tone', e.target.value as Tone)}><option value="white">White</option><option value="colour">Colour</option><option value="printed">Printed</option></select></L>
              <L label="Colour family"><select className={field} value={p.colourFamily} onChange={(e) => set('colourFamily', e.target.value as ColourFamily)}>{COLOUR_FAMILIES.map((c) => <option key={c}>{c}</option>)}</select></L>
              <L label="Material"><input className={field} value={p.material} onChange={(e) => set('material', e.target.value)} /></L>
              <L label="Description" className="sm:col-span-2"><textarea rows={3} className={cx(field, 'h-auto py-2')} value={p.description} onChange={(e) => set('description', e.target.value)} /></L>
              <L label="Details (one per line)" className="sm:col-span-2"><textarea rows={3} className={cx(field, 'h-auto py-2')} value={p.details.join('\n')} onChange={(e) => set('details', e.target.value.split('\n').filter(Boolean))} /></L>
            </div>
          </Card>
          <Card title="Fabric & colour">
            <div className="grid gap-3 sm:grid-cols-3">
              <L label="Weave / print"><select className={field} value={p.fabric.kind} onChange={(e) => set('fabric', { ...p.fabric, kind: e.target.value as PatternKind })}>{['solid', 'oxford', 'linen', 'stripe', 'check', 'dot'].map((k) => <option key={k} value={k}>{k}</option>)}</select></L>
              <L label="Ground colour"><input type="color" className="h-10 w-full cursor-pointer rounded-xl bg-linen p-1" value={p.fabric.base} onChange={(e) => set('fabric', { ...p.fabric, base: e.target.value.toUpperCase() })} /></L>
              <L label="Print colour"><input type="color" className="h-10 w-full cursor-pointer rounded-xl bg-linen p-1" value={p.fabric.accent ?? '#7E9CC4'} onChange={(e) => set('fabric', { ...p.fabric, accent: e.target.value.toUpperCase() })} disabled={!['stripe', 'check', 'dot'].includes(p.fabric.kind)} /></L>
            </div>
          </Card>
          <Card title="Sizes, fits & stock">
            <div className="flex flex-wrap gap-4">
              {(['regular', 'slim'] as Fit[]).map((f) => (
                <label key={f} className="flex items-center gap-2 text-[13.5px] capitalize"><input type="checkbox" className="size-4 accent-[#800102]" checked={p.fits.includes(f)} onChange={(e) => set('fits', e.target.checked ? [...p.fits, f] : p.fits.filter((x) => x !== f))} /> {f} fit</label>
              ))}
            </div>
            <StockGrid p={p} onChange={(k, n) => set('stock', { ...p.stock, [k]: n })} />
          </Card>
          <Card title="Product images">
            <p className="text-[13px] text-espresso/65">Rendered views are generated from the fabric. Upload photography to add it to the product gallery (stored in this browser).</p>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(['front', 'back', 'side', 'collar', 'buttons', 'fabric'] as const).map((v) => <div key={v} className="relative aspect-square overflow-hidden rounded-xl bg-linen"><ProductImage p={p} view={v} /></div>)}
              {(p.photos ?? []).map((src, i) => (
                <div key={i} className="group relative aspect-square overflow-hidden rounded-xl bg-linen">
                  <img src={src} alt={`Uploaded photo ${i + 1}`} className="size-full object-cover" />
                  <button onClick={() => set('photos', p.photos!.filter((_, k) => k !== i))} className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-cream/90 text-ruby" aria-label="Remove photo"><Icon.close className="size-4" /></button>
                </div>
              ))}
              <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-espresso/20 text-center text-[12px] font-semibold text-espresso/60 hover:border-ruby hover:text-ruby">
                <span><Icon.plus className="mx-auto mb-1 size-5" />Upload</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => onPhotos(e.target.files)} />
              </label>
            </div>
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <Card title="Preview">
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-linen"><ProductImage p={p} /></div>
            <p className="mt-3 text-[15px] font-semibold">{p.styleName || 'Style name'} · {p.colourName || 'Colour'}</p>
          </Card>
          <Card title="Status & pricing">
            <div className="min-w-0 space-y-4">
              <Row label="Published" note="Draft products are hidden from the storefront"><Switch checked={p.status === 'active'} onCheckedChange={(v) => set('status', v ? 'active' : 'draft')} /></Row>
              <Row label="Rook Box eligible"><Switch checked={p.bundleEligible} onCheckedChange={(v) => set('bundleEligible', v)} /></Row>
              <Row label="New arrival badge"><Switch checked={!!p.isNew} onCheckedChange={(v) => set('isNew', v)} /></Row>
              <Row label="Everyday essential"><Switch checked={p.everyday} onCheckedChange={(v) => set('everyday', v)} /></Row>
              <Row label="3D viewer" note="Show this product on the 3D shirt model"><Switch checked={p.has3D} onCheckedChange={(v) => set('has3D', v)} /></Row>
              <L label="Price override (optional)">
                <input className={field} type="number" min={0} placeholder="Uses the single-shirt price" value={p.price ?? ''} onChange={(e) => set('price', e.target.value ? Math.max(0, Number(e.target.value)) : undefined)} />
              </L>
            </div>
          </Card>
          {existing && (
            <Card>
              <Button variant="secondary" className="w-full" onClick={() => setConfirmDelete(true)}><Icon.trash className="size-4" /> Delete product</Button>
            </Card>
          )}
        </div>
      </div>
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-sm">
          <DialogTitle className="text-lg font-semibold text-ruby">Delete this product?</DialogTitle>
          <DialogDescription className="text-[14px]">It will disappear from the storefront in this browser. You can restore all sample products from Settings.</DialogDescription>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Keep</Button>
            <Button onClick={() => { deleteProduct(p.id); nav('/rook-studio/products') }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function L({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return <label className={cx('block', className)}><span className="mb-1 block text-[12.5px] font-semibold text-espresso/75">{label}</span>{children}</label>
}
function Row({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-3"><span><span className="block text-[13.5px] font-semibold">{label}</span>{note && <span className="block text-[12px] text-espresso/55">{note}</span>}</span>{children}</div>
}

function StockGrid({ p, onChange }: { p: Product; onChange: (k: string, n: number) => void }) {
  const threshold = useStudio((s) => s.settings.lowStockThreshold)
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[420px] text-[13px]">
        <thead><tr><th className={th}>Fit</th>{SIZES.map((s) => <th key={s} className={th}>{s}</th>)}</tr></thead>
        <tbody>
          {p.fits.map((f) => (
            <tr key={f}>
              <td className={cx(td, 'font-semibold capitalize')}>{f}</td>
              {SIZES.map((s) => {
                const n = p.stock[`${s}-${f}`] ?? 0
                return (
                  <td key={s} className="px-1.5 py-1.5">
                    <input type="number" min={0} aria-label={`Stock ${f} ${s}`} value={n} onChange={(e) => onChange(`${s}-${f}`, Math.max(0, Number(e.target.value) || 0))} className={cx('tabular h-9 w-16 rounded-lg px-2 text-center text-[13.5px] outline-none ring-1 focus:ring-2 focus:ring-ruby', n === 0 ? 'bg-ruby/10 ring-ruby/30' : n <= threshold ? 'bg-amber-100 ring-amber-300' : 'bg-linen ring-transparent')} />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function InventoryAdmin() {
  const { products, setStock, settings } = useStudio()
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all')
  const [edit, setEdit] = useState<Product | null>(null)
  const rows = products.map((p) => {
    const vals = Object.values(p.stock)
    return { p, total: vals.reduce((a, b) => a + b, 0), out: vals.filter((n) => n === 0).length, low: vals.filter((n) => n > 0 && n <= settings.lowStockThreshold).length }
  })
  const list = rows.filter((r) => filter === 'all' || (filter === 'low' ? r.low > 0 : r.out > 0))
  const totals = { units: rows.reduce((a, r) => a + r.total, 0), low: rows.filter((r) => r.low).length, out: rows.filter((r) => r.out).length }
  const current = edit ? products.find((x) => x.id === edit.id) : null
  return (
    <div>
      <StudioHeader title="Inventory" intro={`Stock by collar size and fit. Low stock means ${settings.lowStockThreshold} or fewer. Sample quantities.`} />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-cream p-4 ring-1 ring-espresso/[0.07]"><p className="text-[12px] text-espresso/60">Units in stock</p><p className="tabular text-2xl font-bold">{totals.units}</p></div>
        <button onClick={() => setFilter('low')} className="rounded-2xl bg-amber-50 p-4 text-left ring-1 ring-amber-200"><p className="text-[12px] text-amber-900/70">Products with low sizes</p><p className="tabular text-2xl font-bold text-amber-900">{totals.low}</p></button>
        <button onClick={() => setFilter('out')} className="rounded-2xl bg-ruby/[0.06] p-4 text-left ring-1 ring-ruby/20"><p className="text-[12px] text-ruby/70">Products with sold-out sizes</p><p className="tabular text-2xl font-bold text-ruby">{totals.out}</p></button>
      </div>
      <div className="mb-3 flex gap-2">{(['all', 'low', 'out'] as const).map((f) => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cx('h-9 rounded-full px-4 text-[13px] font-semibold', filter === f ? 'bg-espresso text-cream' : 'bg-cream')}>{f === 'all' ? 'All' : f === 'low' ? 'Low stock' : 'Sold-out sizes'}</button>)}</div>
      <div className="overflow-x-auto rounded-2xl bg-cream ring-1 ring-espresso/[0.07]">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-espresso/10"><tr><th className={th}>Product</th><th className={th}>Units</th><th className={th}>Status</th><th className={th}>Availability</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-espresso/[0.07]">
            {list.map(({ p, total, low, out }) => (
              <tr key={p.id}>
                <td className={td}><span className="font-semibold">{p.styleName}</span> <span className="text-espresso/60">· {p.colourName}</span></td>
                <td className={cx(td, 'tabular')}>{total}</td>
                <td className={td}>{total === 0 ? <span className="rounded-full bg-ruby px-2.5 py-0.5 text-[11.5px] font-semibold text-cream">Sold out</span> : out ? <span className="rounded-full bg-ruby/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-ruby">{out} sizes out</span> : low ? <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-900">{low} sizes low</span> : <span className="rounded-full bg-emerald-700/10 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-800">In stock</span>}</td>
                <td className={td}>
                  <div className="flex gap-1">{p.fits.map((f) => SIZES.map((s) => { const n = p.stock[`${s}-${f}`] ?? 0; return <span key={`${s}-${f}`} title={`${s} ${f}: ${n}`} className={cx('size-2.5 rounded-sm', n === 0 ? 'bg-ruby' : n <= settings.lowStockThreshold ? 'bg-amber-400' : 'bg-emerald-600/60')} /> }))}</div>
                </td>
                <td className={cx(td, 'text-right')}><Button size="sm" variant="secondary" onClick={() => setEdit(p)}>Edit stock</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!current} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="rounded-3xl bg-cream p-6 sm:max-w-xl">
          {current && (
            <>
              <DialogTitle className="text-lg font-semibold">{current.styleName} · {current.colourName}</DialogTitle>
              <DialogDescription className="text-[13px] text-espresso/65">Changes save immediately and update availability in the storefront.</DialogDescription>
              <StockGrid p={current} onChange={(k, n) => setStock(current.id, k, n)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function RookBoxAdmin() {
  const { pricing, setPricing, products, upsertProduct } = useStudio()
  const toast = useToast((s) => s.show)
  const [draft, setDraft] = useState<PricingConfig>(() => structuredClone(pricing))
  const [preview, setPreview] = useState<BundleTier['size']>(5)
  const dirty = JSON.stringify(draft) !== JSON.stringify(pricing)
  const eligible = products.filter((p) => p.bundleEligible && p.status === 'active')
  const fabrics = useMemo(() => eligible.slice(0, preview).map((p) => p.fabric), [eligible, preview])
  const tier = draft.tiers.find((t) => t.size === preview)!
  const valid = draft.single > 0 && draft.tiers.every((t) => t.price > 0)
  return (
    <div>
      <StudioHeader title="Rook Box" intro="Bundle sizes, prices and which shirts can go in a box. Defaults come from src/data/pricing.ts.">
        <Button variant="ghost" disabled={!dirty} onClick={() => setDraft(structuredClone(pricing))}>Discard</Button>
        <Button disabled={!dirty || !valid} onClick={() => { setPricing(draft); toast({ title: 'Prices updated', body: 'The storefront now shows the new prices (this browser).' }) }}>Save prices</Button>
      </StudioHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card title="Bundle configuration">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="border-b border-espresso/10"><tr><th className={th}>Bundle</th><th className={th}>Label</th><th className={th}>Price (₹)</th><th className={th}>Per shirt</th></tr></thead>
              <tbody className="divide-y divide-espresso/[0.07]">
                <tr>
                  <td className={cx(td, 'font-semibold')}>1 shirt</td>
                  <td className={cx(td, 'text-espresso/60')}>Single</td>
                  <td className="px-3 py-2"><input type="number" min={1} className={cx(field, 'w-28')} value={draft.single} onChange={(e) => setDraft({ ...draft, single: Math.max(0, Number(e.target.value)) })} aria-label="Single shirt price" /></td>
                  <td className={cx(td, 'tabular')}>{money(draft.single)}</td>
                </tr>
                {draft.tiers.map((t, i) => (
                  <tr key={t.size}>
                    <td className={cx(td, 'font-semibold')}>{t.size} shirts</td>
                    <td className="px-3 py-2"><input className={cx(field, 'w-48')} value={t.label} onChange={(e) => setDraft({ ...draft, tiers: draft.tiers.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} aria-label={`Label for ${t.size}`} /></td>
                    <td className="px-3 py-2"><input type="number" min={1} className={cx(field, 'w-28')} value={t.price} onChange={(e) => setDraft({ ...draft, tiers: draft.tiers.map((x, k) => (k === i ? { ...x, price: Math.max(0, Number(e.target.value)) } : x)) })} aria-label={`Price for ${t.size}`} /></td>
                    <td className={cx(td, 'tabular')}>{money(perShirt(t.price, t.size))} <span className="text-[12px] text-espresso/50">(saves {money(draft.single * t.size - t.price)})</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!valid && <p className="mt-3 text-[13px] font-semibold text-ruby">Every price must be above zero.</p>}
        </Card>
        <Card title="Bundle preview">
          <div className="mb-4 grid grid-cols-4 gap-2">{draft.tiers.map((t) => <button key={t.size} onClick={() => setPreview(t.size)} aria-pressed={preview === t.size} className={cx('h-10 rounded-xl text-[15px] font-bold', preview === t.size ? 'bg-ruby text-cream' : 'bg-linen')}>{t.size}</button>)}</div>
          <div className="mx-auto w-44 text-ruby"><Tower packSize={preview} items={fabrics.map((f, i) => ({ key: String(i), fabric: f }))} slabClass="h-5" /></div>
          <p className="tabular mt-4 text-center text-[15px] font-semibold">{tier.label} · {money(tier.price)} · {money(perShirt(tier.price, tier.size))} a shirt</p>
        </Card>
      </div>
      <Card title={`Eligible products · ${eligible.length}`} className="mt-4">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {products.filter((p) => p.status === 'active').map((p) => (
            <label key={p.id} className="flex items-center gap-3 rounded-xl bg-linen px-3 py-2">
              <FoldedShirt fabric={p.fabric} band={false} className="size-9" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{p.styleName} · {p.colourName}</span>
              <Switch checked={p.bundleEligible} onCheckedChange={(v) => upsertProduct({ ...p, bundleEligible: v })} aria-label={`${p.styleName} ${p.colourName} eligible`} />
            </label>
          ))}
        </div>
      </Card>
      <p className="mt-4 text-[12.5px] text-espresso/55">Prices shown to customers come from this configuration. <SampleTag /></p>
    </div>
  )
}
