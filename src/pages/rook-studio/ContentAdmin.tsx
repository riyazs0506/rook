import { useShallow } from 'zustand/react/shallow'
import { lazy, Suspense, useEffect, useState } from 'react'
import type { CollectionSlug, Fabric } from '@/types'
import { useStudio, type Banner, type SiteContent } from '@/store/studio'
import { useToast } from '@/store/toast'
import { COLLECTIONS } from '@/data/collections'
import { Button, Icon } from '@/components/common/ui'
import { Switch } from '@/components/ui/switch'
import { FoldedShirt, Swatch } from '@/components/products/ShirtArt'
import { IntroPlayer } from '@/components/animations/Intro'
import { hasWebGL } from '@/components/3d-viewer/hasWebGL'
import { cx } from '@/utils/format'
import { Card, field, StudioHeader, td, th } from './StudioKit'

const ShirtViewer = lazy(() => import('@/components/3d-viewer/ShirtViewer'))
const GlbPreview = lazy(() => import('./GlbPreview'))

export function ContentAdmin() {
  const content = useStudio((s) => s.content)
  const products = useStudio(useShallow((s) => s.products.filter((p) => p.status === 'active')))
  const setContent = useStudio((s) => s.setContent)
  const toast = useToast((s) => s.show)
  const [d, setD] = useState<SiteContent>(() => structuredClone(content))
  useEffect(() => setD(structuredClone(content)), [content])
  const dirty = JSON.stringify(d) !== JSON.stringify(content)
  const setBanner = (i: number, b: Partial<Banner>) => setD({ ...d, banners: d.banners.map((x, k) => (k === i ? { ...x, ...b } : x)) })
  return (
    <div>
      <StudioHeader title="Content" intro="Homepage hero, announcement, collections, highlights, banners and brand story.">
        <Button variant="ghost" disabled={!dirty} onClick={() => setD(structuredClone(content))}>Discard</Button>
        <Button disabled={!dirty} onClick={() => { setContent(d); toast({ title: 'Content published', body: 'Open the storefront to see it.', action: { label: 'View', to: '/' } }) }}>Publish changes</Button>
      </StudioHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        <Card title="Announcement bar">
          <input className={field} value={d.announcement} onChange={(e) => setD({ ...d, announcement: e.target.value })} placeholder="Leave empty to hide" aria-label="Announcement" />
        </Card>
        <Card title="Hero">
          <div className="space-y-3">
            <input className={field} value={d.hero.eyebrow} onChange={(e) => setD({ ...d, hero: { ...d.hero, eyebrow: e.target.value } })} aria-label="Hero eyebrow" />
            <input className={field} value={d.hero.title} onChange={(e) => setD({ ...d, hero: { ...d.hero, title: e.target.value } })} aria-label="Hero title" />
            <textarea rows={3} className={cx(field, 'h-auto py-2')} value={d.hero.body} onChange={(e) => setD({ ...d, hero: { ...d.hero, body: e.target.value } })} aria-label="Hero text" />
          </div>
        </Card>
        <Card title="Brand story">
          <div className="space-y-3">
            <input className={field} value={d.brandStory.title} onChange={(e) => setD({ ...d, brandStory: { ...d.brandStory, title: e.target.value } })} aria-label="Brand story title" />
            <textarea rows={4} className={cx(field, 'h-auto py-2')} value={d.brandStory.body} onChange={(e) => setD({ ...d, brandStory: { ...d.brandStory, body: e.target.value } })} aria-label="Brand story text" />
          </div>
        </Card>
        <Card title="Featured collections">
          <div className="grid gap-2 sm:grid-cols-2">
            {COLLECTIONS.map((c) => {
              const on = d.featuredCollections.includes(c.slug)
              return (
                <label key={c.slug} className="flex items-center gap-3 rounded-xl bg-linen px-3 py-2">
                  <FoldedShirt fabric={c.fabric} band={false} className="size-8" />
                  <span className="flex-1 text-[13px] font-semibold">{c.title}</span>
                  <Switch checked={on} onCheckedChange={(v) => setD({ ...d, featuredCollections: v ? [...d.featuredCollections, c.slug] : d.featuredCollections.filter((x: CollectionSlug) => x !== c.slug) })} aria-label={c.title} />
                </label>
              )
            })}
          </div>
        </Card>
        <Card title={`Product highlights · ${d.highlights.length}/4`} className="xl:col-span-2">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
            {products.map((p) => {
              const on = d.highlights.includes(p.id)
              return (
                <button key={p.id} onClick={() => setD({ ...d, highlights: on ? d.highlights.filter((x) => x !== p.id) : [...d.highlights, p.id].slice(-4) })} aria-pressed={on} className={cx('relative rounded-xl bg-linen p-1.5 text-left', on && 'ring-2 ring-ruby')}>
                  <FoldedShirt fabric={p.fabric} band={false} className="aspect-square w-full" />
                  <span className="mt-1 block truncate text-[10.5px] font-semibold">{p.colourName}</span>
                  {on && <span className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-ruby text-cream"><Icon.check className="size-3" /></span>}
                </button>
              )
            })}
          </div>
        </Card>
        <Card title="Homepage banners" className="xl:col-span-2" action={<Button size="sm" variant="secondary" onClick={() => setD({ ...d, banners: [...d.banners, { id: `b${Date.now()}`, title: 'New banner', body: 'Describe the offer.', cta: 'Shop now', link: '/shop', active: false }] })}><Icon.plus className="size-4" /> Add banner</Button>}>
          <div className="grid gap-3 lg:grid-cols-2">
            {d.banners.map((b, i) => (
              <div key={b.id} className="space-y-2 rounded-xl bg-linen p-3">
                <div className="flex items-center justify-between"><span className="text-[12.5px] font-semibold">{b.active ? 'Live' : 'Hidden'}</span><Switch checked={b.active} onCheckedChange={(v) => setBanner(i, { active: v })} aria-label="Banner visible" /></div>
                <input className={cx(field, 'bg-cream')} value={b.title} onChange={(e) => setBanner(i, { title: e.target.value })} aria-label="Banner title" />
                <input className={cx(field, 'bg-cream')} value={b.body} onChange={(e) => setBanner(i, { body: e.target.value })} aria-label="Banner text" />
                <div className="grid grid-cols-2 gap-2">
                  <input className={cx(field, 'bg-cream')} value={b.cta} onChange={(e) => setBanner(i, { cta: e.target.value })} aria-label="Button label" />
                  <input className={cx(field, 'bg-cream')} value={b.link} onChange={(e) => setBanner(i, { link: e.target.value })} aria-label="Link" />
                </div>
                <button className="text-[12px] font-semibold text-espresso/55 hover:text-ruby" onClick={() => setD({ ...d, banners: d.banners.filter((_, k) => k !== i) })}>Remove banner</button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function MediaAdmin() {
  const products = useStudio((s) => s.products)
  const [fabric, setFabric] = useState<Fabric>(products[0].fabric)
  const [intro, setIntro] = useState(false)
  const [glb, setGlb] = useState<{ url: string; name: string } | null>(null)
  const webgl = hasWebGL()
  const photos = ['folded-shirt.jpg', 'bundle-box.jpg', 'neck-label-light.jpg', 'neck-label-dark.jpg', 'crown-embroidery.jpg']
  return (
    <div>
      <StudioHeader title="3D & Media" intro="Models, photography and the brand introduction." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card title="Product model · rook-shirt.glb">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-linen">
            {webgl ? <Suspense fallback={<div className="grid h-full place-items-center text-[13px] font-semibold text-ruby">Loading model…</div>}><ShirtViewer fabric={fabric} /></Suspense> : <p className="grid h-full place-items-center text-[13px]">WebGL isn’t available in this browser.</p>}
          </div>
          <p className="mt-3 text-[12.5px] text-espresso/60">Try a product fabric on the model:</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{products.slice(0, 16).map((p) => <button key={p.id} onClick={() => setFabric(p.fabric)} className="rounded-full p-0.5 ring-1 ring-transparent hover:ring-ruby" aria-label={`${p.styleName} ${p.colourName}`}><Swatch fabric={p.fabric} className="size-7" /></button>)}</div>
        </Card>
        <Card title="GLB / GLTF preview">
          <p className="text-[13px] text-espresso/65">Load a .glb or .gltf file from your computer to check it before publishing. Files stay on this device.</p>
          <label className="mt-3 inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-ruby px-4 text-[13px] font-semibold text-cream">
            <Icon.download className="size-4 rotate-180" /> Choose a model file
            <input type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (glb) URL.revokeObjectURL(glb.url); setGlb({ url: URL.createObjectURL(f), name: f.name }) } }} />
          </label>
          <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-linen">
            {glb && webgl ? <Suspense fallback={<div className="grid h-full place-items-center text-[13px] font-semibold text-ruby">Loading {glb.name}…</div>}><GlbPreview url={glb.url} /></Suspense> : <p className="grid h-full place-items-center px-6 text-center text-[13px] text-espresso/55">{glb ? 'WebGL unavailable' : 'No file loaded — or preview the shop’s own model: /models/rook-shirt.glb'}</p>}
          </div>
          {!glb && <Button size="sm" variant="secondary" className="mt-3" onClick={() => setGlb({ url: '/models/rook-shirt.glb', name: 'rook-shirt.glb' })}>Preview rook-shirt.glb</Button>}
        </Card>
      </div>
      <Card title="Asset status" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead className="border-b border-espresso/10"><tr><th className={th}>Asset</th><th className={th}>Type</th><th className={th}>Used for</th><th className={th}>Status</th></tr></thead>
            <tbody className="divide-y divide-espresso/[0.07]">
              {[
                ['rook-shirt.glb', '3D model (GLB, procedural)', 'Hero, product 3D view', 'Live'],
                ['Rook Box (real-time)', '3D scene (Three.js)', 'Rook Box preview', 'Live'],
                ['Brand introduction', 'Coded animation (~10 s)', 'First visit intro', 'Live'],
                ['Product photography', 'Rendered illustrations', 'All 24 products', 'Live · replace with photos when shot'],
                ['Intro video (MP4/WebM)', 'Video', 'Optional replacement for the coded intro', 'Not supplied'],
                ['Per-product GLB scans', '3D models', 'Exact garment models', 'Not supplied — shared model used'],
              ].map((r) => (
                <tr key={r[0]}>{r.map((c, i) => <td key={i} className={cx(td, i === 3 && (c.startsWith('Live') ? 'font-semibold text-emerald-800' : 'font-semibold text-amber-800'))}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Image gallery">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {photos.map((f) => <figure key={f}><img src={`/images/${f}`} alt={f} loading="lazy" className="aspect-square w-full rounded-xl object-cover" /><figcaption className="mt-1 truncate text-[11px] text-espresso/55">{f}</figcaption></figure>)}
          </div>
        </Card>
        <Card title="Brand introduction">
          <p className="text-[13px] text-espresso/65">The ~10 second opening sequence. Frequency is set in Settings.</p>
          <button onClick={() => setIntro(true)} className="relative mt-3 grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-ruby text-cream">
            <span className="flex items-center gap-2 text-[14px] font-semibold"><span className="grid size-10 place-items-center rounded-full bg-cream/15">▶</span> Play preview</span>
          </button>
        </Card>
      </div>
      {intro && <IntroPlayer onDone={() => setIntro(false)} />}
    </div>
  )
}
