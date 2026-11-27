import { useEffect } from 'react'

const SITE = 'ROOK Heritage Wear'
const DEFAULT_DESC = 'Formal and casual shirts for college and office, straight from the maker. Buy one shirt or build your own Rook Box of 3, 5, 7 or 10.'

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

/** Page title, description, canonical, Open Graph and Twitter tags — plus optional JSON-LD. */
export function useSeo({ title, description = DEFAULT_DESC, image = '/images/folded-shirt.jpg', exact = false, jsonLd, noindex = false }: { title: string; description?: string; image?: string; exact?: boolean; jsonLd?: object; noindex?: boolean }) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : ''
  useEffect(() => {
    const full = exact ? title : `${title} — ${SITE}`
    document.title = full
    const url = location.origin + location.pathname
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    setMeta('property', 'og:title', full)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', location.origin + image)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', full)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', location.origin + image)
    setCanonical(url)
    let script: HTMLScriptElement | null = null
    if (ld) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.page = 'true'
      script.text = ld
      document.head.appendChild(script)
    }
    return () => script?.remove()
  }, [title, description, image, exact, ld, noindex])
}

/** Back-compat shorthand. */
export function useDocumentTitle(title: string, exact = false) {
  useSeo({ title, exact })
}
