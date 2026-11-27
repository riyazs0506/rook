import { create } from 'zustand'

export interface Toast {
  id: number
  title: string
  body?: string
  action?: { label: string; to?: string; onClick?: () => void }
}

interface ToastState {
  toasts: Toast[]
  show: (t: Omit<Toast, 'id'>) => void
  dismiss: (id: number) => void
}

let n = 0
export const useToast = create<ToastState>((set) => ({
  toasts: [],
  show: (t) => {
    const id = ++n
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 4200)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}))
