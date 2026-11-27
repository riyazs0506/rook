// Email template PREVIEWS. These render branded HTML + plain-text versions for
// display only — nothing is ever sent, and no SMTP or email API is connected.
import type { Order, Product } from '@/types'

export type TemplateKey =
  | 'welcome' | 'registration' | 'order_confirmation' | 'payment_success' | 'order_processing'
  | 'order_dispatched' | 'order_delivered' | 'order_cancelled' | 'password_reset' | 'new_collection'

export interface EmailPreview {
  key: TemplateKey
  name: string
  subject: string
  preheader: string
  html: string
  text: string
}

export interface EmailData {
  name: string
  order?: Order
  products?: Product[]
  storeUrl: string
  supportEmail: string
}

const C = { ruby: '#800102', cream: '#FDE7D2', linen: '#F4E2D4', cocoa: '#5E2C16', espresso: '#3A1407' }
const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

function shell(d: EmailData, preheader: string, body: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">
<title>ROOK</title>
<style>
body{margin:0;background:${C.linen};font-family:Montserrat,'Segoe UI',Helvetica,Arial,sans-serif;color:${C.espresso}}
a{color:${C.ruby}}
.wrap{width:100%;background:${C.linen};padding:24px 0}
.card{max-width:600px;margin:0 auto;background:#FFF8F2;border-radius:16px;overflow:hidden}
.pad{padding:32px}
.btn{display:inline-block;background:${C.ruby};color:${C.cream}!important;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px;font-size:15px}
.muted{color:${C.cocoa};font-size:13px;line-height:1.6}
h1{font-size:26px;line-height:1.2;margin:0 0 12px;color:${C.ruby}}
p{font-size:15px;line-height:1.65;margin:0 0 14px}
table.items{width:100%;border-collapse:collapse;font-size:14px}
table.items td{padding:10px 0;border-bottom:1px solid #EAD6C4;vertical-align:top}
@media (max-width:620px){.pad{padding:22px}h1{font-size:22px}}
</style></head><body>
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<div class="wrap"><div class="card">
<div style="background:${C.ruby};padding:26px 32px;text-align:center"><img src="${d.storeUrl}/images/rook-lockup-cream.svg" alt="ROOK Heritage Wear" width="150" style="display:inline-block;max-width:150px"></div>
<div class="pad">${body}</div>
<div style="background:${C.linen};padding:22px 32px" class="muted">
<p style="margin:0 0 6px;font-weight:700;color:${C.ruby}">A shirt for every day.</p>
<p class="muted" style="margin:0">Straight from the maker, at maker’s price · Designed and made in Tamilnadu<br>Questions? Write to <a href="mailto:${d.supportEmail}">${d.supportEmail}</a></p>
<p class="muted" style="margin:10px 0 0;font-size:11px">This is a template preview from the ROOK frontend demonstration. No email was sent.</p>
</div></div></div></body></html>`
}

function itemsTable(o: Order, products: Product[]) {
  const byId = new Map(products.map((p) => [p.id, p]))
  const rows = o.lines.map((l) => {
    if (l.kind === 'single') {
      const p = byId.get(l.productId)
      return `<tr><td><strong>${esc(p ? `${p.styleName} · ${p.colourName}` : 'Shirt')}</strong><br><span class="muted">Individual · Collar ${l.size} · ${l.fit} fit · Qty ${l.qty}</span></td><td style="text-align:right">${inr(o.quote.lines.find((q) => q.lineId === l.lineId)?.total ?? 0)}</td></tr>`
    }
    const shirts = l.shirts.map((s, i) => { const p = byId.get(s.productId); return `${i + 1}. ${esc(p ? `${p.styleName} ${p.colourName}` : 'Shirt')} — ${s.size} · ${s.fit}` }).join('<br>')
    return `<tr><td><strong>Rook Box of ${l.packSize}</strong>${l.qty > 1 ? ` × ${l.qty}` : ''}<br><span class="muted">${shirts}</span></td><td style="text-align:right">${inr(o.quote.lines.find((q) => q.lineId === l.lineId)?.total ?? 0)}</td></tr>`
  }).join('')
  const q = o.quote
  return `<table class="items" role="presentation">${rows}
<tr><td class="muted">Subtotal</td><td style="text-align:right">${inr(q.subtotal)}</td></tr>
${q.discount ? `<tr><td class="muted">Discount${q.coupon ? ` (${q.coupon})` : ''}</td><td style="text-align:right">−${inr(q.discount)}</td></tr>` : ''}
<tr><td class="muted">Delivery</td><td style="text-align:right">${q.delivery ? inr(q.delivery) : 'Free'}</td></tr>
<tr><td><strong>Total (incl. taxes)</strong></td><td style="text-align:right;font-size:18px;color:${C.ruby}"><strong>${inr(q.total)}</strong></td></tr></table>`
}

function addressBlock(o: Order) {
  const a = o.address
  return `<p class="muted" style="margin-top:18px"><strong style="color:${C.espresso}">Delivering to</strong><br>${esc(a.fullName)}<br>${esc(a.line1)}${a.line2 ? ', ' + esc(a.line2) : ''}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pincode)}</p>`
}

export const TEMPLATE_LIST: { key: TemplateKey; name: string; group: 'Account' | 'Orders' | 'Payments' | 'Marketing' }[] = [
  { key: 'welcome', name: 'Welcome email', group: 'Account' },
  { key: 'registration', name: 'Registration confirmation', group: 'Account' },
  { key: 'password_reset', name: 'Password reset', group: 'Account' },
  { key: 'order_confirmation', name: 'Order confirmation', group: 'Orders' },
  { key: 'payment_success', name: 'Payment success', group: 'Payments' },
  { key: 'order_processing', name: 'Order processing', group: 'Orders' },
  { key: 'order_dispatched', name: 'Order dispatched', group: 'Orders' },
  { key: 'order_delivered', name: 'Order delivered', group: 'Orders' },
  { key: 'order_cancelled', name: 'Order cancelled', group: 'Orders' },
  { key: 'new_collection', name: 'New collection announcement', group: 'Marketing' },
]

export function renderEmail(key: TemplateKey, d: EmailData): EmailPreview {
  const first = d.name.split(' ')[0]
  const o = d.order
  const products = d.products ?? []
  const track = o ? `${d.storeUrl}/account/orders/${o.id}` : d.storeUrl
  const name = TEMPLATE_LIST.find((t) => t.key === key)!.name
  const make = (subject: string, preheader: string, body: string, text: string): EmailPreview => ({ key, name, subject, preheader, html: shell(d, preheader, body), text: `${text}\n\n—\nROOK Heritage Wear · A shirt for every day.\nStraight from the maker, at maker's price.\nSupport: ${d.supportEmail}\n(Template preview — no email was sent.)` })

  switch (key) {
    case 'welcome':
      return make('Welcome to ROOK', 'A shirt for every day — straight from the maker.',
        `<h1>Welcome to ROOK, ${esc(first)}.</h1><p>We make formal and casual shirts for college and office — and sell them to you directly, at maker’s price.</p><p>Buy one shirt, or build a Rook Box of 3, 5, 7 or 10 and mix every colour, size and fit you need.</p><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/rook-box">Build your first box</a></p><p class="muted">Tip: everything you buy lands in My Closet, where you can plan a shirt for every day of the week.</p>`,
        `Welcome to ROOK, ${first}.\n\nWe make formal and casual shirts for college and office — sold to you directly, at maker's price.\nBuild your first box: ${d.storeUrl}/rook-box`)
    case 'registration':
      return make('Confirm your ROOK account', 'One tap to confirm your email.',
        `<h1>Confirm your email</h1><p>Hi ${esc(first)}, tap below to confirm this is your email address and finish creating your ROOK account.</p><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/account">Confirm my email</a></p><p class="muted">If you didn’t create an account, you can ignore this email.</p>`,
        `Hi ${first}, confirm your email to finish creating your ROOK account:\n${d.storeUrl}/account\n\nIf you didn't create an account, ignore this email.`)
    case 'password_reset':
      return make('Reset your ROOK password', 'This link expires in 30 minutes.',
        `<h1>Reset your password</h1><p>We received a request to reset the password for your ROOK account.</p><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/account/reset">Choose a new password</a></p><p class="muted">This link expires in 30 minutes. If you didn’t ask for this, your password stays the same.</p>`,
        `Reset your ROOK password: ${d.storeUrl}/account/reset\nThe link expires in 30 minutes. If you didn't ask for this, ignore this email.`)
    case 'order_confirmation':
      return make('Your ROOK order is confirmed!', `Order ${o?.id} · ${o ? inr(o.quote.total) : ''}`,
        `<h1>Thank you, ${esc(first)}.</h1><p>Your order <strong>${o?.id}</strong> is confirmed${o ? ` — placed ${new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}.</p>${o ? itemsTable(o, products) + addressBlock(o) : ''}<p style="margin:24px 0"><a class="btn" href="${track}">Track your order</a></p><p class="muted">Estimated delivery: 4–6 working days.</p>`,
        `Thank you, ${first}. Your order ${o?.id} is confirmed.\nTotal: ${o ? inr(o.quote.total) : ''}\nTrack: ${track}`)
    case 'payment_success':
      return make('Payment received — thank you', `${o ? inr(o.quote.total) : ''} for order ${o?.id}`,
        `<h1>Payment received</h1><p>Your payment of <strong>${o ? inr(o.quote.total) : ''}</strong> for order <strong>${o?.id}</strong> was successful.</p><p class="muted">Reference: ${o?.payment.reference ?? '—'}</p><p style="margin:24px 0"><a class="btn" href="${track}">View order</a></p>`,
        `Payment of ${o ? inr(o.quote.total) : ''} for order ${o?.id} was successful.\nReference: ${o?.payment.reference ?? '-'}\nView: ${track}`)
    case 'order_processing':
      return make('We’re preparing your ROOK order', `Order ${o?.id} is being packed by the maker.`,
        `<h1>Your shirts are being prepared</h1><p>The workshop has started on order <strong>${o?.id}</strong>. Each shirt is checked, folded and banded before it goes in the ruby box.</p><p style="margin:24px 0"><a class="btn" href="${track}">Track your order</a></p>`,
        `Order ${o?.id} is being prepared by the maker.\nTrack: ${track}`)
    case 'order_dispatched':
      return make('Your ROOK package is on its way', `Tracking ${o?.tracking?.number ?? ''}`,
        `<h1>On its way</h1><p>Order <strong>${o?.id}</strong> has left the workshop.</p><p class="muted">Carrier: ${o?.tracking?.carrier ?? 'Demo Courier'} · Tracking number: ${o?.tracking?.number ?? 'DC700123'}</p><p style="margin:24px 0"><a class="btn" href="${track}">Track shipment</a></p>`,
        `Order ${o?.id} is on its way.\nCarrier: ${o?.tracking?.carrier ?? 'Demo Courier'} · ${o?.tracking?.number ?? 'DC700123'}\nTrack: ${track}`)
    case 'order_delivered':
      return make('Your ROOK order has been delivered', 'Your shirts are now in My Closet.',
        `<h1>Delivered</h1><p>Order <strong>${o?.id}</strong> has been delivered. We hope every shirt fits just right.</p><p>Your shirts are now in <strong>My Closet</strong> — plan your week or reorder a favourite in one tap.</p><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/my-closet">Open My Closet</a></p>`,
        `Order ${o?.id} has been delivered.\nOpen My Closet: ${d.storeUrl}/my-closet`)
    case 'order_cancelled':
      return make('Your ROOK order was cancelled', `Order ${o?.id} · refund details inside`,
        `<h1>Order cancelled</h1><p>Order <strong>${o?.id}</strong> has been cancelled. If you paid online, the refund of <strong>${o ? inr(o.quote.total) : ''}</strong> goes back to your original payment method within 5–7 working days.</p><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/shop">Keep shopping</a></p>`,
        `Order ${o?.id} was cancelled. Any online payment is refunded to the original method within 5–7 working days.`)
    case 'new_collection': {
      const picks = products.slice(0, 3)
      return make('New at ROOK: Campus Check', 'Forest and ruby gingham for college days.',
        `<h1>Just made: Campus Check</h1><p>Small gingham checks in forest green and ruby — easy for college, neat enough for the office.</p><table role="presentation" width="100%" style="margin:18px 0"><tr>${picks.map((p) => `<td style="padding:4px;text-align:center;font-size:13px"><div style="background:${p.fabric.base};height:90px;border-radius:12px;margin-bottom:6px"></div>${esc(p.colourName)}</td>`).join('')}</tr></table><p style="margin:24px 0"><a class="btn" href="${d.storeUrl}/collections/new-arrivals">See the collection</a></p><p class="muted">You’re receiving this because you subscribed to ROOK news. <a href="${d.storeUrl}/account/notifications">Unsubscribe</a></p>`,
        `Just made: Campus Check — forest and ruby gingham.\nSee the collection: ${d.storeUrl}/collections/new-arrivals\nUnsubscribe: ${d.storeUrl}/account/notifications`)
    }
  }
}
