import { useState, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSeo } from '@/hooks/useSeo'
import { Button, Container, Icon, Notice, Spinner } from '@/components/common/ui'
import { Lockup } from '@/components/brand/Logo'
import { DEMO_ACCOUNT, DEMO_ADDRESS, useAuth } from '@/store/auth'
import { mockForgotPassword, mockRegister, mockSignIn } from '@/services/mock'
import { notify } from '@/services/notify'
import { cx } from '@/utils/format'

const input = 'h-12 w-full rounded-xl bg-linen px-4 text-[16px] text-espresso placeholder:text-espresso/40 outline-none ring-1 ring-transparent transition focus:bg-cream focus:ring-ruby aria-[invalid=true]:ring-ruby/60'

function Field({ label, error, children, hint }: { label: string; error?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold">{label}{hint}</span>
      {children}
      {error && <span className="mt-1.5 block text-[12.5px] font-semibold text-ruby" role="alert">{error}</span>}
    </label>
  )
}

function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <Container className="grid min-h-[70vh] items-center gap-10 py-10 lg:grid-cols-2 lg:py-16">
      <div className="relative hidden h-full min-h-[520px] overflow-hidden rounded-[28px] bg-ruby p-10 text-cream lg:flex lg:flex-col lg:justify-between">
        <Lockup tone="cream" className="h-auto w-48" />
        <img src="/images/folded-shirt.jpg" alt="" className="absolute -bottom-10 -right-16 w-[80%] rotate-[-6deg] rounded-3xl opacity-90 shadow-[var(--shadow-lift)]" />
        <div className="relative max-w-xs">
          <p className="text-3xl font-semibold leading-tight">A shirt for every day.</p>
          <p className="tamil mt-2 text-lg text-cream/85" lang="ta">ஒவ்வொரு நாளுக்கும் ஒரு சட்டை</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-[32px] font-semibold text-ruby sm:text-4xl">{title}</h1>
        <p className="mt-2 text-[15px] text-espresso/70">{intro}</p>
        <Notice className="mt-5">Demo mode: sign-in is simulated. No account is created on a server and passwords are never stored — everything stays in this browser.</Notice>
        <div className="mt-6">{children}</div>
      </div>
    </Container>
  )
}

const loginSchema = z.object({ email: z.string().trim().email('Enter a valid email'), password: z.string().min(6, 'At least 6 characters') })

