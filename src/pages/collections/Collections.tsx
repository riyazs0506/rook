import { Link, useParams } from 'react-router-dom'
import { useProducts } from '@/hooks/useCatalog'
import { useSeo } from '@/hooks/useSeo'
import { COLLECTIONS, collectionBySlug } from '@/data/collections'
import { Container, Eyebrow, Icon } from '@/components/common/ui'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { Catalog, RecentlyViewed } from '@/components/products/Catalog'
import { Reveal } from '@/components/animations/Reveal'
import NotFound from '@/pages/info/NotFound'

export function CollectionsIndex() {
  useSeo({ title: 'Collections', description: 'Formal, casual, printed and white shirts, everyday essentials and new arrivals from ROOK.' })
  const { data } = useProducts()
  return (
    <Container className="pb-24 pt-8 lg:pt-12">
      <Eyebrow>Collections</Eyebrow>
      <h1 className="mt-3 text-[34px] font-semibold leading-tight text-ruby sm:text-5xl">Shirts for every part of the week.</h1>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {COLLECTIONS.map((c, i) => {
          const items = data.filter(c.match)
          return (
            <Reveal key={c.slug} delay={(i % 3) * 0.06}>
              <Link to={`/collections/${c.slug}`} className="group relative flex aspect-[4/3] overflow-hidden rounded-[24px] bg-linen p-6">
                <div className="absolute -right-6 bottom-0 flex h-[85%] gap-2 transition duration-500 group-hover:-translate-x-2">
                  {items.slice(0, 3).map((p, k) => (
                    <FoldedShirt key={p.id} fabric={p.fabric} band={k === 0} className="h-full w-auto drop-shadow-[0_12px_16px_rgb(58_20_7/0.18)]" />
                  ))}
                </div>
                <div className="relative mt-auto max-w-[60%]">
                  <p className="text-2xl font-semibold text-ruby">{c.title}</p>
                  <p className="mt-1 text-[13px] text-espresso/70">{c.tagline} · {items.length} shirts</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold">Explore <Icon.arrow className="size-4 transition group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            </Reveal>
          )
        })}
      </div>
    </Container>
  )
}

export function CollectionPage() {
  const { slug = '' } = useParams()
  const col = collectionBySlug(slug)
  useSeo({ title: col?.title ?? 'Collection', description: col?.intro })
  if (!col) return <NotFound />
  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <Catalog
        base={{ collection: col.slug }}
        heading={
          <header className="max-w-2xl">
            <nav aria-label="Breadcrumb" className="mb-3 text-[12.5px] text-espresso/60">
              <Link to="/collections" className="hover:text-ruby">Collections</Link> / <span className="text-espresso">{col.title}</span>
            </nav>
            <h1 className="text-[34px] font-semibold leading-tight text-ruby sm:text-5xl">{col.title}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-espresso/70">{col.intro}</p>
          </header>
        }
      />
      <RecentlyViewed />
    </Container>
  )
}
