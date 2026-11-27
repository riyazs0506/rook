// Local notification demo. Creates in-app notifications in this browser and,
// if the visitor allowed it, shows an on-device preview. No email or Web Push
// message is ever sent — those need a server and are outside this project.
import type { NotifCategory } from '@/types'
import { useNotifications } from '@/store/notifications'
import { useAuth } from '@/store/auth'
import { useStudio } from '@/store/studio'

export type EventKey =
  | 'welcome' | 'order_confirmed' | 'payment_success' | 'payment_failed' | 'order_processing'
  | 'order_dispatched' | 'out_for_delivery' | 'order_delivered' | 'order_cancelled' | 'new_collection' | 'wishlist_low_stock'

const CATEGORY: Record<EventKey, NotifCategory> = {
  welcome: 'account', order_confirmed: 'orders', payment_success: 'payments', payment_failed: 'payments', order_processing: 'orders',
  order_dispatched: 'shipping', out_for_delivery: 'shipping', order_delivered: 'orders', order_cancelled: 'orders', new_collection: 'collections', wishlist_low_stock: 'wishlist',
}

export function pushSupported() {
  return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
}

export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!pushSupported()) return 'unsupported'
  return Notification.requestPermission()
}

export async function showDevicePreview(title: string, body: string, url: string) {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/badge-72.png', data: { url }, tag: url })
    else new Notification(title, { body, icon: '/icons/icon-192.png' })
    return true
  } catch {
    return false
  }
}

export function notify(event: EventKey, n: { title: string; body: string; url: string }) {
  const rule = useStudio.getState().rules.find((r) => r.key === event)
  if (rule && !rule.inApp && !rule.required) return
  useNotifications.getState().push({ category: CATEGORY[event], ...n })
  const prefs = useAuth.getState().prefs
  const promo = event === 'new_collection'
  if ((rule?.push ?? true) && prefs.push && (!promo || prefs.promoPush)) void showDevicePreview(n.title, n.body, n.url)
}
