import { useShallow } from 'zustand/react/shallow'
import { lazy, Suspense, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Fabric, Product } from '@/types'
import { useProducts, usePricing } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { CrownPattern } from '@/components/brand/Logo'
import { Button, ButtonLink, Container, Eyebrow, Icon, SectionTitle, Skeleton } from '@/components/common/ui'
import { ProductCard } from '@/components/products/ProductBits'
import { FoldedShirt, Swatch } from '@/components/products/ShirtArt'
import { ProductImage } from '@/components/products/ProductImage'
import { Tower } from '@/components/rook-box/Tower'
import { Reveal } from '@/components/animations/Reveal'
import { hasWebGL } from '@/components/3d-viewer/hasWebGL'
import { COLLECTIONS, isNewArrival } from '@/data/collections'
import { SAMPLE_REVIEWS } from '@/data/samples'
import { DEMO_FABRICS } from '@/data/demoFabrics'
import { useStudio } from '@/store/studio'
import { usePrefs } from '@/store/prefs'
import { useToast } from '@/store/toast'
import { money, perShirt } from '@/utils/format'

const ShirtViewer = lazy(() => import('@/components/3d-viewer/ShirtViewer'))

function Hero() {
  const hero = useStudio((s) => s.content.hero)
  const { data: products } = useProducts()
  const reduce = useReducedMotion()
  const picks = useMemo(() => ['p_001', 'p_002', 'p_009', 'p_006', 'p_014', 'p_007'].map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[], [products])
  const [i, setI] = useState(0)
  const current = picks[i] ?? products[0]
  const [webgl] = useState(hasWebGL)
  return (
    <section className="relative overflow-hidden">
      <Container className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 pb-14 pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-8 md:pb-20 md:pt-8 lg:gap-14 lg:pb-24">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="order-2 md:order-1">
          <Eyebrow>{hero.eyebrow}</Eyebrow>
          <h1 className="mt-4 text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] text-ruby xs:text-[50px] sm:text-6xl lg:text-[80px] 2xl:text-[92px]">{hero.title}</h1>
          <p className="tamil mt-4 text-xl font-semibold text-ruby/90 sm:text-2xl" lang="ta">ஒவ்வொரு நாளுக்கும் ஒரு சட்டை</p>
          <p className="mt-6 max-w-md text-[15.5px] leading-relaxed text-espresso/80 sm:text-base">{hero.body}</p>
          <div className="mt-8 flex flex-col gap-3 xs:flex-row">
            <ButtonLink to="/shop" size="lg">Shop now</ButtonLink>
            <ButtonLink to="/rook-box" size="lg" variant="secondary">
              Explore Rook Box <Icon.arrow className="size-4" />
            </ButtonLink>
          </div>
          <p className="mt-6 text-[13px] text-espresso/60">Straight from the maker, at maker’s price.</p>
          <Link to="/designer" className="group mt-5 inline-flex items-center gap-2 rounded-full bg-linen py-1.5 pl-1.5 pr-4 text-[13px] font-semibold text-espresso transition hover:bg-espresso/10">
            <span className="rounded-full bg-ruby px-2.5 py-1 text-[11px] text-cream">New</span> Design your own shirt in 3D <Icon.arrow className="size-4 transition group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="relative order-1 md:order-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-linen shadow-[var(--shadow-lift)] xs:aspect-square md:aspect-[4/5]">
            <CrownPattern className="absolute inset-0 text-ruby" opacity={0.05} />
            {webgl && current ? (
              <Suspense fallback={<img src="/images/folded-shirt.jpg" alt="" className="absolute inset-0 size-full object-cover" />}>
                <ShirtViewer fabric={current.fabric} autoRotate={!reduce} zoom={false} />
              </Suspense>
            ) : (
              <img src="/images/folded-shirt.jpg" alt="A folded cream Heritage Linen shirt with the ruby ROOK neck label" className="absolute inset-0 size-full object-cover" />
            )}
            {webgl && <p className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-cream/85 px-3 py-1.5 text-[11.5px] font-semibold text-espresso/70 backdrop-blur">Drag to turn the shirt</p>}
            <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-cream/92 p-2.5 pr-3 backdrop-blur sm:inset-x-4 sm:bottom-4">
              <div className="flex flex-1 gap-1.5 overflow-x-auto no-scrollbar" role="radiogroup" aria-label="Try a colour">
                {picks.map((p, k) => (
                  <button key={p.id} role="radio" aria-checked={k === i} aria-label={`${p.styleName} ${p.colourName}`} onClick={() => setI(k)} className={`shrink-0 rounded-full p-0.5 transition ${k === i ? 'ring-2 ring-ruby' : 'ring-1 ring-transparent hover:ring-espresso/30'}`}>
                    <Swatch fabric={p.fabric} className="size-8" />
                  </button>
                ))}
              </div>
              {current && (
                <Link to={`/product/${current.slug}`} className="hidden min-w-0 text-right xs:block">
                  <AnimatePresence mode="wait">
                    <motion.span key={current.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="block">
                      <span className="block truncate text-[12.5px] font-semibold">{current.styleName}</span>
                      <span className="block truncate text-[11.5px] text-espresso/60">{current.colourName}</span>
                    </motion.span>
                  </AnimatePresence>
                </Link>
              )}
            </div>
          </div>
          <div className="absolute -left-3 -top-3 hidden w-28 overflow-hidden rounded-2xl border-4 border-cream shadow-[var(--shadow-soft)] lg:block xl:-left-8 xl:w-36">
            <img src="/images/folded-shirt.jpg" alt="Heritage Linen folded with the ROOK paper band" className="aspect-square w-full object-cover" />
          </div>
        </motion.div>
      </Container>
    </section>
  )
}

function MakerFacts() {
  const facts = [['3 · 5 · 7 · 10', 'shirts a pack'], ['Your mix', 'white, colour, printed'], ['Maker direct', 'no middlemen, maker’s price']]
  return (
    <section className="border-y border-espresso/10">
      <Container className="grid grid-cols-1 divide-y divide-espresso/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {facts.map(([a, b]) => (
          <div key={a} className="py-6 sm:px-6 sm:py-9 sm:first:pl-0">
            <p className="text-2xl font-bold tracking-tight text-ruby lg:text-[30px]">{a}</p>
            <p className="mt-1 text-[14px] text-espresso/70">{b}</p>
          </div>
        ))}
      </Container>
    </section>
  )
}

