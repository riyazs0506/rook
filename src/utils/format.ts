const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const money = (n: number) => inr.format(n)

/** Displayed per-shirt equivalent, derived from the pack price (brief §10: ₹2,999 / 5 → ₹599). */
export const perShirt = (packPrice: number, count: number) => Math.floor(packPrice / count)

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const fitLabel = (f: string) => (f === 'slim' ? 'Slim fit' : 'Regular fit')

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export const dateLong = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
export const dateTime = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export const STATUS_LABEL: Record<string, string> = {
  placed: 'Order placed', payment_failed: 'Payment failed', confirmed: 'Confirmed', processing: 'Processing', packed: 'Packed',
  dispatched: 'Dispatched', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
}
