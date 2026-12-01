'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { focusPageHeading } from '@/lib/route-focus'

/**
 * After a client-side navigation, moves focus to the new page heading so keyboard and screen reader
 * users start at the top of the new page (WCAG 2.4.3). The first render is skipped: a fresh page
 * load keeps the browser's own focus start. Renders nothing.
 */
export function RouteFocus() {
  const pathname = usePathname()
  const previous = useRef<string | null>(null)

  useEffect(() => {
    const before = previous.current
    previous.current = pathname
    if (before === null || before === pathname) return
    // Wait for the new page to render its heading.
    const handle = window.setTimeout(() => focusPageHeading(document), 50)
    return () => window.clearTimeout(handle)
  }, [pathname])

  return null
}
