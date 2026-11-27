import { useMemo } from 'react'
import type { CartLine, ProductFilter } from '@/types'
import { activeProducts, priceOf, useStudio } from '@/store/studio'
import { useCart } from '@/store/cart'
import { computeQuote } from '@/services/pricing'
import { collectionBySlug } from '@/data/collections'

/** Active products, optionally filtered. `isLoading` is true until IndexedDB has hydrated. */
export function useProducts(filter: ProductFilter = {}) {
  const products = useStudio((s) => s.products)
  const hydrated = useStudio((s) => s.hydrated)
  const data = useMemo(() => {
    const col = filter.collection ? collectionBySlug(filter.collection) : undefined
    return activeProducts(products).filter(
      (p) => (!filter.category || p.category === filter.category) && (!filter.tone || p.tone === filter.tone) && (!col || col.match(p)),
    )
  }, [products, filter.category, filter.tone, filter.collection])
  return { data, isLoading: !hydrated }
}

export function useAllProducts() {
  return useStudio((s) => s.products)
}

export function useProduct(slug: string | undefined) {
  const products = useStudio((s) => s.products)
  const hydrated = useStudio((s) => s.hydrated)
  const data = useMemo(() => products.find((p) => p.slug === slug && p.status === 'active') ?? null, [products, slug])
  return { data, isLoading: !hydrated && !data }
}

/** Pricing always comes from the pricing configuration (data/pricing.ts, overridable in ROOK Studio). */
export function usePricing() {
  return { data: useStudio((s) => s.pricing) }
}

export function usePriceOf() {
  const pricing = useStudio((s) => s.pricing)
  return (p: Parameters<typeof priceOf>[0]) => priceOf(p, pricing)
}

export function useQuote(lines: CartLine[]) {
  const products = useStudio((s) => s.products)
  const pricing = useStudio((s) => s.pricing)
  const coupons = useStudio((s) => s.coupons)
  const coupon = useCart((s) => s.coupon)
  const delivery = useCart((s) => s.delivery)
  const data = useMemo(() => computeQuote(lines, products, pricing, { coupons, coupon, delivery }), [lines, products, pricing, coupons, coupon, delivery])
  return { data, isFetching: false }
}
