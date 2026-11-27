// SAMPLE DATA for the frontend demonstration. Every figure, customer, order,
// review and notification here is fictional and labelled as sample data in the UI.
import type { AppNotification, CartLine, Customer, Order, OrderStatus, Review } from '@/types'
import { PRICING } from './pricing'
import { PRODUCTS } from './products'

const day = 86400000
const base = Date.UTC(2026, 10, 27, 5, 30)
const ago = (d: number, h = 0) => new Date(base - d * day - h * 3600000).toISOString()

export const SAMPLE_CUSTOMERS: Customer[] = [
  ['Arun Kumar', 'Chennai'], ['Priya Sundaram', 'Coimbatore'], ['Karthik Raja', 'Madurai'], ['Divya Ramesh', 'Tiruchirappalli'],
  ['Vignesh Murali', 'Salem'], ['Sneha Iyer', 'Chennai'], ['Harish Babu', 'Erode'], ['Meena Lakshmi', 'Tirunelveli'],
  ['Saravanan P', 'Vellore'], ['Lakshmi Narayanan', 'Thanjavur'], ['Rahul Menon', 'Coimbatore'], ['Gokul Krishnan', 'Chennai'],
].map(([name, city], i) => ({
  id: `c_${i + 1}`,
  name,
  city,
  email: `${name.split(' ')[0].toLowerCase()}@example.com`,
  phone: `98${String(41230000 + i * 731).padStart(8, '0')}`,
  joinedAt: ago(90 - i * 6),
  newsletter: i % 3 !== 2,
}))

const FLOW: OrderStatus[] = ['placed', 'confirmed', 'processing', 'packed', 'dispatched', 'out_for_delivery', 'delivered']

function lineFor(i: number): { lines: CartLine[]; total: number; shirts: number } {
  if (i % 3 === 1) {
    const qty = 1 + (i % 2)
    return { lines: [{ lineId: `l${i}`, kind: 'single', productId: PRODUCTS[i % 24].id, size: ([38, 40, 42] as const)[i % 3], fit: 'regular', qty }], total: PRICING.single * qty, shirts: qty }
  }
  const tier = PRICING.tiers[i % 4]
  const shirts = Array.from({ length: tier.size }, (_, k) => ({ productId: PRODUCTS[(i * 3 + k) % 20].id, size: ([38, 40, 42, 40] as const)[k % 4], fit: (k % 3 ? 'regular' : 'slim') as 'regular' | 'slim' }))
  return { lines: [{ lineId: `l${i}`, kind: 'box', packSize: tier.size, shirts, qty: 1 }], total: tier.price, shirts: tier.size }
}

const STATUSES: OrderStatus[] = ['delivered', 'delivered', 'dispatched', 'delivered', 'packed', 'confirmed', 'out_for_delivery', 'delivered', 'processing', 'confirmed', 'delivered', 'cancelled', 'delivered', 'dispatched', 'delivered', 'placed', 'delivered', 'packed']

export const SAMPLE_ORDERS: Order[] = STATUSES.map((status, i): Order => {
  const c = SAMPLE_CUSTOMERS[i % SAMPLE_CUSTOMERS.length]
  const { lines, total, shirts } = lineFor(i)
  const created = ago(17 - i * 0.9, i % 5)
  const upto = status === 'cancelled' ? 1 : FLOW.indexOf(status)
  const history: Order['history'] = FLOW.slice(0, upto + 1).map((s, k) => ({ status: s, at: new Date(new Date(created).getTime() + k * 7 * 3600000).toISOString() }))
  if (status === 'cancelled') history.push({ status: 'cancelled', at: ago(2), note: 'Cancelled at customer request · refund issued (sample)' })
  const delivery = total >= 1499 ? 0 : 79
  return {
    id: `RK-${(240117 + i * 37).toString()}`,
    customerId: c.id,
    createdAt: created,
    status,
    history,
    lines,
    quote: { lines: [{ lineId: `l${i}`, unitPrice: total, total, issues: [] }], subtotal: total, discount: 0, delivery, total: total + delivery, shirtCount: shirts, valid: true },
    address: { fullName: c.name, phone: c.phone!, email: c.email, line1: `${12 + i}, Sample Street`, city: c.city, state: 'Tamil Nadu', pincode: `6${String(10001 + i * 377).slice(0, 5)}` },
    delivery: 'standard' as const,
    payment: { method: (['upi', 'card', 'upi', 'netbanking', 'cod'] as const)[i % 5], status: i % 5 === 4 ? 'cod' : 'paid', reference: `demo_pay_${1000 + i}` },
    tracking: ['dispatched', 'out_for_delivery', 'delivered'].includes(status) ? { carrier: 'Demo Courier', number: `DC${700100 + i}` } : undefined,
    sample: true,
  }
}).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

