import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSeo } from '@/hooks/useSeo'
import { useAllProducts, usePriceOf } from '@/hooks/useCatalog'
import { Button, ButtonLink, Container, Eyebrow, Icon, Notice } from '@/components/common/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { hasWebGL } from '@/components/3d-viewer/hasWebGL'
import type { Lighting, ViewName } from '@/components/3d-viewer/ShirtViewer'
import {
  ACCENT_COLOURS, BUTTONS, closestProducts, COLLARS, DEFAULT_DESIGN, decodeDesign, designFromFabric, encodeDesign, GROUND_COLOURS, PATTERNS, THREADS, WEAVES,
  type ShirtDesign,
} from '@/components/3d-viewer/design'
import { fabricMap } from '@/components/3d-viewer/textures'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { useQuickView } from '@/components/products/QuickView'
import { useDesigns } from '@/store/designs'
import { useToast } from '@/store/toast'
import { cx, money, timeAgo } from '@/utils/format'

const ShirtStage = lazy(() => import('@/components/3d-viewer/ShirtViewer').then((m) => ({ default: m.ShirtStage })))

function Section({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-espresso/10 py-5 last:border-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-[13.5px] font-semibold">{title}</h3>
        {hint && <span className="text-[12px] text-espresso/55">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function Chip({ active, onClick, children, disabled, className = '' }: { active: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; className?: string }) {
  return (
    <button type="button" aria-pressed={active} disabled={disabled} onClick={onClick} className={cx('rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold ring-1 transition disabled:opacity-40', active ? 'bg-espresso text-cream ring-espresso' : 'bg-linen ring-transparent hover:ring-espresso/25', className)}>
      {children}
    </button>
  )
}

function ColourRow({ value, onChange, colours, label }: { value: string; onChange: (c: string) => void; colours: readonly (readonly [string, string])[]; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
      {colours.map(([name, hex]) => (
        <button key={hex} type="button" role="radio" aria-checked={value.toUpperCase() === hex.toUpperCase()} title={name} aria-label={name} onClick={() => onChange(hex)} className={cx('size-9 rounded-full ring-offset-2 ring-offset-cream transition', value.toUpperCase() === hex.toUpperCase() ? 'ring-2 ring-ruby' : 'ring-1 ring-espresso/15 hover:ring-espresso/40')} style={{ background: hex }} />
      ))}
      <label className="relative grid size-9 cursor-pointer place-items-center rounded-full bg-[conic-gradient(#e66,#ec6,#6c6,#6ce,#66e,#e6e,#e66)] ring-1 ring-espresso/15" title="Custom colour">
        <span className="sr-only">Custom {label.toLowerCase()}</span>
        <Icon.plus className="size-4 text-white drop-shadow" />
        <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" />
      </label>
    </div>
  )
}

/** Small swatch previewing a design's fabric (drawn from the same texture as the 3D model). */
function FabricSwatch({ d, className = '' }: { d: Pick<ShirtDesign, 'weave' | 'pattern' | 'base' | 'accent'>; className?: string }) {
  const src = useMemo(() => fabricMap(d.weave, d.pattern, d.base, d.accent).image as HTMLCanvasElement, [d.weave, d.pattern, d.base, d.accent])
  const url = useMemo(() => src.toDataURL('image/jpeg', 0.7), [src])
  return <span className={cx('block bg-cover', className)} style={{ backgroundImage: `url(${url})`, backgroundSize: '160%' }} aria-hidden />
}

const VIEWS: [ViewName, string][] = [['front', 'Front'], ['three-quarter', '¾'], ['right', 'Side'], ['back', 'Back']]
const LIGHTS: [Lighting, string][] = [['studio', 'Studio'], ['daylight', 'Daylight'], ['warm', 'Warm']]

export default function Designer() {
  useSeo({ title: '3D Shirt Designer', description: 'Design your own ROOK shirt in 3D — fabric, colour, pattern, collar, sleeves, buttons, embroidery and monogram.' })
  const [sp, setSp] = useSearchParams()
  const products = useAllProducts()
  const priceOf = usePriceOf()
  const openQuick = useQuickView((s) => s.open)
  const { saved, save, remove } = useDesigns()
  const toast = useToast((s) => s.show)
  const [webgl] = useState(hasWebGL)

  const initial = useMemo<ShirtDesign>(() => {
    const encoded = sp.get('d')
    if (encoded) return decodeDesign(encoded) ?? DEFAULT_DESIGN
    const from = sp.get('from')
    const p = from ? products.find((x) => x.slug === from) : undefined
    return p ? designFromFabric(p.fabric, { pocket: p.details.some((d) => /pocket/i.test(d) && !/no pocket/i.test(d)) }) : DEFAULT_DESIGN
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const [design, setDesign] = useState<ShirtDesign>(initial)
  const [past, setPast] = useState<ShirtDesign[]>([])
  const [view, setView] = useState<ViewName>('three-quarter')
  const [nonce, setNonce] = useState(0)
  const [lighting, setLighting] = useState<Lighting>('studio')
  const [spin, setSpin] = useState(false)
  const [name, setName] = useState('My ROOK shirt')
  const canvas = useRef<HTMLCanvasElement | null>(null)

  const update = (patch: Partial<ShirtDesign>) => {
    setPast((p) => [...p.slice(-30), design])
    setDesign((d) => ({ ...d, ...patch, monogram: { ...d.monogram, ...(patch.monogram ?? {}) } }))
  }
  const undo = () => {
    const prev = past[past.length - 1]
    if (!prev) return
    setPast((p) => p.slice(0, -1))
    setDesign(prev)
  }
  const look = (v: ViewName) => { setView(v); setNonce((n) => n + 1) }

  // Keep the share link in the address bar (replace — no history spam).
  useEffect(() => {
    const t = setTimeout(() => setSp({ d: encodeDesign(design) }, { replace: true }), 300)
    return () => clearTimeout(t)
  }, [design, setSp])

  const matches = useMemo(() => closestProducts(design, products, 3), [design, products])

  const snapshot = (size = 0) => {
    const c = canvas.current
    if (!c) return null
    if (!size) return c.toDataURL('image/png')
    const t = document.createElement('canvas')
    const s = Math.min(c.width, c.height)
    t.width = t.height = size
    t.getContext('2d')!.drawImage(c, (c.width - s) / 2, (c.height - s) / 2, s, s, 0, 0, size, size)
    return t.toDataURL('image/jpeg', 0.8)
  }
  const download = () => {
    const url = snapshot()
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `${name.trim().replace(/\s+/g, '-').toLowerCase() || 'rook-shirt'}.png`
    a.click()
  }
  const share = async () => {
    const url = `${location.origin}/designer?d=${encodeDesign(design)}`
    try {
      await navigator.clipboard.writeText(url)
      toast({ title: 'Design link copied', body: 'Anyone with the link sees this exact shirt.' })
    } catch {
      toast({ title: 'Copy this link', body: url })
    }
  }
  const surprise = () => {
    const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]
    update({
      weave: pick(WEAVES).id, pattern: pick(PATTERNS).id, base: pick(GROUND_COLOURS)[1], accent: pick(ACCENT_COLOURS)[1],
      collar: pick(COLLARS).id, sleeves: pick(['long', 'short'] as const), pocket: Math.random() > 0.4, buttons: pick(BUTTONS).id,
    })
  }

  const D = design
  return (
    <Container className="pb-32 pt-5 lg:pb-20 lg:pt-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <Eyebrow>3D Shirt Designer</Eyebrow>
          <h1 className="mt-2 text-[32px] font-semibold leading-[1.05] text-ruby sm:text-5xl">Design your shirt, thread by thread.</h1>
          <p className="mt-3 text-[15px] text-espresso/70">Choose the cloth, the collar and every detail — and turn it in real time. Custom-made shirts aren’t on sale yet; save your design, share it, or shop the closest ROOK shirt today.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={undo} disabled={!past.length}><Icon.refresh className="size-4 -scale-x-100" /> Undo</Button>
          <Button variant="secondary" size="sm" onClick={surprise}><Icon.sparkle className="size-4" /> Surprise me</Button>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-10">
        {/* Stage */}
        <div className="lg:sticky lg:top-[92px] lg:self-start">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_50%_35%,#fbf1e7,#ecd7c4)] shadow-[var(--shadow-soft)] sm:aspect-square lg:aspect-auto lg:h-[calc(100dvh-140px)] lg:max-h-[820px]">
            {webgl ? (
              <Suspense fallback={<div className="grid h-full place-items-center text-[13px] font-semibold text-ruby">Loading the designer…</div>}>
                <ShirtStage design={D} view={view} viewNonce={nonce} lighting={lighting} autoRotate={spin} preserveDrawingBuffer onCanvas={(c) => (canvas.current = c)} distance={2.75} />
              </Suspense>
            ) : (
              <div className="grid h-full place-items-center p-10 text-center">
                <div>
                  <FoldedShirt fabric={{ kind: 'solid', base: D.base }} className="mx-auto w-48" />
                  <p className="mt-4 text-[13px] text-espresso/65">3D needs WebGL, which this browser doesn’t support. You can still choose options and save your design.</p>
                </div>
              </div>
            )}
            <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-full bg-cream/90 p-1 shadow-[var(--shadow-soft)] backdrop-blur" role="group" aria-label="Camera">
                {VIEWS.map(([v, l]) => (
                  <button key={v} onClick={() => look(v)} aria-pressed={view === v} className={cx('h-7 rounded-full px-2.5 text-[12px] font-semibold sm:h-8 sm:px-3 sm:text-[12.5px]', view === v ? 'bg-espresso text-cream' : 'text-espresso/75')}>{l}</button>
                ))}
              </div>
              <div className="flex rounded-full bg-cream/90 p-1 shadow-[var(--shadow-soft)] backdrop-blur" role="group" aria-label="Lighting">
                {LIGHTS.map(([v, l]) => (
                  <button key={v} onClick={() => setLighting(v)} aria-pressed={lighting === v} className={cx('h-7 rounded-full px-2.5 text-[12px] font-semibold sm:h-8 sm:px-3 sm:text-[12.5px]', lighting === v ? 'bg-ruby text-cream' : 'text-espresso/75')}>{l}</button>
                ))}
              </div>
            </div>
            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 rounded-full bg-cream/90 px-3 py-1.5 text-[12.5px] font-semibold shadow-[var(--shadow-soft)] backdrop-blur">
                <Switch checked={spin} onCheckedChange={setSpin} aria-label="Turntable" /> Turntable
              </label>
              <div className="flex gap-2">
                <button onClick={download} disabled={!webgl} aria-label="Download image" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cream/90 px-2.5 text-[12.5px] font-semibold shadow-[var(--shadow-soft)] backdrop-blur disabled:opacity-40 sm:px-3.5"><Icon.download className="size-4" /> <span className="max-sm:sr-only">Image</span></button>
                <button onClick={share} aria-label="Copy share link" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cream/90 px-2.5 text-[12.5px] font-semibold shadow-[var(--shadow-soft)] backdrop-blur sm:px-3.5"><Icon.copy className="size-4" /> <span className="max-sm:sr-only">Share</span></button>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-[12px] text-espresso/55">Drag to turn · pinch or scroll to zoom in on the cloth, stitching and buttons</p>
        </div>

        {/* Controls */}
        <div className="min-w-0">
          <Tabs defaultValue="fabric">
            <TabsList className="grid h-auto w-full grid-cols-4 gap-1 rounded-2xl bg-linen p-1">
              {[['fabric', 'Fabric'], ['style', 'Style'], ['details', 'Details'], ['monogram', 'Monogram']].map(([v, l]) => (
                <TabsTrigger key={v} value={v} className="rounded-xl py-2.5 text-[13px] font-semibold data-[state=active]:bg-cream data-[state=active]:text-ruby data-[state=active]:shadow-[var(--shadow-soft)]">{l}</TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="fabric" className="mt-2">
              <Section title="Weave" hint={WEAVES.find((w) => w.id === D.weave)?.note}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {WEAVES.map((w) => (
                    <Chip key={w.id} active={D.weave === w.id} onClick={() => update({ weave: w.id })} className="flex items-center gap-2.5">
                      <FabricSwatch d={{ ...D, weave: w.id, pattern: 'solid' }} className="size-8 shrink-0 rounded-lg ring-1 ring-espresso/10" />
                      {w.label}
                    </Chip>
                  ))}
                </div>
              </Section>
              <Section title="Pattern">
                <div className="grid grid-cols-3 gap-2">
                  {PATTERNS.map((p) => (
                    <Chip key={p.id} active={D.pattern === p.id} onClick={() => update({ pattern: p.id })} className="flex flex-col items-start gap-2">
                      <FabricSwatch d={{ ...D, pattern: p.id }} className="h-10 w-full rounded-lg ring-1 ring-espresso/10" />
                      {p.label}
                    </Chip>
                  ))}
                </div>
              </Section>
              <Section title="Cloth colour" hint={D.base}>
                <ColourRow label="Cloth colour" value={D.base} onChange={(c) => update({ base: c })} colours={GROUND_COLOURS} />
              </Section>
              {D.pattern !== 'solid' && (
                <Section title="Pattern colour" hint={D.accent}>
                  <ColourRow label="Pattern colour" value={D.accent} onChange={(c) => update({ accent: c })} colours={ACCENT_COLOURS} />
                </Section>
              )}
            </TabsContent>

            <TabsContent value="style" className="mt-2">
              <Section title="Collar">
                <div className="grid grid-cols-2 gap-2">
                  {COLLARS.map((c) => (
                    <Chip key={c.id} active={D.collar === c.id} onClick={() => { update({ collar: c.id }); look('front') }}>
                      <span className="block">{c.label}</span>
                      <span className={cx('mt-0.5 block text-[11.5px] font-medium', D.collar === c.id ? 'text-cream/70' : 'text-espresso/55')}>{c.note}</span>
                    </Chip>
                  ))}
                </div>
              </Section>
              <Section title="Sleeves">
                <div className="grid grid-cols-2 gap-2">
                  <Chip active={D.sleeves === 'long'} onClick={() => update({ sleeves: 'long' })}>Full sleeve · buttoned cuff</Chip>
                  <Chip active={D.sleeves === 'short'} onClick={() => update({ sleeves: 'short', monogram: D.monogram.place === 'cuff' ? { ...D.monogram, place: 'chest' } : D.monogram })}>Half sleeve</Chip>
                </div>
              </Section>
              <Section title="Fit">
                <div className="grid grid-cols-2 gap-2">
                  <Chip active={D.fit === 'regular'} onClick={() => update({ fit: 'regular' })}>Regular</Chip>
                  <Chip active={D.fit === 'slim'} onClick={() => update({ fit: 'slim' })}>Slim</Chip>
                </div>
              </Section>
              <Section title="Chest pocket">
                <label className="flex items-center justify-between gap-3 rounded-xl bg-linen px-4 py-3 text-[13.5px] font-semibold">
                  Patch pocket on the left chest
                  <Switch checked={D.pocket} onCheckedChange={(v) => update({ pocket: v })} />
                </label>
              </Section>
            </TabsContent>

            <TabsContent value="details" className="mt-2">
              <Section title="Buttons">
                <div className="grid grid-cols-4 gap-2">
                  {BUTTONS.map((b) => (
                    <Chip key={b.id} active={D.buttons === b.id} onClick={() => update({ buttons: b.id })} className="flex flex-col items-center gap-1.5 text-center">
                      <span className="size-7 rounded-full shadow-inner ring-2 ring-white/40" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, transparent 45%), ${b.color}` }} />
                      {b.label}
                    </Chip>
                  ))}
                </div>
              </Section>
              <Section title="Topstitching">
                <div className="grid grid-cols-3 gap-2">
                  {(['tonal', 'ruby', 'cream'] as const).map((s) => <Chip key={s} active={D.stitch === s} onClick={() => { update({ stitch: s }); look('front') }} className="capitalize">{s}</Chip>)}
                </div>
              </Section>
              <Section title="Crown embroidery" hint="Left chest — the ROOK crown">
                <div className="flex flex-wrap gap-2">
                  <Chip active={D.embroidery === 'off'} onClick={() => update({ embroidery: 'off' })}>None</Chip>
                  {THREADS.map((t) => (
                    <Chip key={t.id} active={D.embroidery === t.id} onClick={() => { update({ embroidery: t.id }); look('front') }} className="flex items-center gap-2">
                      <span className="size-4 rounded-full ring-1 ring-espresso/20" style={{ background: t.color }} /> {t.label}
                    </Chip>
                  ))}
                </div>
              </Section>
              <Section title="Neck label">
                <div className="grid grid-cols-2 gap-2">
                  <Chip active={D.label === 'ruby'} onClick={() => update({ label: 'ruby' })}>Ruby woven</Chip>
                  <Chip active={D.label === 'linen'} onClick={() => update({ label: 'linen' })}>Linen woven</Chip>
                </div>
              </Section>
            </TabsContent>

            <TabsContent value="monogram" className="mt-2">
              <Section title="Initials" hint="Up to 3 letters">
                <input
                  value={D.monogram.text}
                  onChange={(e) => update({ monogram: { ...D.monogram, text: e.target.value.replace(/[^a-zA-Z.]/g, '').slice(0, 3).toUpperCase(), place: D.monogram.place === 'off' && e.target.value ? 'chest' : D.monogram.place } })}
                  placeholder="e.g. AK"
                  aria-label="Monogram initials"
                  className="h-12 w-full rounded-xl bg-linen px-4 text-[18px] font-bold uppercase tracking-[0.2em] text-ruby outline-none ring-1 ring-transparent focus:bg-cream focus:ring-ruby"
                />
              </Section>
              <Section title="Placement">
                <div className="grid grid-cols-3 gap-2">
                  <Chip active={D.monogram.place === 'off'} onClick={() => update({ monogram: { ...D.monogram, place: 'off' } })}>Off</Chip>
                  <Chip active={D.monogram.place === 'chest'} onClick={() => { update({ monogram: { ...D.monogram, place: 'chest' } }); look('front') }}>Right chest</Chip>
                  <Chip active={D.monogram.place === 'cuff'} disabled={D.sleeves === 'short'} onClick={() => { update({ monogram: { ...D.monogram, place: 'cuff' } }); look('left') }}>Left cuff</Chip>
                </div>
              </Section>
              <Section title="Thread">
                <div className="flex flex-wrap gap-2">
                  {THREADS.map((t) => (
                    <Chip key={t.id} active={D.monogram.colour === t.id} onClick={() => update({ monogram: { ...D.monogram, colour: t.id } })} className="flex items-center gap-2">
                      <span className="size-4 rounded-full ring-1 ring-espresso/20" style={{ background: t.color }} /> {t.label}
                    </Chip>
                  ))}
                </div>
              </Section>
            </TabsContent>
          </Tabs>

          {/* Save */}
          <div className="mt-4 rounded-[24px] bg-linen p-5">
            <label className="block text-[13px] font-semibold" htmlFor="design-name">Name your design</label>
            <div className="mt-2 flex gap-2">
              <input id="design-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} className="h-11 min-w-0 flex-1 rounded-full bg-cream px-4 text-[15px] outline-none ring-1 ring-espresso/10 focus:ring-ruby" />
              <Button onClick={() => { save(name.trim() || 'My ROOK shirt', D, snapshot(240) ?? undefined); toast({ title: 'Design saved', body: 'Find it below — and in this browser next time.' }) }}>Save</Button>
            </div>
            <Notice className="mt-4">Made-to-order ROOK shirts aren’t on sale yet, so designs can’t be bought directly. Your design is saved in this browser; the closest shirts we make today are below.</Notice>
          </div>

          {/* Closest products */}
          <section className="mt-6">
            <h2 className="text-[16px] font-semibold">Closest ROOK shirts you can buy today</h2>
            <ul className="mt-3 space-y-2">
              {matches.map((p) => (
                <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-cream p-2.5 pr-3 ring-1 ring-espresso/[0.07]">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="size-12" /></span>
                  <Link to={`/product/${p.slug}`} className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{p.styleName}</span>
                    <span className="block text-[12.5px] text-espresso/60">{p.colourName} · {money(priceOf(p))}</span>
                  </Link>
                  <Button size="sm" variant="secondary" onClick={() => openQuick(p.id, true)}>Add</Button>
                </li>
              ))}
            </ul>
          </section>

          {/* Saved designs */}
          {saved.length > 0 && (
            <section className="mt-8">
              <h2 className="text-[16px] font-semibold">Your saved designs</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {saved.map((s) => (
                  <motion.div key={s.id} layout className="group rounded-2xl bg-cream p-2 ring-1 ring-espresso/[0.07]">
                    <button onClick={() => { update(s.design); setName(s.name); window.scrollTo({ top: 0, behavior: 'smooth' }) }} className="block w-full text-left" aria-label={`Load design ${s.name}`}>
                      {s.thumb ? <img src={s.thumb} alt="" className="aspect-square w-full rounded-xl bg-linen object-cover" /> : <FabricSwatch d={s.design} className="aspect-square w-full rounded-xl" />}
                      <span className="mt-2 block truncate px-1 text-[13px] font-semibold">{s.name}</span>
                      <span className="block px-1 text-[11.5px] text-espresso/55">{timeAgo(s.createdAt)}</span>
                    </button>
                    <button onClick={() => remove(s.id)} className="mt-1 px-1 text-[11.5px] font-semibold text-espresso/50 hover:text-ruby">Delete</button>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            <ButtonLink to="/rook-box" variant="secondary">Build a Rook Box</ButtonLink>
            <ButtonLink to="/shop" variant="ghost">Shop all shirts</ButtonLink>
          </div>
        </div>
      </div>
    </Container>
  )
}
