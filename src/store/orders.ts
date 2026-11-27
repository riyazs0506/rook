// All orders for the demo: pre-loaded sample orders (for ROOK Studio and the
// demo account) plus demo orders placed in this browser. Nothing leaves the device.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Order, OrderStatus } from '@/types'
import { DEMO_CUSTOMER_ORDERS, SAMPLE_ORDERS } from '@/data/samples'
import { localJSON } from '@/services/storage'

interface OrdersState {
  orders: Order[]
  idempotency: Record<string, string>
  add: (o: Order, key: string) => void
  setStatus: (id: string, status: OrderStatus, note?: string) => void
}

export const useOrders = create<OrdersState>()(
  persist(
    (set) => ({
      orders: [...DEMO_CUSTOMER_ORDERS, ...SAMPLE_ORDERS],
      idempotency: {},
      add: (o, key) => set((s) => ({ orders: [o, ...s.orders], idempotency: { ...s.idempotency, [key]: o.id } })),
      setStatus: (id, status, note) =>
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  history: [...o.history, { status, at: new Date().toISOString(), note }],
                  tracking: o.tracking ?? (['dispatched', 'out_for_delivery', 'delivered'].includes(status) ? { carrier: 'Demo Courier', number: `DC${Math.floor(700000 + Math.random() * 99999)}` } : undefined),
                }
              : o,
          ),
        })),
    }),
    { name: 'rook-orders', version: 1, storage: localJSON },
  ),
)