/** Orders shown in the demo customer's own account (sample purchase history). */
export const DEMO_CUSTOMER_ORDERS: Order[] = [
  {
    ...SAMPLE_ORDERS.find((o) => o.status === 'delivered' && o.lines[0].kind === 'box')!,
    id: 'RK-DEMO-1042', customerId: 'demo',
  },
  {
    ...SAMPLE_ORDERS.find((o) => o.status === 'dispatched')!,
    id: 'RK-DEMO-1077', customerId: 'demo',
  },
]

export const SAMPLE_REVIEWS: Review[] = [
  { id: 'r1', name: 'Arun K.', city: 'Chennai', productId: 'p_001', text: 'Bought a box of five for the office week. The collar keeps its shape after washing and the white stays white.' },
  { id: 'r2', name: 'Priya S.', city: 'Coimbatore', productId: 'p_009', text: 'Got the cream linen for my brother. It breathes well in the heat and the ruby label looks lovely.' },
  { id: 'r3', name: 'Karthik R.', city: 'Madurai', productId: 'p_014', text: 'Mixing sizes in one box was the best part — 40 for me, 42 for my father, one price.' },
  { id: 'r4', name: 'Divya R.', city: 'Tiruchirappalli', productId: 'p_006', text: 'Simple checkout and the box itself is beautiful. Feels like a gift even when it isn’t.' },
]

export const SAMPLE_NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', category: 'shipping', title: 'Your ROOK package is on its way', body: 'Order RK-DEMO-1077 left the workshop with Demo Courier.', url: '/account/orders/RK-DEMO-1077', read: false, createdAt: ago(0, 3) },
  { id: 'n2', category: 'collections', title: 'New: Campus Check in forest green', body: 'Fresh gingham for college days — available individually or in a box.', url: '/collections/new-arrivals', read: false, createdAt: ago(1, 2) },
  { id: 'n3', category: 'wishlist', title: 'A saved shirt is running low', body: 'Everyday Oxford · Blush has only a few left in collar 40.', url: '/product/everyday-oxford-blush', read: false, createdAt: ago(2, 5) },
  { id: 'n4', category: 'payments', title: 'Payment received', body: 'Your demo payment for RK-DEMO-1077 was successful.', url: '/account/orders/RK-DEMO-1077', read: true, createdAt: ago(3, 1) },
  { id: 'n5', category: 'orders', title: 'Your ROOK order has been delivered', body: 'RK-DEMO-1042 was delivered. Your shirts are now in My Closet.', url: '/account/orders/RK-DEMO-1042', read: true, createdAt: ago(9, 4) },
  { id: 'n6', category: 'promotions', title: 'Build a box of 10 — ₹499 a shirt', body: 'Two working weeks of shirts at maker’s price.', url: '/rook-box', read: true, createdAt: ago(12) },
  { id: 'n7', category: 'account', title: 'Welcome to ROOK', body: 'Your demo account is ready. Explore My Closet to plan your week.', url: '/my-closet', read: true, createdAt: ago(20) },
]

// Sample analytics for ROOK Studio charts.
export const SAMPLE_MONTHLY = [
  { month: 'Jun', revenue: 182000, orders: 71 },
  { month: 'Jul', revenue: 214500, orders: 83 },
  { month: 'Aug', revenue: 239900, orders: 92 },
  { month: 'Sep', revenue: 268300, orders: 101 },
  { month: 'Oct', revenue: 341200, orders: 128 },
  { month: 'Nov', revenue: 398700, orders: 149 },
]
export const SAMPLE_PACK_MIX = [
  { name: 'Single shirt', value: 22 },
  { name: 'Box of 3', value: 19 },
  { name: 'Box of 5', value: 31 },
  { name: 'Box of 7', value: 16 },
  { name: 'Box of 10', value: 12 },
]
export const SAMPLE_TRAFFIC = [
  { day: 'Mon', visits: 1240, carts: 210 }, { day: 'Tue', visits: 1380, carts: 236 }, { day: 'Wed', visits: 1310, carts: 221 },
  { day: 'Thu', visits: 1495, carts: 262 }, { day: 'Fri', visits: 1720, carts: 301 }, { day: 'Sat', visits: 2140, carts: 388 }, { day: 'Sun', visits: 1980, carts: 352 },
]
export const SAMPLE_SUBSCRIBERS = SAMPLE_CUSTOMERS.filter((c) => c.newsletter).map((c) => ({ email: c.email, name: c.name, since: c.joinedAt }))
