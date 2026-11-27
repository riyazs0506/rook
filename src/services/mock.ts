// Simulated workflows. Nothing here talks to a server: each function waits a
// moment so the UI can show loading states, then resolves locally.
export const delay = (ms = 500) => new Promise((r) => setTimeout(r, ms + Math.random() * 200))

export async function mockSignIn(email: string, password: string) {
  await delay(600)
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.')
  if (password.length < 6) throw new Error('Demo passwords need at least 6 characters.')
  return true
}

export async function mockRegister() {
  await delay(700)
  return true
}

export async function mockForgotPassword(email: string) {
  await delay(700)
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.')
  return true
}

export type PaymentOutcome = 'success' | 'failure'

/** Demo payment — never contacts a payment gateway and never asks for card details. */
export async function mockPayment(outcome: PaymentOutcome) {
  await delay(1400)
  if (outcome === 'failure') throw new Error('The demo payment was declined. Nothing was charged — try again or choose another method.')
  return { reference: `demo_pay_${Date.now().toString(36)}` }
}

export const newOrderId = () => `RK-${Math.floor(100000 + Math.random() * 899999)}`
