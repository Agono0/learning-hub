'use client'

import { useEffect } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

import { parseItemLink, previewLabelKey } from '@learning-hub/core/nav/index'
import { useStoredSetting } from '@/lib/settings-store'
import { routeTitleKey } from '@/lib/route-titles'
import { trackRoute } from '@/lib/nav-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

/**
 * Records each route change in the navigation history and the recent list (PAL-003, PAL-005).
 * An item link is titled by its kind and id, never by a title it does not have; a plain route uses
 * its own tab title. Renders nothing.
 */
export function NavTracker() {
  const pathname = usePathname()
  const search = useSearchParams()
  const locale = useStoredSetting<string>('language.locale')
  // A hook, so it belongs in the component body: called inside the effect below, React has already
  // cleared the dispatcher and useState throws an invalid hook call, which took the whole shell down
  // on every route that mounts this. useAppTranslator memoizes per locale and numeral pair, so `t`
  // keeps its identity and the effect does not re-fire on every render.
  const { t } = useAppTranslator(locale)

  useEffect(() => {
    if (!pathname) return
    const query = search?.toString() ?? ''
    const path = query ? `${pathname}?${query}` : pathname
    const link = parseItemLink(path)
    const key = routeTitleKey(pathname)
    const title = link
      ? t('nav.recent.item', { kind: t(previewLabelKey(link.kind)), id: link.id })
      : key
        ? t(key)
        : pathname
    trackRoute(path, title)
  }, [pathname, search, t])

  return null
}
