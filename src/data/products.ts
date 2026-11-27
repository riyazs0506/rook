// SAMPLE CATALOGUE — 24 shirts for the frontend demonstration.
// Imagery is rendered from each product's fabric definition (see
// components/products/ProductImage). Replace with photography when available.
import type { CollarSize, Fit, Product } from '@/types'

const SIZES: CollarSize[] = [36, 38, 40, 42, 44]

// Deterministic sample stock so availability states are visible (in stock / low / sold out).
function seedStock(seed: number, fits: Fit[]): Record<string, number> {
  const out: Record<string, number> = {}
  let x = seed * 9301 + 49297
  for (const fit of fits) {
    for (const s of SIZES) {
      x = (x * 9301 + 49297) % 233280
      const r = x / 233280
      out[`${s}-${fit}`] = r < 0.07 ? 0 : r < 0.2 ? 2 : Math.round(8 + r * 40)
    }
  }
  return out
}

const OXFORD = ['Classic collar', 'Single chest pocket', 'Curved hem — tuck in or wear out', 'Crown embroidered on the left chest']
const POPLIN = ['Semi-spread collar', 'No pocket', 'Straight hem', 'Crown embroidered on the left chest']
const LINEN = ['Classic collar', 'Wooden-tone buttons', 'Curved hem', 'Ruby woven neck label']
const CAMPUS = ['Classic collar', 'Single chest pocket', 'Curved hem', 'Crown embroidered on the left chest']
const CHAMBRAY = ['Classic collar', 'Two chest pockets', 'Curved hem', 'Linen neck label']

type Seed = Omit<Product, 'id' | 'stock' | 'sizes' | 'status' | 'createdAt' | 'has3D'> & { n: number; days: number }

