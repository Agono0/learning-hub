/**
 * The first-reading surface, mounted for the render harness (spec 18/49 WLC-003, WLC-005).
 *
 * `/reading/welcome` is where the choice is made; this mounts it with the app's real stylesheet so
 * the applied text size, contrast and motion can be photographed at 360 and 1280, light and dark,
 * in English and Arabic. `?lang=ar` registers the Arabic catalog before the first render, the way
 * `support-entry.tsx` does, so the shot is not an English page in a right-to-left box.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { PageHeader } from '@/ui/PageHeader'
import { AppearanceApplier } from '@/components/AppearanceApplier'
import { ReadingWelcome } from '@/components/reading/ReadingWelcome'
import { useReadingTranslator } from '@/components/reading/reading-locale'

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

// The shell's own lang, so each html file is one language and a shot cannot silently be English.
const lang = document.documentElement.lang === 'ar' ? 'ar' : 'en'

// A harness has no LocaleBootstrap to fetch the chunk, so the catalog is registered here.
if (lang === 'ar') registerCatalog('ar', arabicCatalog)

function Surface() {
  const { t } = useReadingTranslator()
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <PageHeader title={t('wlc.title')} subtitle={t('wlc.description')} />
      <ReadingWelcome />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <>
      {/* The real applier, as AppShell mounts it: it is what turns the settings the choice writes
          through to into the attributes on <html>, so the shot shows the app agreeing with the
          reading surface rather than the reading surface alone. */}
      <AppearanceApplier />
      <Surface />
    </>
  </QueryClientProvider>,
)
