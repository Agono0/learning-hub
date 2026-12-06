/** RV-forms, Arabic: the same `/forms` page with the Arabic lanes registered before it paints.
 *
 * `forms-lane-catalogs.ts` registers only the English lanes, on purpose: in the app the Arabic
 * chunk lands after mount (`LocaleBootstrap`) and the surface re-resolves against it. The harness
 * has no `LocaleBootstrap`, so a page mounted here shows English copy in an RTL frame - which is
 * what the `lang=ar` shots showed before this entry existed. Registering the `ar` lanes for the
 * surface's own three lanes puts the Arabic words on the first paint, which is what the shot is for.
 *
 * The maps go into the Arabic catalog, the way the sibling harness entries do it. They are Arabic
 * words, and `registerLaneCatalogs` fills the *English* catalog: registering them there put Arabic
 * under English lane tags, which is what `check:lane-registrations` reported as a tag registered
 * from two sources.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as ar_fpf_forms_prefill } from '@learning-hub/core/i18n/catalogs/lanes/fpf-forms-prefill.ar'
import { ar as ar_l7_forms_export } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export.ar'
import { ar as ar_s4_english_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import FormsPage from '../app/forms/page'

registerCatalog('ar', {
  ...ar_fpf_forms_prefill,
  ...ar_l7_forms_export,
  ...ar_s4_english_leftovers,
})

try {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
} catch {
  // A blocked storage leaves the registry default; the shot then says so by showing English.
}
document.documentElement.lang = 'ar'
document.documentElement.dir = 'rtl'

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <ToastProvider>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <FormsPage />
      </div>
    </ToastProvider>
  </QueryClientProvider>,
)
