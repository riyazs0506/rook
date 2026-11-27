// ─────────────────────────────────────────────────────────────
// ROOK pricing — the single place prices are configured.
// Supplied price list (brief §8). Change values here; ROOK Studio
// can override them at runtime for the demo (stored in this browser).
// ─────────────────────────────────────────────────────────────
import type { Coupon, PricingConfig } from '@/types'

export const PRICING: PricingConfig = {
  currency: 'INR',
  single: 699,
  tiers: [
    { size: 3, price: 1999, label: 'Try Rook' },
    { size: 5, price: 2999, label: 'Monday to Friday' },
    { size: 7, price: 3699, label: 'A shirt for every day' },
    { size: 10, price: 4999, label: 'Two working weeks' },
  ],
  // Delivery charges are demonstration values.
  delivery: [
    { id: 'standard', label: 'Standard delivery', eta: '4–6 working days', fee: 79, freeAbove: 1499 },
    { id: 'express', label: 'Express delivery', eta: '1–2 working days', fee: 149 },
  ],
  taxNote: 'Prices include all taxes',
}

// Demonstration coupons — try ROOKFIRST at checkout.
export const COUPONS: Coupon[] = [
  { code: 'ROOKFIRST', kind: 'percent', value: 10, minSubtotal: 999, description: '10% off your first order over ₹999', active: true },
  { code: 'MAKER100', kind: 'flat', value: 100, minSubtotal: 1999, description: '₹100 off orders over ₹1,999', active: true },
  { code: 'FESTIVE15', kind: 'percent', value: 15, minSubtotal: 2999, description: '15% off orders over ₹2,999', active: false },
]
