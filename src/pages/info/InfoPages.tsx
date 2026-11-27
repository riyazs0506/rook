import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { usePricing } from '@/hooks/useCatalog'
import { Lockup } from '@/components/brand/Logo'
import { Button, ButtonLink, Container, Eyebrow, Notice } from '@/components/common/ui'
import { useStudio } from '@/store/studio'
import { useToast } from '@/store/toast'
import { money, perShirt } from '@/utils/format'
import { useSeo } from '@/hooks/useSeo'

function Page({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: ReactNode; children: ReactNode }) {
  useSeo({ title })
  return (
    <Container className="max-w-3xl pb-24 pt-8 lg:pt-14">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-3 text-[34px] font-semibold leading-[1.05] text-ruby sm:text-5xl">{title}</h1>
      {intro && <p className="mt-4 text-[16px] leading-relaxed text-espresso/75">{intro}</p>}
      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-espresso/85 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-espresso">{children}</div>
    </Container>
  )
}

function Draft() {
  return <Notice>Draft for review — this policy must be confirmed by Rook (and legal counsel) before launch. </Notice>
}

export function OurStory() {
  return (
    <>
      <section className="relative overflow-hidden bg-ruby text-cream">
        <Container className="flex flex-col items-center py-20 text-center lg:py-28">
          <Lockup tone="cream" className="h-auto w-[min(70vw,360px)]" />
          <p className="mt-10 text-2xl font-semibold sm:text-3xl">A shirt for every day.</p>
          <p className="tamil mt-2 text-xl text-cream/85" lang="ta">ஒவ்வொரு நாளுக்கும் ஒரு சட்டை</p>
        </Container>
      </section>
      <Page eyebrow="Our story" title="Straight from the maker, at maker’s price.">
        <p>ROOK makes formal and casual shirts for college and office, sold one at a time or in Rook Boxes of 3, 5, 7 and 10 — straight from the manufacturer to you. No middlemen, so the price stays low.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <img src="/images/neck-label-light.jpg" alt="Ruby woven ROOK neck label" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
          <img src="/images/bundle-box.jpg" alt="The ruby Rook Box" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
        </div>
        <div>
          <h2>One mark, two languages</h2>
          <p>The first letter of our name is the Tamil ரூ, crowned with the rook’s battlement, followed by “ook” in a carved serif. Stack the shirts, put the crown on top: that is the tower — and every pack is a rook.</p>
        </div>
        <div>
          <h2>What we stand for</h2>
          <ul className="space-y-2">
            <li><strong>Direct maker pricing.</strong> We make the shirts and sell them ourselves.</li>
            <li><strong>Everyday essentials.</strong> White, colour and printed shirts for every day of the week.</li>
            <li><strong>Quality and comfort.</strong> Breathable cottons and linens, a woven label and the crown on the chest.</li>
            <li><strong>Flexible combinations.</strong> Formal and casual, sizes and fits — mixed in one box.</li>
            <li><strong>Simple shopping.</strong> Clear prices, an easy cart and a quick checkout.</li>
          </ul>
        </div>
        <p className="text-[14px] text-espresso/60">Designed and made in Tamilnadu.</p>
        <div className="flex flex-col gap-3 pt-4 xs:flex-row">
          <ButtonLink to="/shop">Shop shirts</ButtonLink>
          <ButtonLink to="/rook-box" variant="secondary">Build a Rook Box</ButtonLink>
        </div>
      </Page>
    </>
  )
}

export function Faq() {
  const { data: p } = usePricing()
  const qa: [string, ReactNode][] = [
    ['Can I buy just one shirt?', <>Yes. Every shirt is sold individually{p ? ` at ${money(p.single)}` : ''}, in any available collar size and fit.</>],
    [
      'How does a Rook Box work?',
      <>
        Choose a pack of 3, 5, 7 or 10, then add shirts one by one. You can mix formal and casual, white, colour and printed — and give every shirt its own collar size and fit.
        {p && (
          <span className="mt-3 block tabular">
            {p.tiers.map((t) => `${t.size} shirts ${money(t.price)} (${money(perShirt(t.price, t.size))} each)`).join(' · ')}
          </span>
        )}
      </>,
    ],
    ['Can I have single shirts and boxes in the same order?', 'Yes. Single shirts and boxes sit together in one bag and check out together.'],
    ['Which sizes do you make?', <>Collar sizes 36, 38, 40, 42 and 44. Most shirts come in Regular and Slim fit — see the <Link className="font-semibold text-ruby underline" to="/product/everyday-oxford-white#size-guide">size guide</Link> on any shirt.</>],
    ['Can every shirt go in a box?', 'Most can. A few shirts are sold individually only — they are marked on the product page.'],
    ['How should I wash my Rook shirts?', 'Cold wash only, do not bleach, lay flat to dry, do not tumble dry, and iron at low heat.'],
    ['Where are Rook shirts made?', 'Designed and made in Tamilnadu.'],
  ]
  return (
    <Page eyebrow="Help" title="Questions, answered.">
      <div className="divide-y divide-espresso/10 border-y border-espresso/10">
        {qa.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-espresso">
              {q}
              <span className="text-xl text-ruby transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <div className="mt-3 text-espresso/80">{a}</div>
          </details>
        ))}
      </div>
      <p>Still need help? <Link to="/contact" className="font-semibold text-ruby underline">Contact us</Link>.</p>
    </Page>
  )
}

