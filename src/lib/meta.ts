import mainPages from '../main-page-seo.json'
import mainGuides from '../main-page-guides.json'
/*
  Page metadata. The router sets a title for every route; a page can call
  `usePageMeta` to give a better one (after its data loads) plus a
  description, canonical URL, Open Graph tags and JSON-LD.

  Effects run from the page up to <App>, so `metaTitle` lets App's title
  effect see the page's title and not overwrite it.
*/
import { useEffect } from 'react'

import { brand } from '../content'
import searchGuides from '../search-guides.json'
import { searchImprovement } from './searchPerformance'

export type PageMeta = {
  title: string
  description: string
  path: string
  type?: 'website' | 'article'
  jsonLd?: Record<string, unknown>
}

export function pageTitle(title: string, path = '') {
  return (/^\/songs\/.+/.test(path) || title.includes(brand.name)) ? title : `${title} | ${brand.name}`
}

let current: { path: string; title: string } | null = null

/** The full document title a page asked for, if it is the current one. */
export function metaTitle(path: string) {
  return current && current.path === path ? pageTitle(current.title, path) : null
}

function tag(selector: string, create: () => HTMLElement) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  return el
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  tag(`meta[${attr}="${key}"]`, () => {
    const el = document.createElement('meta')
    el.setAttribute(attr, key)
    return el
  }).setAttribute('content', content)
}

export function applyPageMeta({ title, description, path, type = 'website', jsonLd }: PageMeta, remember = true) {
    const mainPage = mainPages.find(page => page.path === path)
    if (mainPage) { title = mainPage.title; description = mainPage.description }
    const improvement = searchImprovement(path)
    if (improvement) { title = improvement.title; description = improvement.description }
    const guide = searchGuides.find((item) => item.path === path)
    if (guide) {
      title = guide.title
      description = guide.description
      type = 'article'
      jsonLd = { '@context': 'https://schema.org', '@type': 'Article', headline: title, description, mainEntityOfPage: `https://${brand.domain}${path}`, image: `https://${brand.domain}${guide.image}`, author: { '@type': 'Organization', name: brand.name, url: `https://${brand.domain}/` } }
    }
    if (remember) current = { path, title }
    document.title = pageTitle(title, path)
    const canonicalPath = path.startsWith('/read/') ? path.replace('/read/', '/bible/') : path
    const url = `https://${brand.domain}${canonicalPath}`
    tag('link[rel="canonical"]', () => {
      const el = document.createElement('link')
      el.setAttribute('rel', 'canonical')
      return el
    }).setAttribute('href', url)
    setMeta('name', 'description', description)
    setMeta('property', 'og:site_name', brand.name)
    setMeta('property', 'og:title', pageTitle(title, path))
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:type', type)
    const image = `https://${brand.domain}${guide?.image ?? (improvement?.image || '/images/hero.jpg')}`
    setMeta('property', 'og:image', image)
    setMeta('name', 'twitter:image', image)
    setMeta('name', 'twitter:title', pageTitle(title, path))
    setMeta('name', 'twitter:description', description)
    document.head.querySelector('script[data-page="schema"]')?.remove()
    const breadcrumb = { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: brand.name, item: `https://${brand.domain}/` },
      ...(path === '/' ? [] : [{ '@type': 'ListItem', position: 2, name: title, item: url }]),
    ] }
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.dataset.page = 'schema'
    const mainGuide = mainGuides.find(guide => guide.path === path)
    const collection = mainPage ? [{ '@type': mainPage.kind, name: mainPage.title, description: mainPage.description, url, inLanguage: 'en', ...(mainGuide ? { primaryImageOfPage: { '@type': 'ImageObject', url: `https://${brand.domain}${mainGuide.image}` } } : {}) }] : []
    const extra = jsonLd && Array.isArray(jsonLd['@graph']) ? jsonLd['@graph'] : jsonLd ? [jsonLd] : []
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [breadcrumb, ...collection, ...extra] })
    document.head.appendChild(script)

}

export function usePageMeta(meta: PageMeta) {
  const { title, description, path, type, jsonLd } = meta
  useEffect(() => {
    applyPageMeta(meta)
    return () => {
      if (current?.path === path) current = null
      document.head.querySelector('script[data-page="schema"]')?.remove()
    }
  }, [title, description, path, type, JSON.stringify(jsonLd)])
}
