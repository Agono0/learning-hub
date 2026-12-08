/**
 * The main /settings page — every section on one route, including Appearance —
 * in English or Arabic (?lang=ar), scrolled to one section (?section=<id>).
 *
 * Why this exists: the per-route harness (`settings-entry.tsx`) mounts the
 * `/settings/*` subpages, so a change to a section that lives on /settings itself
 * had no pixels to look at. This entry mounts the page the same way the app does
 * (AppShell's content box) and scrolls to the section under review.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import SettingsPage from '../app/settings/page'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

// The app loads the Arabic chunk on demand (LocaleBootstrap); do the same before
// the first paint so no shot catches English strings on an Arabic screen.
void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/settings')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <ToastProvider>
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
            <SettingsPage />
          </div>
        </ToastProvider>
      </QueryClientProvider>
    </LayoutTree>,
  )
  const section = params.get('section')
  // `center=1` centres the anchor instead of putting it at the top: the page's sticky chip bar
  // covers the first lines of whatever is scrolled to `start`, which is wrong for a row shot.
  const block: ScrollLogicalPosition = params.get('center') === '1' ? 'center' : 'start'
  if (section) {
    // React 19 commits after this call, so the anchor may not exist yet: poll for it, then scroll
    // once more after the page's queries settle so a late layout change cannot leave the shot at
    // the top of the page.
    const started = performance.now()
    const tick = () => {
      const el = document.getElementById(section)
      if (el) {
        el.scrollIntoView({ block })
        setTimeout(() => el.scrollIntoView({ block }), 400)
        return
      }
      if (performance.now() - started < 5000) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
})