export function Contact() {
  const supportEmail = useStudio((s) => s.settings.supportEmail)
  const toast = useToast((s) => s.show)
  const [sent, setSent] = useState(false)
  const [f, setF] = useState({ name: '', email: '', topic: 'Sizing', message: '' })
  const [err, setErr] = useState('')
  const inp = 'h-12 w-full rounded-xl bg-linen px-4 text-[16px] outline-none ring-1 ring-transparent focus:bg-cream focus:ring-ruby'
  return (
    <Page eyebrow="Contact" title="Talk to the maker." intro="Questions about sizing, an order, or a bulk order for your college or office — we read every message.">
      <dl className="grid gap-6 rounded-2xl bg-linen p-6 sm:grid-cols-2">
        <div><dt className="label-caps text-ruby">Email</dt><dd className="mt-2">{supportEmail}</dd></div>
        <div><dt className="label-caps text-ruby">Hours</dt><dd className="mt-2">Monday – Saturday, 10am – 6pm IST</dd></div>
      </dl>
      {sent ? (
        <Notice>Thanks, {f.name.split(' ')[0]} — your message is saved in this demo. No message was actually sent.</Notice>
      ) : (
        <form
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (f.name.trim().length < 2) return setErr('Enter your name.')
            if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email.')
            if (f.message.trim().length < 10) return setErr('Write a short message (at least 10 characters).')
            setErr('')
            setSent(true)
            toast({ title: 'Message saved (demo)', body: 'Nothing was sent.' })
          }}
        >
          <label className="block text-[13px] font-semibold">Name<input className={`${inp} mt-1.5`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
          <label className="block text-[13px] font-semibold">Email<input className={`${inp} mt-1.5`} type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
          <label className="block text-[13px] font-semibold sm:col-span-2">Topic
            <select className={`${inp} mt-1.5`} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{['Sizing', 'An order', 'Rook Box', 'Bulk order', 'Something else'].map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="block text-[13px] font-semibold sm:col-span-2">Message<textarea rows={5} className="mt-1.5 w-full rounded-xl bg-linen p-4 text-[16px] outline-none ring-1 ring-transparent focus:bg-cream focus:ring-ruby" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></label>
          {err && <p className="text-[13px] font-semibold text-ruby sm:col-span-2" role="alert">{err}</p>}
          <Button type="submit" size="lg" className="sm:col-span-2 sm:justify-self-start">Send message (demo)</Button>
        </form>
      )}
    </Page>
  )
}

export function ShippingPolicy() {
  return (
    <Page eyebrow="Policy" title="Shipping policy">
      <Draft />
      <div><h2>Where we ship</h2><p>Across India, to any serviceable PIN code. Serviceability is checked at checkout.</p></div>
      <div><h2>Dispatch</h2><p>Orders are packed by the maker and dispatched after payment is confirmed. You’ll receive email and app updates when your order is packed, dispatched, out for delivery and delivered.</p></div>
      <div><h2>Charges</h2><p>Any shipping charge is shown in your order summary before you pay.</p></div>
    </Page>
  )
}

export function ReturnPolicy() {
  return (
    <Page eyebrow="Policy" title="Returns & exchanges">
      <Draft />
      <div><h2>Wrong size?</h2><p>Request an exchange from your account’s order page. Shirts must be unworn, unwashed and with tags and neck labels intact.</p></div>
      <div><h2>Rook Boxes</h2><p>Individual shirts in a box can be exchanged for another size of the same shirt. Return windows and refund timelines will be confirmed here before launch.</p></div>
    </Page>
  )
}

export function PrivacyPolicy() {
  return (
    <Page eyebrow="Policy" title="Privacy policy">
      <Draft />
      <div><h2>What we collect</h2><p>The details you give us to deliver an order (name, phone, email, address), your order history, and — only if you choose — your closet, saved boxes and notification preferences.</p></div>
      <div><h2>What we never do</h2><p>We never store your card details; payments are handled by our payment provider. We don’t sell your data. Your digital closet is private to you.</p></div>
      <div><h2>Marketing</h2><p>Offers and newsletters are sent only with your consent, and every message has an unsubscribe link. Order and account messages are separate from marketing.</p></div>
    </Page>
  )
}

export function Terms() {
  return (
    <Page eyebrow="Policy" title="Terms of use">
      <Draft />
      <div><h2>Prices</h2><p>Prices are in Indian Rupees and include all taxes. The price charged is the one confirmed by our servers at checkout.</p></div>
      <div><h2>Orders</h2><p>An order is confirmed only after payment is verified. We’ll tell you straight away if anything in your order becomes unavailable.</p></div>
    </Page>
  )
}
