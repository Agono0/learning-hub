'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { formatDocumentTitle, routeTitleKey, shouldWriteTitle } from '@/lib/route-titles'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

/**
 * Sets the tab title from the route and the interface language (WCAG 2.4.2). Renders nothing.
 * Mounted as a client leaf of the server root layout so the layout itself stays a server component.
 */
export function RouteTitle() {
  const pathname = usePathname()
  const locale = useStoredSetting<string>('language.locale')
  const tr = useAppTranslator(locale)
  const lastWritten = useRef<string | null>(null)

  useEffect(() => {
    const key = routeTitleKey(pathname ?? '/')
    if (!key) return
    if (!shouldWriteTitle(document.title, lastWritten.current)) return
    const next = formatDocumentTitle(tr.t(key))
    document.title = next
    lastWritten.current = next
  }, [pathname, tr])

  return null
}
