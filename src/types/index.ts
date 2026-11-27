// Shared types for the ROOK frontend. Everything runs on local sample data and
// browser storage — there is no backend, API or database in this project.

export type Category = 'formal' | 'casual'
export type Tone = 'white' | 'colour' | 'printed'
export type Fit = 'regular' | 'slim'
export type CollarSize = 36 | 38 | 40 | 42 | 44
export type ColourFamily = 'White' | 'Blue' | 'Pink' | 'Beige' | 'Brown' | 'Green' | 'Grey' | 'Navy' | 'Ruby'
export type PatternKind = 'solid' | 'oxford' | 'linen' | 'stripe' | 'check' | 'dot'
export type CollectionSlug = 'formal' | 'casual' | 'printed' | 'white' | 'everyday' | 'new-arrivals'

export interface Fabric {
  kind: PatternKind
  base: string // fabric ground colour (a product colour, not a brand colour)
  accent?: string // stripe / check / dot colour
}

export interface Product {
  id: string
  slug: string
  styleId: string // products sharing a style are colourways of each other
  styleName: string
  colourName: string
  colourFamily: ColourFamily
  category: Category
  tone: Tone
  everyday: boolean
  fabric: Fabric
  material: string
  description: string
  details: string[]
  fits: Fit[]
  sizes: CollarSize[]
  /** Units on hand keyed `${size}-${fit}` */
  stock: Record<string, number>
  /** Optional per-product price override set in ROOK Studio; otherwise the single-shirt price applies */
  price?: number
  bundleEligible: boolean
  isNew?: boolean
  bestseller?: number // rank, lower = better selling (sample data)
  status: 'active' | 'draft'
  createdAt: string
  /** The product can be shown on the procedural GLB shirt model */
  has3D: boolean
  /** Photos uploaded in ROOK Studio (data URLs kept in this browser) */
  photos?: string[]
}

export interface BundleTier {
  size: 3 | 5 | 7 | 10
  price: number
  label: string
}

export interface DeliveryOption {
  id: 'standard' | 'express'
  label: string
  eta: string
  fee: number
  freeAbove?: number
}

export interface Coupon {
  code: string
  kind: 'percent' | 'flat'
  value: number
  minSubtotal: number
  description: string
  active: boolean
}

export interface PricingConfig {
  currency: 'INR'
  single: number
  tiers: BundleTier[]
  delivery: DeliveryOption[]
  taxNote: string
}

export interface BoxShirt {
  productId: string
  size: CollarSize
  fit: Fit
}

export type CartLine =
  | { lineId: string; kind: 'single'; productId: string; size: CollarSize; fit: Fit; qty: number }
  | { lineId: string; kind: 'box'; packSize: BundleTier['size']; shirts: BoxShirt[]; qty: number }

export interface QuoteLine {
  lineId: string
  unitPrice: number
  total: number
  issues: string[]
}

export interface Quote {
  lines: QuoteLine[]
  subtotal: number
  discount: number
  coupon?: string
  delivery: number
  total: number
  shirtCount: number
  valid: boolean
}

export interface Address {
  fullName: string
  phone: string
  email: string
  line1: string
  line2?: string
  city: string
  state: string
  pincode: string
}

export type SavedAddress = Address & { id: string; label: string; isDefault?: boolean }

export type OrderStatus =
  | 'placed'
  | 'payment_failed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod'

export interface Order {
  id: string
  customerId: string
  createdAt: string
  status: OrderStatus
  history: { status: OrderStatus; at: string; note?: string }[]
  lines: CartLine[]
  quote: Quote
  address: Address
  delivery: DeliveryOption['id']
  payment: { method: PaymentMethod; status: 'paid' | 'failed' | 'pending' | 'cod'; reference: string }
  tracking?: { carrier: string; number: string }
  sample?: boolean // pre-loaded sample order (not created in this browser)
}

export interface ProductFilter {
  category?: Category
  tone?: Tone
  collection?: CollectionSlug
}

export interface NotificationPrefs {
  orderEmail: boolean
  paymentEmail: boolean
  shippingEmail: boolean
  push: boolean
  promoEmail: boolean
  promoPush: boolean
  newsletter: boolean
  closetReminders: boolean
}

export interface Customer {
  id: string
  name: string
  email: string
  phone?: string
  city: string
  joinedAt: string
  newsletter: boolean
}

export type NotifCategory = 'orders' | 'payments' | 'shipping' | 'promotions' | 'collections' | 'wishlist' | 'account'

export interface AppNotification {
  id: string
  category: NotifCategory
  title: string
  body: string
  url: string
  read: boolean
  createdAt: string
}

export interface ClosetCollection {
  id: string
  name: string
  productIds: string[]
  createdAt: string
}

export interface SavedBox {
  id: string
  name: string
  packSize: BundleTier['size']
  shirts: BoxShirt[]
  createdAt: string
}

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface WeekPlan {
  id: string
  name: string
  days: Record<Weekday, string | null>
  savedAt: string
}

export interface Review {
  id: string
  name: string
  city: string
  productId: string
  text: string
}