function FeaturedCollections() {
  const featured = useStudio((s) => s.content.featuredCollections)
  const { data } = useProducts()
  const cols = COLLECTIONS.filter((c) => featured.includes(c.slug))
  return (
    <section>
      <Container className="py-20 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="Featured collections" title="Find your everyday." />
          <ButtonLink to="/collections" variant="secondary">All collections</ButtonLink>
        </div>
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-6 lg:gap-4">
          {cols.map((c, i) => (
            <Reveal key={c.slug} delay={i * 0.05} className="w-[58vw] max-w-[240px] shrink-0 snap-start md:w-auto md:max-w-none">
              <Link to={`/collections/${c.slug}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-linen">
                  <FoldedShirt fabric={c.fabric} band={false} className="absolute inset-[12%] h-[76%] w-[76%] drop-shadow-[0_10px_14px_rgb(58_20_7/0.16)] transition-transform duration-500 group-hover:scale-[1.05]" />
                  <span className="tabular absolute bottom-3 left-3 rounded-full bg-cream/90 px-2.5 py-1 text-[11px] font-semibold">{data.filter(c.match).length} shirts</span>
                </div>
                <p className="mt-3 flex items-center gap-1 text-[15px] font-semibold text-espresso group-hover:text-ruby">
                  {c.title} <Icon.arrow className="size-4 transition-transform group-hover:translate-x-0.5" />
                </p>
                <p className="text-[13px] text-espresso/60">{c.tagline}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}

function ProductRow({ eyebrow, title, items, link, tint = false, note }: { eyebrow: string; title: string; items: Product[]; link: { to: string; label: string }; tint?: boolean; note?: string }) {
  const hydrated = useStudio((s) => s.hydrated)
  return (
    <section className={tint ? 'bg-linen/60' : ''}>
      <Container className="py-20 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow={eyebrow} title={title} intro={note} />
          <ButtonLink to={link.to} variant="secondary">{link.label}</ButtonLink>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {!hydrated ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />) : items.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.05}>
              <ProductCard p={p} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}

function RookBoxIntro() {
  const { data: pricing } = usePricing()
  const [demo, setDemo] = useState<Fabric[]>([])
  const full = demo.length >= 3
  return (
    <section className="relative overflow-hidden bg-ruby text-cream">
      <CrownPattern className="absolute inset-0 text-cream" opacity={0.05} />
      <Container className="relative py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <Reveal>
            <p className="label-caps text-cream/70">The Rook Box</p>
            <h2 className="mt-4 text-[40px] font-semibold leading-[1.02] sm:text-5xl lg:text-6xl">Every pack is a rook.</h2>
            <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-cream/80">
              Stack the shirts, put the crown on top. Mix white, colour and printed shirts — formal or casual — in the collar size and fit each shirt needs.
            </p>
            {/* Tiny interactive demonstration */}
            <div className="mt-8 flex items-end gap-5 rounded-3xl bg-cream/[0.07] p-5">
              <div className="w-28 text-cream">
                <Tower packSize={3} items={demo.map((f, k) => ({ key: String(k), fabric: f }))} slabClass="h-5" />
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-semibold">{full ? 'Box complete — crown on.' : `Try it: add shirt ${demo.length + 1} of 3`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {full ? (
                    <Button variant="cream" size="sm" onClick={() => setDemo([])}>Start again</Button>
                  ) : (
                    DEMO_FABRICS.slice(0, 4).map((f, k) => (
                      <button key={k} onClick={() => setDemo((d) => [...d, f])} className="rounded-full p-0.5 ring-1 ring-cream/30 hover:ring-cream" aria-label={`Add demo shirt ${k + 1}`}>
                        <Swatch fabric={f} className="size-8" />
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink to="/rook-box" variant="cream" size="lg">Build your box</ButtonLink>
              <p className="text-[14px] text-cream/75">or one shirt for {money(pricing.single)}</p>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 items-end gap-x-5 gap-y-12 sm:grid-cols-4 sm:gap-x-6">
            {pricing.tiers.map((t, i) => (
              <Reveal key={t.size} delay={i * 0.08}>
                <Link to={`/rook-box?pack=${t.size}`} className="group -m-2 block rounded-2xl p-2 transition hover:bg-cream/[0.06]">
                  <Tower packSize={t.size} items={DEMO_FABRICS.slice(0, t.size).map((f, k) => ({ key: `${t.size}-${k}`, fabric: f }))} slabClass="h-[18px] sm:h-5" className="text-cream" />
                  <p className="tabular mt-5 text-center text-5xl font-bold leading-none lg:text-6xl">{t.size}</p>
                  <p className="mt-2 text-center text-[13px] text-cream/80">{t.label}</p>
                  <p className="tabular mt-3 text-center text-[15px] font-semibold">
                    {money(t.price)}
                    <span className="block text-[12px] font-medium text-cream/65">{money(perShirt(t.price, t.size))} a shirt</span>
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}

function BrandStory() {
  const story = useStudio((s) => s.content.brandStory)
  const points = [
    ['Direct maker pricing', 'We make the shirts and sell them ourselves — no middlemen adding to the price.'],
    ['Everyday essentials', 'White, colour and printed shirts you’ll actually wear Monday to Sunday.'],
    ['Quality and comfort', 'Breathable cottons and linens, a woven label and the crown stitched on the chest.'],
    ['Flexible combinations', 'Mix formal and casual, sizes and fits — every shirt in a box can differ.'],
    ['Simple shopping', 'One shirt or a box of ten: clear prices, an easy cart and a quick checkout.'],
  ]
  return (
    <section>
      <Container className="grid items-center gap-12 py-20 md:grid-cols-2 lg:gap-20 lg:py-28">
        <Reveal className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-linen md:aspect-[5/6]">
          <img src="/images/bundle-box.jpg" alt="The ruby ROOK bundle box with the crown on its lid, opened to show a folded cream shirt" loading="lazy" className="absolute inset-0 size-full object-cover" />
        </Reveal>
        <Reveal>
          <Eyebrow>Our story</Eyebrow>
          <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] text-ruby sm:text-5xl">{story.title}</h2>
          <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-espresso/75">{story.body}</p>
          <ul className="mt-8 space-y-4">
            {points.map(([t, d]) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ruby/10 text-ruby"><Icon.check className="size-3.5" /></span>
                <span><strong className="block text-[14.5px] font-semibold">{t}</strong><span className="text-[13.5px] text-espresso/70">{d}</span></span>
              </li>
            ))}
          </ul>
          <ButtonLink to="/our-story" variant="secondary" className="mt-9">Read our story</ButtonLink>
        </Reveal>
      </Container>
    </section>
  )
}

function Banners() {
  const banners = useStudio(useShallow((s) => s.content.banners.filter((b) => b.active)))
  if (!banners.length) return null
  return (
    <section>
      <Container className="grid gap-4 pb-4 md:grid-cols-2">
        {banners.map((b, i) => (
          <Reveal key={b.id} delay={i * 0.06}>
            <Link to={b.link} className={`group flex h-full flex-col justify-between rounded-[24px] p-7 ${i % 2 ? 'bg-espresso text-cream' : 'bg-linen text-espresso'}`}>
              <div>
                <p className={`text-2xl font-semibold ${i % 2 ? '' : 'text-ruby'}`}>{b.title}</p>
                <p className="mt-2 text-[14px] opacity-80">{b.body}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1 text-[13.5px] font-semibold">{b.cta} <Icon.arrow className="size-4 transition group-hover:translate-x-0.5" /></span>
            </Link>
          </Reveal>
        ))}
      </Container>
    </section>
  )
}

function Reviews() {
  const { data } = useProducts()
  return (
    <section className="bg-linen/60">
      <Container className="py-20 lg:py-24">
        <SectionTitle eyebrow="What customers say" title="Worn every day." intro="Sample reviews for this demonstration — not real customer feedback." />
        <div className="no-scrollbar -mx-5 mt-10 flex snap-x gap-4 overflow-x-auto px-5 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:px-0 lg:grid-cols-4">
          {SAMPLE_REVIEWS.map((r, i) => {
            const p = data.find((x) => x.id === r.productId)
            return (
              <Reveal key={r.id} delay={i * 0.06} className="w-[78vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none">
                <figure className="flex h-full flex-col rounded-[22px] bg-cream p-6 shadow-[var(--shadow-soft)]">
                  <span className="label-caps self-start rounded-full bg-linen px-2.5 py-1 !text-[9px] text-cocoa">Sample review</span>
                  <blockquote className="mt-4 flex-1 text-[14.5px] leading-relaxed text-espresso/85">“{r.text}”</blockquote>
                  <figcaption className="mt-5 border-t border-espresso/10 pt-4 text-[13px]">
                    <strong className="block">{r.name}</strong>
                    <span className="text-espresso/60">{r.city}{p && <> · <Link className="text-ruby underline-offset-4 hover:underline" to={`/product/${p.slug}`}>{p.styleName}</Link></>}</span>
                  </figcaption>
                </figure>
              </Reveal>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

function Philosophy() {
  return (
    <section className="bg-espresso text-cream">
      <Container className="grid gap-10 py-20 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-16 lg:py-28">
        <Reveal>
          <p className="label-caps text-cream/60">Brand philosophy</p>
          <h2 className="mt-4 text-[34px] font-semibold leading-[1.05] sm:text-5xl">Gentle care, timeless wear.</h2>
          <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-cream/75">
            A woven damask label at the back neck, a size tab you can read at a glance, and the crown stitched on the left chest. Shirts made to be worn often and cared for simply — cold wash, lay flat, iron low.
          </p>
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <Reveal><img src="/images/neck-label-light.jpg" alt="Ruby woven ROOK neck label with size 36 tab on a cream shirt" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" /></Reveal>
          <Reveal delay={0.08}><img src="/images/crown-embroidery.jpg" alt="Cream crown embroidery on ruby fabric" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" /></Reveal>
        </div>
      </Container>
    </section>
  )
}

function Newsletter() {
  const { newsletterEmail, subscribe } = usePrefs()
  const toast = useToast((s) => s.show)
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  return (
    <section>
      <Container className="py-20 lg:py-24">
        <Reveal className="relative overflow-hidden rounded-[28px] bg-ruby px-6 py-12 text-cream sm:px-12 lg:px-16">
          <CrownPattern className="absolute inset-0 text-cream" opacity={0.06} />
          <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl font-semibold sm:text-4xl">New shirts, first.</h2>
              <p className="mt-3 max-w-md text-[15px] text-cream/80">New collections, box offers and the odd note from the workshop. No spam — unsubscribe any time.</p>
            </div>
            {newsletterEmail ? (
              <p className="rounded-2xl bg-cream/10 p-5 text-[15px]">
                <strong>You’re on the list</strong> as {newsletterEmail}. <span className="text-cream/70">(Demo — saved in this browser only, no email is sent.)</span>
              </p>
            ) : (
              <form
                className="flex flex-col gap-3 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.')
                  subscribe(email)
                  toast({ title: 'Subscribed (demo)', body: 'Saved in this browser — no email was sent.' })
                }}
              >
                <label htmlFor="nl-email" className="sr-only">Email address</label>
                <input id="nl-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr('') }} placeholder="your@email.com" className="h-13 min-h-[52px] min-w-0 flex-1 rounded-full bg-cream px-5 text-[16px] text-espresso outline-none placeholder:text-espresso/40 focus:ring-2 focus:ring-cream/60" />
                <Button type="submit" variant="cream" size="lg">Subscribe</Button>
                {err && <p className="text-[13px] font-semibold sm:hidden" role="alert">{err}</p>}
              </form>
            )}
          </div>
          {err && <p className="relative mt-3 hidden text-[13px] font-semibold sm:block" role="alert">{err}</p>}
        </Reveal>
      </Container>
    </section>
  )
}

function Gallery() {
  const { data } = useProducts()
  const tiles: ({ kind: 'img'; src: string; alt: string } | { kind: 'p'; p: Product })[] = [
    { kind: 'img', src: '/images/folded-shirt.jpg', alt: 'Folded Heritage Linen shirt with the ROOK band' },
    ...data.slice(0, 2).map((p) => ({ kind: 'p' as const, p })),
    { kind: 'img', src: '/images/bundle-box.jpg', alt: 'The ruby Rook Box, open' },
    ...data.slice(8, 10).map((p) => ({ kind: 'p' as const, p })),
    { kind: 'img', src: '/images/neck-label-dark.jpg', alt: 'Linen neck label on a cocoa shirt' },
    ...data.slice(13, 14).map((p) => ({ kind: 'p' as const, p })),
  ]
  return (
    <section>
      <Container className="pb-20 lg:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="@rookheritagewear" title="From the workshop." intro="A sample visual gallery for this demonstration." />
        </div>
        <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {tiles.map((t, i) => (
            <Reveal key={i} delay={(i % 4) * 0.04}>
              {t.kind === 'img' ? (
                <div className="group relative aspect-square overflow-hidden rounded-2xl">
                  <img src={t.src} alt={t.alt} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-[1.05]" />
                </div>
              ) : (
                <Link to={`/product/${t.p.slug}`} className="group relative block aspect-square overflow-hidden rounded-2xl bg-linen" aria-label={`${t.p.styleName} ${t.p.colourName}`}>
                  <div className="transition duration-700 group-hover:scale-[1.06]"><ProductImage p={t.p} view={i % 2 ? 'side' : 'front'} /></div>
                </Link>
              )}
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}

export default function Home() {
  useSeo({
    title: 'ROOK Heritage Wear — A shirt for every day.',
    exact: true,
    image: '/images/og-image.jpg',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'ROOK Heritage Wear', url: location.origin, potentialAction: { '@type': 'SearchAction', target: `${location.origin}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
  })
  const { data } = useProducts()
  const highlights = useStudio((s) => s.content.highlights)
  const bestsellers = [...data].filter((p) => p.bestseller).sort((a, b) => a.bestseller! - b.bestseller!).slice(0, 8)
  const newest = data.filter(isNewArrival).slice(0, 4)
  const featured = highlights.map((id) => data.find((p) => p.id === id)).filter(Boolean) as Product[]
  return (
    <>
      <Hero />
      <MakerFacts />
      <FeaturedCollections />
      <ProductRow eyebrow="Bestsellers" title="The shirts people reorder." items={bestsellers} link={{ to: '/shop?sort=bestselling', label: 'Shop bestsellers' }} tint note="Ranked from sample sales data." />
      <RookBoxIntro />
      <BrandStory />
      <Banners />
      <ProductRow eyebrow="New arrivals" title="Just made." items={newest} link={{ to: '/collections/new-arrivals', label: 'All new arrivals' }} />
      <ProductRow eyebrow="Featured" title="Picked by the maker." items={featured} link={{ to: '/shop', label: 'Shop all shirts' }} tint />
      <Reviews />
      <Philosophy />
      <Newsletter />
      <Gallery />
    </>
  )
}
