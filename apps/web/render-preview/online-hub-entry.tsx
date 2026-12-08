/**
 * Browser harness for the /online hub: the page's own chrome and the copy inside each of its five
 * modes, in both languages.
 *
 * Query: `?lang=en|ar` sets the document language and the stored `language.locale` the page reads,
 * and `?tab=rooms|raids|guilds|library|buddies` clicks that mode after mount, because the page keeps
 * the active mode in component state rather than in the URL. Every `/api/online/*` answer is a 503,
 * so each section paints its own unavailable or empty state: the shot is the page's words, not
 * fixture data.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { ToastProvider } from '@/ui/Toast'
import OnlinePage from '../app/online/page'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  // A blocked localStorage leaves the page on the registry default, which is English.
}

window.fetch = (async () =>
  new Response(JSON.stringify({ ok: false, error: 'harness' }), {
    status: 503,
    headers: { 'content-type': 'application/json' },
  })) as typeof window.fetch

const MODES: Record<string, string[]> = {
  rooms: ['Study Rooms', 'غرف المذاكرة'],
  raids: ['Party Raids', 'غزوات الفريق'],
  guilds: ['Study Clans', 'عشائر المذاكرة'],
  library: ['Community Library', 'مكتبة المجتمع'],
  buddies: ['Buddies & Inbox', 'الرفقاء والوارد'],
}

const tab = params.get('tab') ?? 'rooms'
const wanted = MODES[tab] ?? MODES.rooms

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

/**
 * The app's shell loads the Arabic chunk (`LocaleBootstrap`); this harness mounts the page without
 * that shell, so it loads the chunk itself. Without it every key falls back to English under an
 * Arabic document, which is a shot of the fallback rather than of the page.
 */
async function start(): Promise<void> {
  if (lang === 'ar') await ensureCatalog('ar')
  // The route this entry stands in for, so the shell highlights it (#8002).
  setHarnessPathname('/online')
  createRoot(document.getElementById('root') as HTMLElement).render(
    <LayoutTree>
      <ToastProvider>
        <OnlinePage />
      </ToastProvider>
    </LayoutTree>,
  )
  /** The tab strip is the page's own control, so the shot picks the mode the way a reader does. */
  window.setTimeout(() => {
    const button = [...document.querySelectorAll('button')].find((el) =>
      wanted.includes((el.textContent ?? '').trim()),
    )
    button?.click()
  }, 250)
}

void start()
