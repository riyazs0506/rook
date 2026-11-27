import type { CollectionSlug, Fabric, Product } from '@/types'

export interface CollectionDef {
  slug: CollectionSlug
  title: string
  tagline: string
  intro: string
  fabric: Fabric
  match: (p: Product) => boolean
}

const NEW_DAYS = 30
export const isNewArrival = (p: Product) => !!p.isNew || Date.now() - new Date(p.createdAt).getTime() < NEW_DAYS * 86400000

export const COLLECTIONS: CollectionDef[] = [
  { slug: 'formal', title: 'Formal Shirts', tagline: 'For the office', intro: 'Oxford, poplin and twill for the office — clean collars, easy ironing, all-day shape.', fabric: { kind: 'oxford', base: '#A9C1DD' }, match: (p) => p.category === 'formal' },
  { slug: 'casual', title: 'Casual Shirts', tagline: 'For college & weekends', intro: 'Linen, chambray and prints for college days and weekends.', fabric: { kind: 'linen', base: '#D6BF9C' }, match: (p) => p.category === 'casual' },
  { slug: 'printed', title: 'Printed Shirts', tagline: 'Stripes, checks, dots', intro: 'Fine stripes, small checks and neat micro-dots.', fabric: { kind: 'check', base: '#F4F6FA', accent: '#8FA9CF' }, match: (p) => p.tone === 'printed' },
  { slug: 'white', title: 'White Shirts', tagline: 'The everyday essential', intro: 'The shirt every week starts with — oxford, poplin, twill and linen.', fabric: { kind: 'oxford', base: '#F7F4EE' }, match: (p) => p.tone === 'white' },
  { slug: 'everyday', title: 'Everyday Essentials', tagline: 'Wear on repeat', intro: 'The shirts our customers reach for most — easy colours that go with everything.', fabric: { kind: 'oxford', base: '#BDB8B1' }, match: (p) => p.everyday },
  { slug: 'new-arrivals', title: 'New Arrivals', tagline: 'Just made', intro: 'The newest shirts from the workshop.', fabric: { kind: 'oxford', base: '#E6C3BE' }, match: isNewArrival },
]

export const collectionBySlug = (s: string) => COLLECTIONS.find((c) => c.slug === s)