const S: Seed[] = [
  // Everyday Oxford — formal
  { n: 1, days: 120, slug: 'everyday-oxford-white', styleId: 'everyday-oxford', styleName: 'Everyday Oxford', colourName: 'White', colourFamily: 'White', category: 'formal', tone: 'white', everyday: true, fabric: { kind: 'oxford', base: '#F7F4EE' }, material: '100% cotton oxford, 120 GSM', description: 'The shirt the week is built on. A soft oxford weave that sits clean under a blazer and lasts through a full day of lectures or meetings.', details: OXFORD, fits: ['regular', 'slim'], bundleEligible: true, bestseller: 1 },
  { n: 2, days: 118, slug: 'everyday-oxford-sky', styleId: 'everyday-oxford', styleName: 'Everyday Oxford', colourName: 'Sky', colourFamily: 'Blue', category: 'formal', tone: 'colour', everyday: true, fabric: { kind: 'oxford', base: '#A9C1DD' }, material: '100% cotton oxford, 120 GSM', description: 'Office blue, done properly. Pairs with grey, navy and khaki — the most useful colour in any wardrobe.', details: OXFORD, fits: ['regular', 'slim'], bundleEligible: true, bestseller: 2 },
  { n: 3, days: 20, slug: 'everyday-oxford-blush', styleId: 'everyday-oxford', styleName: 'Everyday Oxford', colourName: 'Blush', colourFamily: 'Pink', category: 'formal', tone: 'colour', everyday: true, fabric: { kind: 'oxford', base: '#E6C3BE' }, material: '100% cotton oxford, 120 GSM', description: 'A quiet pink that reads warm in daylight and sharp under office lights.', details: OXFORD, fits: ['regular', 'slim'], bundleEligible: true, isNew: true, bestseller: 9 },
  { n: 4, days: 110, slug: 'everyday-oxford-grey', styleId: 'everyday-oxford', styleName: 'Everyday Oxford', colourName: 'Stone Grey', colourFamily: 'Grey', category: 'formal', tone: 'colour', everyday: true, fabric: { kind: 'oxford', base: '#BDB8B1' }, material: '100% cotton oxford, 120 GSM', description: 'A soft stone grey that works with navy trousers, black shoes and every jacket you own.', details: OXFORD, fits: ['regular', 'slim'], bundleEligible: true },
  // Office Poplin — formal
  { n: 5, days: 100, slug: 'office-poplin-ivory', styleId: 'office-poplin', styleName: 'Office Poplin', colourName: 'Ivory', colourFamily: 'White', category: 'formal', tone: 'white', everyday: true, fabric: { kind: 'solid', base: '#FBF7EF' }, material: '100% cotton poplin, 110 GSM', description: 'Smooth, crisp poplin with a soft ivory cast. Irons fast and keeps its line all day.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true, bestseller: 3 },
  { n: 6, days: 96, slug: 'office-poplin-pinstripe', styleId: 'office-poplin', styleName: 'Office Poplin', colourName: 'Blue Pinstripe', colourFamily: 'Blue', category: 'formal', tone: 'printed', everyday: false, fabric: { kind: 'stripe', base: '#F5F7FA', accent: '#7E9CC4' }, material: '100% cotton poplin, 110 GSM', description: 'A fine blue stripe on a white ground — formal without being stiff.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true, bestseller: 6 },
  { n: 7, days: 90, slug: 'office-poplin-navy', styleId: 'office-poplin', styleName: 'Office Poplin', colourName: 'Midnight Navy', colourFamily: 'Navy', category: 'formal', tone: 'colour', everyday: false, fabric: { kind: 'solid', base: '#2C3550' }, material: '100% cotton poplin, 110 GSM', description: 'Deep navy poplin for evening functions and presentations. Cream crown on the chest.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true },
  { n: 8, days: 15, slug: 'office-poplin-ruby-stripe', styleId: 'office-poplin', styleName: 'Office Poplin', colourName: 'Ruby Stripe', colourFamily: 'Ruby', category: 'formal', tone: 'printed', everyday: false, fabric: { kind: 'stripe', base: '#FAF4F0', accent: '#9A2A26' }, material: '100% cotton poplin, 110 GSM', description: 'A thin ruby stripe — a quiet nod to the Rook box.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true, isNew: true },
  // Heritage Linen — casual
  { n: 9, days: 80, slug: 'heritage-linen-cream', styleId: 'heritage-linen', styleName: 'Heritage Linen', colourName: 'Cream', colourFamily: 'Beige', category: 'casual', tone: 'colour', everyday: true, fabric: { kind: 'linen', base: '#E8DAC3' }, material: 'Cotton-linen blend, 140 GSM', description: 'The shirt from our brand book. A breathable cotton-linen weave for long, warm Tamil Nadu days.', details: LINEN, fits: ['regular'], bundleEligible: true, bestseller: 4 },
  { n: 10, days: 78, slug: 'heritage-linen-sand', styleId: 'heritage-linen', styleName: 'Heritage Linen', colourName: 'Sand', colourFamily: 'Beige', category: 'casual', tone: 'colour', everyday: true, fabric: { kind: 'linen', base: '#D6BF9C' }, material: 'Cotton-linen blend, 140 GSM', description: 'Warm sand linen that softens with every wash.', details: LINEN, fits: ['regular'], bundleEligible: true, bestseller: 7 },
  { n: 11, days: 12, slug: 'heritage-linen-cocoa', styleId: 'heritage-linen', styleName: 'Heritage Linen', colourName: 'Cocoa', colourFamily: 'Brown', category: 'casual', tone: 'colour', everyday: false, fabric: { kind: 'linen', base: '#6E4128' }, material: 'Cotton-linen blend, 140 GSM', description: 'From the brown range — a deep cocoa linen with a linen-and-espresso neck label.', details: LINEN, fits: ['regular'], bundleEligible: true, isNew: true, bestseller: 8 },
  { n: 12, days: 70, slug: 'heritage-linen-sage', styleId: 'heritage-linen', styleName: 'Heritage Linen', colourName: 'Sage', colourFamily: 'Green', category: 'casual', tone: 'colour', everyday: false, fabric: { kind: 'linen', base: '#A9B49A' }, material: 'Cotton-linen blend, 140 GSM', description: 'A soft sage linen — cool to wear, easy to pair with cream and denim.', details: LINEN, fits: ['regular'], bundleEligible: true },
  { n: 13, days: 66, slug: 'heritage-linen-white', styleId: 'heritage-linen', styleName: 'Heritage Linen', colourName: 'Natural White', colourFamily: 'White', category: 'casual', tone: 'white', everyday: true, fabric: { kind: 'linen', base: '#F3EEE4' }, material: 'Cotton-linen blend, 140 GSM', description: 'A natural white linen with visible slub — relaxed, breathable, never stiff.', details: LINEN, fits: ['regular'], bundleEligible: true, bestseller: 5 },
  // Campus Check / Print — casual printed
  { n: 14, days: 60, slug: 'campus-gingham-blue', styleId: 'campus-check', styleName: 'Campus Check', colourName: 'Blue Gingham', colourFamily: 'Blue', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'check', base: '#F4F6FA', accent: '#8FA9CF' }, material: '100% cotton, 115 GSM', description: 'A small blue gingham for college days and easy weekends.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true, bestseller: 10 },
  { n: 15, days: 58, slug: 'campus-gingham-ruby', styleId: 'campus-check', styleName: 'Campus Check', colourName: 'Ruby Gingham', colourFamily: 'Ruby', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'check', base: '#F8F1EE', accent: '#B0504A' }, material: '100% cotton, 115 GSM', description: 'Ruby gingham — bright enough for a weekend, neat enough for class.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true },
  { n: 16, days: 10, slug: 'campus-gingham-green', styleId: 'campus-check', styleName: 'Campus Check', colourName: 'Forest Gingham', colourFamily: 'Green', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'check', base: '#F2F4EF', accent: '#6E8A6A' }, material: '100% cotton, 115 GSM', description: 'A forest-green gingham that softens into the weekend.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true, isNew: true },
  { n: 17, days: 55, slug: 'campus-microdot-cream', styleId: 'campus-print', styleName: 'Campus Print', colourName: 'Micro-dot', colourFamily: 'Beige', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'dot', base: '#EFE6D8', accent: '#8A3A2A' }, material: '100% cotton, 115 GSM', description: 'A neat micro-dot on cream — the printed shirt that still works at a desk.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true },
  { n: 18, days: 52, slug: 'campus-microdot-navy', styleId: 'campus-print', styleName: 'Campus Print', colourName: 'Navy Dot', colourFamily: 'Navy', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'dot', base: '#33405E', accent: '#E8DCC8' }, material: '100% cotton, 115 GSM', description: 'Cream dots on navy — a printed shirt for evenings out.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true },
  { n: 19, days: 8, slug: 'campus-stripe-sand', styleId: 'campus-print', styleName: 'Campus Print', colourName: 'Sand Stripe', colourFamily: 'Beige', category: 'casual', tone: 'printed', everyday: false, fabric: { kind: 'stripe', base: '#F1E8DA', accent: '#B48A5E' }, material: '100% cotton, 115 GSM', description: 'A warm sand stripe — relaxed and easy with chinos.', details: CAMPUS, fits: ['regular', 'slim'], bundleEligible: true, isNew: true },
  // Weekend Chambray — casual
  { n: 20, days: 48, slug: 'weekend-chambray-indigo', styleId: 'weekend-chambray', styleName: 'Weekend Chambray', colourName: 'Indigo', colourFamily: 'Blue', category: 'casual', tone: 'colour', everyday: false, fabric: { kind: 'oxford', base: '#5D7196' }, material: '100% cotton chambray, 130 GSM', description: 'Soft washed indigo for Saturdays, travel and everything in between.', details: CHAMBRAY, fits: ['regular'], bundleEligible: true },
  { n: 21, days: 46, slug: 'weekend-chambray-olive', styleId: 'weekend-chambray', styleName: 'Weekend Chambray', colourName: 'Olive', colourFamily: 'Green', category: 'casual', tone: 'colour', everyday: false, fabric: { kind: 'oxford', base: '#7F7F58' }, material: '100% cotton chambray, 130 GSM', description: 'Muted olive chambray — pairs with denim, chinos and cream. Sold individually.', details: CHAMBRAY, fits: ['regular'], bundleEligible: false },
  { n: 22, days: 44, slug: 'weekend-chambray-light', styleId: 'weekend-chambray', styleName: 'Weekend Chambray', colourName: 'Light Wash', colourFamily: 'Blue', category: 'casual', tone: 'colour', everyday: true, fabric: { kind: 'oxford', base: '#9FB0C9' }, material: '100% cotton chambray, 130 GSM', description: 'A light-wash chambray that feels lived-in from the first wear.', details: CHAMBRAY, fits: ['regular'], bundleEligible: true },
  // Classic Twill — formal
  { n: 23, days: 40, slug: 'classic-twill-white', styleId: 'classic-twill', styleName: 'Classic Twill', colourName: 'Bright White', colourFamily: 'White', category: 'formal', tone: 'white', everyday: true, fabric: { kind: 'solid', base: '#FFFFFF' }, material: '100% cotton twill, 125 GSM', description: 'A bright white twill with a soft diagonal sheen — the interview shirt.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true },
  { n: 24, days: 6, slug: 'classic-twill-cocoa-check', styleId: 'classic-twill', styleName: 'Classic Twill', colourName: 'Cocoa Check', colourFamily: 'Brown', category: 'formal', tone: 'printed', everyday: false, fabric: { kind: 'check', base: '#F3ECE3', accent: '#8C5A3C' }, material: '100% cotton twill, 125 GSM', description: 'A fine cocoa check — from the brown range, made for the office.', details: POPLIN, fits: ['regular', 'slim'], bundleEligible: true, isNew: true },
]

const created = (days: number) => new Date(Date.UTC(2026, 10, 26) - days * 86400000).toISOString()

export const PRODUCTS: Product[] = S.map(({ n, days, ...p }) => ({
  ...p,
  id: `p_${n.toString().padStart(3, '0')}`,
  sizes: SIZES,
  stock: seedStock(n, p.fits),
  status: 'active',
  createdAt: created(days),
  has3D: true,
}))

export const COLOUR_FAMILIES = ['White', 'Blue', 'Pink', 'Beige', 'Brown', 'Green', 'Grey', 'Navy', 'Ruby'] as const
export const FAMILY_SWATCH: Record<string, string> = {
  White: '#F7F4EE', Blue: '#8FA9CF', Pink: '#E6C3BE', Beige: '#D6BF9C', Brown: '#6E4128', Green: '#8A9A78', Grey: '#BDB8B1', Navy: '#2C3550', Ruby: '#800102',
}
