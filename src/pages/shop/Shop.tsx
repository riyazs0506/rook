import { NavLink, useParams, useSearchParams } from 'react-router-dom'
import type { Category, Tone } from '@/types'
import { Container } from '@/components/common/ui'
import { Catalog, RecentlyViewed } from '@/components/products/Catalog'
import { useSeo } from '@/hooks/useSeo'
import { cx } from '@/utils/format'
import NotFound from '@/pages/info/NotFound'

const SEGMENTS: Record<string, { category?: Category; tone?: Tone; title: string; intro: string }> = {
  '': { title: 'All shirts', intro: 'Formal and casual shirts for college and office. Buy one, or mix any eligible shirt into a Rook Box of 3, 5, 7 or 10.' },
  formal: { category: 'formal', title: 'Formal shirts', intro: 'Oxford, poplin and twill for the office — clean collars, easy ironing, all-day shape.' },
  casual: { category: 'casual', title: 'Casual shirts', intro: 'Linen, chambray and prints for college days and weekends.' },
  white: { tone: 'white', title: 'White shirts', intro: 'The shirt every week starts with.' },
  colours: { tone: 'colour', title: 'Colours', intro: 'Sky, blush, sand, sage, cocoa and more — colours that work with everything.' },
  printed: { tone: 'printed', title: 'Printed shirts', intro: 'Fine stripes, small checks and neat micro-dots.' },
}

const TABS = [['/shop', 'All'], ['/shop/formal', 'Formal'], ['/shop/casual', 'Casual'], ['/shop/printed', 'Printed'], ['/shop/white', 'White'], ['/shop/colours', 'Colours']] as const

export default function Shop() {
  const { segment = '' } = useParams()
  const [sp] = useSearchParams()
  const conf = SEGMENTS[segment]
  const q = sp.get('q')
  useSeo({
    title: q ? `Search: ${q}` : conf?.title ?? 'Shop',
    description: conf?.intro,
    jsonLd: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: location.origin + '/' }, { '@type': 'ListItem', position: 2, name: 'Shop', item: location.origin + '/shop' }, ...(segment ? [{ '@type': 'ListItem', position: 3, name: conf?.title, item: location.origin + '/shop/' + segment }] : [])] },
  })
  if (!conf) return <NotFound />
  return (
    <Container className="pb-24 pt-6 lg:pt-10">
      <Catalog
        base={{ category: conf.category, tone: conf.tone }}
        lockCategory={!!conf.category}
        heading={
          <>
            <header className="max-w-2xl">
              <h1 className="text-[34px] font-semibold leading-tight text-ruby sm:text-5xl">{q ? <>Results for “{q}”</> : conf.title}</h1>
              <p className="mt-3 text-[15px] leading-relaxed text-espresso/70">{conf.intro}</p>
            </header>
            <nav className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6 md:mx-0 md:px-0" aria-label="Categories">
              {TABS.map(([to, label]) => (
                <NavLink key={to} to={{ pathname: to, search: sp.toString() }} end className={({ isActive }) => cx('flex h-10 shrink-0 items-center rounded-full px-4 text-[13px] font-semibold transition', isActive ? 'bg-ruby text-cream' : 'bg-linen text-espresso hover:bg-espresso/10')}>
                  {label}
                </NavLink>
              ))}
            </nav>
          </>
        }
      />
      <RecentlyViewed />
    </Container>
  )
}
