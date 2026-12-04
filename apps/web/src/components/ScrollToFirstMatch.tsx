'use client'

/**
 * Scroll to the match a search result promised (QRY-005 rule 9). Mounted once in the app shell, so
 * every page a result can land on answers `?q=`: the words are marked, the first mark scrolls into
 * view and takes focus, and a page that cannot show the match says "Match not shown on this page"
 * instead of quietly landing at the top.
 *
 * `/search` is skipped: it marks its own results from the engine's ranges.
 */
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { highlightTerms, splitOnTerms } from '@/lib/scroll-to-match'
import { useAppTranslator } from '@/lib/use-app-translator'

/** Never wrap more than this many words: a one-letter query on a long page is not worth the churn. */
const MAX_MARKS = 200

/** Wrap the matches under `root`; returns the first mark, or null when the page has no match. */
function markMatches(root: HTMLElement, terms: readonly string[]): HTMLElement | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (parent.closest('mark, script, style, textarea, input, [contenteditable="true"]'))
        return NodeFilter.FILTER_REJECT
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    },
  })
  const targets: Text[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) targets.push(node as Text)
  let first: HTMLElement | null = null
  let marks = 0
  for (const node of targets) {
    const parts = splitOnTerms(node.nodeValue ?? '', terms)
    if (!parts.some((part) => part.hit)) continue
    const fragment = document.createDocumentFragment()
    for (const part of parts) {
      if (!part.hit) {
        fragment.appendChild(document.createTextNode(part.text))
        continue
      }
      if (marks >= MAX_MARKS) {
        fragment.appendChild(document.createTextNode(part.text))
        continue
      }
      const mark = document.createElement('mark')
      mark.className = 'search-mark'
      mark.tabIndex = -1
      mark.textContent = part.text
      fragment.appendChild(mark)
      first ??= mark
      marks++
    }
    node.parentNode?.replaceChild(fragment, node)
  }
  return first
}

export function ScrollToFirstMatch() {
  const pathname = usePathname()
  const { t } = useAppTranslator()
  const [notice, setNotice] = useState(false)

  useEffect(() => {
    setNotice(false)
    if (pathname.startsWith('/search')) return
    const query = new URLSearchParams(window.location.search).get('q') ?? ''
    const terms = highlightTerms(query)
    if (terms.length === 0) return
    // One paint, so the page's data has rendered before the page is searched.
    const timer = window.setTimeout(() => {
      const root = document.querySelector('main') ?? document.body
      const first = markMatches(root as HTMLElement, terms)
      if (!first) {
        setNotice(true)
        return
      }
      // Smooth scrolling only for a reader who has not asked for reduced motion.
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      first.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
      first.focus({ preventScroll: true })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [pathname])

  if (!notice) return null
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-20 z-40 mx-auto w-fit rounded-lg border border-neutral-200 bg-white dark:bg-(--hub-panel) px-3 py-2 text-xs text-tertiary shadow-lg dark:border-(--hub-border)"
    >
      {t('qry.scrollToMatch.notShown')}
    </div>
  )
}
