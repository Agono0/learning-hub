'use client'

import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { parseItemLink, previewLabelKey } from '@learning-hub/core/nav/index'
import { useStoredSetting } from '@/lib/settings-store'
import { routeTitleKey } from '@/lib/route-titles'
import { trackRoute } from '@/lib/nav-store'

/**
 * Records each route change in the navigation history and the recent list (PAL-003, PAL-005).
 * An item link is titled by its kind and id, never by a title it does not have; a plain route uses
 * its own tab title. Renders nothing.
 */
export function NavTracker() {
  const pathname = usePathname()
  const search = useSearchParams()
  const locale = useStoredSetting<string>('language.locale')

  useEffect(() => {
    if (!pathname) return
    const query = search?.toString() ?? ''
    const path = query ? `${pathname}?${query}` : pathname
    const { t } = createTranslator(locale)
    const link = parseItemLink(path)
    const key = routeTitleKey(pathname)
    const title = link
      ? t('nav.recent.item', { kind: t(previewLabelKey(link.kind)), id: link.id })
      : key
        ? t(key)
        : pathname
    trackRoute(path, title)
  }, [pathname, search, locale])

  return null
}