export function Login() {
  useSeo({ title: 'Sign in', noindex: true })
  const { user, signIn, addresses, saveAddress } = useAuth()
  const [sp] = useSearchParams()
  const next = sp.get('next') || '/account'
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) })
  if (user) return <Navigate to={next} replace />

  const useDemo = () => {
    signIn({ ...DEMO_ACCOUNT, joinedAt: '2026-09-14T10:00:00.000Z' })
    if (!addresses.length) saveAddress(DEMO_ADDRESS)
    // <Navigate> below sends the visitor on to `next` once signed in.
  }

  return (
    <AuthShell title="Welcome back" intro="Sign in to track orders, plan your week in My Closet and keep your saved boxes.">
      <Button size="lg" className="w-full" onClick={useDemo}><Icon.sparkle className="size-4" /> Use the demo account</Button>
      <div className="my-6 flex items-center gap-3 text-[12px] text-espresso/50"><span className="h-px flex-1 bg-espresso/15" />or sign in with any email<span className="h-px flex-1 bg-espresso/15" /></div>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          setBusy(true)
          setErr('')
          try {
            await mockSignIn(v.email, v.password)
            signIn({ name: v.email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), email: v.email, phone: '' })
          } catch (e) {
            setErr((e as Error).message)
          } finally {
            setBusy(false)
          }
        })}
      >
        <Field label="Email" error={errors.email?.message}><input className={input} type="email" autoComplete="email" inputMode="email" aria-invalid={!!errors.email} {...register('email')} /></Field>
        <Field label="Password" error={errors.password?.message} hint={<Link to="/account/forgot-password" className="text-[12.5px] text-ruby underline-offset-4 hover:underline">Forgot password?</Link>}>
          <input className={input} type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...register('password')} />
        </Field>
        {err && <p className="text-[13px] font-semibold text-ruby" role="alert">{err}</p>}
        <Button type="submit" size="lg" variant="secondary" className="w-full" disabled={busy}>{busy ? <><Spinner /> Signing in…</> : 'Sign in'}</Button>
      </form>
      <p className="mt-6 text-center text-[14px] text-espresso/70">New to ROOK? <Link to={`/account/register${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-ruby underline-offset-4 hover:underline">Create an account</Link></p>
    </AuthShell>
  )
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name'),
    email: z.string().trim().email('Enter a valid email'),
    phone: z.string().trim().regex(/^([6-9]\d{9})?$/, 'Enter a 10-digit mobile number or leave blank'),
    password: z.string().min(8, 'At least 8 characters'),
    confirm: z.string(),
    marketing: z.boolean(),
    terms: z.literal(true, { message: 'Please accept the terms to continue' }),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords don’t match' })

export function Register() {
  useSeo({ title: 'Create account', noindex: true })
  const { user, signIn, setPrefs } = useAuth()
  const [sp] = useSearchParams()
  const [busy, setBusy] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { marketing: false } as never })
  if (user) return <Navigate to={sp.get('next') || '/account'} replace />
  return (
    <AuthShell title="Create your account" intro="Save addresses, follow your orders and build your digital closet.">
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          setBusy(true)
          await mockRegister()
          signIn({ name: v.name, email: v.email, phone: v.phone })
          setPrefs({ newsletter: v.marketing, promoEmail: v.marketing })
          notify('welcome', { title: 'Welcome to ROOK', body: 'Your demo account is ready. Explore My Closet to plan your week.', url: '/my-closet' })
        })}
      >
        <Field label="Full name" error={errors.name?.message}><input className={input} autoComplete="name" aria-invalid={!!errors.name} {...register('name')} /></Field>
        <Field label="Email" error={errors.email?.message}><input className={input} type="email" inputMode="email" autoComplete="email" aria-invalid={!!errors.email} {...register('email')} /></Field>
        <Field label="Mobile (optional)" error={errors.phone?.message}><input className={input} type="tel" inputMode="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register('phone')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password?.message}><input className={input} type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register('password')} /></Field>
          <Field label="Confirm password" error={errors.confirm?.message}><input className={input} type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...register('confirm')} /></Field>
        </div>
        <label className="flex items-start gap-3 text-[13.5px]"><input type="checkbox" className="mt-0.5 size-4 accent-[#800102]" {...register('marketing')} /> Send me new collections and offers (optional, demo)</label>
        <label className="flex items-start gap-3 text-[13.5px]"><input type="checkbox" className="mt-0.5 size-4 accent-[#800102]" {...register('terms')} /> <span>I agree to the <Link to="/terms" className="font-semibold text-ruby underline">terms</Link> and <Link to="/privacy-policy" className="font-semibold text-ruby underline">privacy policy</Link></span></label>
        {errors.terms && <p className="text-[12.5px] font-semibold text-ruby" role="alert">{errors.terms.message}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? <><Spinner /> Creating…</> : 'Create demo account'}</Button>
      </form>
      <p className="mt-6 text-center text-[14px] text-espresso/70">Already have an account? <Link to="/account/login" className="font-semibold text-ruby underline-offset-4 hover:underline">Sign in</Link></p>
    </AuthShell>
  )
}

export function ForgotPassword() {
  useSeo({ title: 'Forgot password', noindex: true })
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [err, setErr] = useState('')
  return (
    <AuthShell title="Reset your password" intro="Enter the email you signed up with and we’ll show you the reset email we would send.">
      {state === 'sent' ? (
        <div className="rounded-2xl bg-linen p-6">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-ruby"><Icon.mail className="size-5" /> Check your inbox</p>
          <p className="mt-2 text-[14px] text-espresso/75">In the live store, a reset link would go to <strong>{email}</strong>. This demo doesn’t send email — you can see the template instead.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/account/email-previews?t=password_reset" className="inline-flex h-11 items-center rounded-full bg-ruby px-5 text-[14px] font-semibold text-cream">Preview the reset email</Link>
            <Link to="/account/login" className="inline-flex h-11 items-center rounded-full px-5 text-[14px] font-semibold text-ruby ring-1 ring-ruby/35">Back to sign in</Link>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            setState('busy')
            setErr('')
            try {
              await mockForgotPassword(email)
              setState('sent')
            } catch (x) {
              setErr((x as Error).message)
              setState('idle')
            }
          }}
        >
          <Field label="Email" error={err}><input className={cx(input)} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!err} /></Field>
          <Button type="submit" size="lg" className="w-full" disabled={state === 'busy'}>{state === 'busy' ? <><Spinner /> Sending…</> : 'Send reset link'}</Button>
          <p className="text-center text-[14px]"><Link to="/account/login" className="font-semibold text-ruby">Back to sign in</Link></p>
        </form>
      )}
    </AuthShell>
  )
}
