import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Icon } from '@/components/common/ui'
import { useProducts, usePriceOf } from '@/hooks/useCatalog'
import { searchProducts } from '@/services/catalog'
import { COLLECTIONS } from '@/data/collections'
import { FoldedShirt } from '@/components/products/ShirtArt'
import { money } from '@/utils/format'

export const useSearch = create<{ open: boolean; set: (o: boolean) => void }>((set) => ({ open: false, set: (open) => set({ open }) }))

const SUGGESTIONS = ['white oxford', 'linen', 'gingham', 'navy', 'stripe', 'slim fit']

export function SearchDialog() {
  const { open, set } = useSearch()
  const [q, setQ] = useState('')
  const { data } = useProducts()
  const priceOf = usePriceOf()
  const nav = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const results = useMemo(() => (q.trim() ? searchProducts(data, q).slice(0, 8) : []), [data, q])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        set(true)
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [set])

  const go = (to: string) => {
    set(false)
    setQ('')
    nav(to)
  }

  return (
    <Dialog open={open} onOpenChange={set}>
      <DialogContent className="top-[8vh] max-h-[84dvh] translate-y-0 gap-0 overflow-hidden rounded-3xl bg-cream p-0 sm:max-w-xl" onOpenAutoFocus={(e) => { e.preventDefault(); input.current?.focus() }}>
        <DialogTitle className="sr-only">Search shirts</DialogTitle>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`)
          }}
          className="flex items-center gap-3 border-b border-espresso/10 px-5 py-4"
          role="search"
        >
          <Icon.search className="size-5 text-espresso/60" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search shirts — colour, fabric, style…"
            aria-label="Search shirts"
            className="h-9 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-espresso/40"
          />
          <kbd className="hidden rounded-md bg-linen px-2 py-1 text-[11px] text-espresso/60 sm:block">Esc</kbd>
        </form>
        <div className="max-h-[60dvh] overflow-y-auto p-3">
          {!q.trim() && (
            <div className="p-2">
              <p className="label-caps text-espresso/50">Popular searches</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="rounded-full bg-linen px-3.5 py-2 text-[13px] font-semibold hover:bg-espresso/10">{s}</button>
                ))}
              </div>
              <p className="label-caps mt-6 text-espresso/50">Collections</p>
              <div className="mt-2 grid grid-cols-2 gap-1">
                {COLLECTIONS.map((c) => (
                  <button key={c.slug} onClick={() => go(`/collections/${c.slug}`)} className="rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold hover:bg-linen">{c.title}</button>
                ))}
              </div>
            </div>
          )}
          {q.trim() && results.length === 0 && <p className="p-6 text-center text-[14px] text-espresso/65">No shirts match “{q}”. Try a colour like “blue” or a fabric like “linen”.</p>}
          {results.length > 0 && (
            <ul>
              {results.map((p) => (
                <li key={p.id}>
                  <Link to={`/product/${p.slug}`} onClick={() => { set(false); setQ('') }} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-linen focus-visible:bg-linen">
                    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-linen"><FoldedShirt fabric={p.fabric} band={false} className="size-12" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold">{p.styleName}</span>
                      <span className="block text-[12.5px] capitalize text-espresso/60">{p.colourName} · {p.category}</span>
                    </span>
                    <span className="tabular text-[14px] font-semibold text-ruby">{money(priceOf(p))}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="mt-1 w-full rounded-2xl p-3 text-center text-[13.5px] font-semibold text-ruby hover:bg-linen">
                  See all results for “{q}”
                </button>
              </li>
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
