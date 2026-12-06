/**
 * Settings > Study (the reading-typography studio) inside the real `AppShell`.
 *
 * Why: `next dev` cannot run on this box (see RUN.md), and the studio's whole point is what the
 * page looks like: the sample above, compact controls below, one hint line. A shot of the
 * component alone would not show the shell it lives in, and `settings-main.html` renders the page
 * without `AppShell`, which also means without `AppearanceApplier` — the component that turns the
 * stored values into the `--lh-reading-*` properties the sample paints with. So this entry mounts
 * the page the way the app does, `Providers` and `AppShell` included.
 *
 * Query string:
 *   ?lang=ar               Arabic (sets language.locale the way the app does, and dir=rtl)
 *   ?state=changed         the six settings moved off their defaults, so the sample shows them
 *   ?focus=<setting id>    focus that control's chosen option, so the hint line is its own
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import SettingsPage from '../app/settings/page'
import { Providers } from '@/components/Providers'
import { AppShell } from '@/components/AppShell'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { AmbientAura } from '@/components/ui/card-aura'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const state = params.get('state') === 'changed' ? 'changed' : 'default'
const focus = params.get('focus')
const pointer = params.get('pointer')

/** The six ids the studio writes, seeded the way the app stores them: JSON under the setting id. */
const CHANGED = {
  'study.reading-leading': 'loose',
  'study.reading-measure': 'narrow',
  'study.reading-align': 'justify',
  'study.letter-spacing-setting': 'wide',
  'study.paragraph-spacing-setting': 'loose',
  'study.hyphenation-preference': 'auto',
} as const

try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
  if (state === 'changed') {
    for (const [id, value] of Object.entries(CHANGED)) {
      window.localStorage.setItem(id, JSON.stringify(value))
    }
  }
} catch {
  /* a document without storage still draws the defaults */
}
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.dataset.theme = 'atelier'
document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

/** The shell asks for its sync state on mount; a local-only answer keeps its toast off the frame. */
const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url.includes('/api/sync')) {
    return new Response(JSON.stringify({ ok: true, sync: { provider: 'local', pending: 0 } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  if (url.includes('/api/')) {
    return new Response(JSON.stringify({ error: 'not stubbed in the harness' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    })
  }
  return realFetch(input as RequestInfo, init)
}

void ensureCatalog(lang).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <Providers>
      <GlobalTimerProvider>
        <AmbientAura />
        <AppShell>
          <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
            <SettingsPage />
          </div>
        </AppShell>
      </GlobalTimerProvider>
    </Providers>,
  )

  const started = performance.now()
  const tick = () => {
    const section = document.getElementById('settings-study-defaults')
    if (section) {
      section.scrollIntoView({ block: 'start' })
      setTimeout(() => {
        section.scrollIntoView({ block: 'start' })
      }, 400)
      if (pointer) {
        // A real pointer event at a real position, so a frame can show the spotlight or the magnet
        // responding instead of trusting that the listener mounted.
        setTimeout(() => {
          const card = document.querySelector<HTMLElement>('[data-testid="reading-preview-spotlight"]')
          // The section's reset action only renders when the section is off its defaults, so a
          // magnet frame needs `?state=changed` too.
          // Scoped to the section: the page header carries its own "restore every setting" button,
          // and matching that one frames the wrong control.
          const reset = [...section.querySelectorAll<HTMLElement>('button')].find((b) =>
            /restore|reset|إعادة|استعادة/i.test(b.textContent || ''),
          )
          const target = pointer === 'reset' ? reset : card
          if (!target) return
          // The Reset action lives in the section header, which the section scroll hides under the
          // sticky tab strip. Centre it first, then measure: a magnet frame with the button out of
          // shot proves nothing.
          if (pointer === 'reset') {
            // The section header row sits at the section's top edge, under the sticky tab strip.
            // Put it just below the strip, then measure.
            // Park the whole section header well below the sticky tab strip. The page scrolls in
            // an inner container, not on the window, and the header row is pinned to the section's
            // top edge, so scrolling to the button itself does nothing.
            let scroller: HTMLElement | null = null
            for (let el = section.parentElement; el; el = el.parentElement) {
              if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
                scroller = el
                break
              }
            }
            const delta = section.getBoundingClientRect().top - 300
            if (scroller) scroller.scrollTop += delta
            else window.scrollBy(0, delta)
          }
          const box = target.getBoundingClientRect()
          // A magnet pulled at its exact centre has nowhere to lean, so the reset frame puts the
          // pointer near the button's right edge where the lean is visible.
          const x = box.left + box.width * (pointer === 'reset' ? 0.88 : 0.62)
          const y = box.top + box.height * (pointer === 'reset' ? 0.35 : 0.4)
          // Keep the pointer "there" for a couple of seconds: the light eases in over ~0.3s, and a
          // single event can be gone by the time the frame is taken.
          // Dispatch on the element under the point, not on the window: the magnet listens on its
          // own wrapper, and a pointermove dispatched at the window never passes through it.
          const send = () => {
            const hit = document.elementFromPoint(x, y) ?? document.body
            hit.dispatchEvent(
              new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }),
            )
          }
          send()
          const beat = window.setInterval(send, 80)
          window.setTimeout(() => window.clearInterval(beat), 3000)
        }, 700)
      }
      if (focus) {
        // Each control carries its setting id; focus the option that is currently chosen.
        const group = document.querySelector<HTMLElement>(`[data-setting="${focus}"]`)
        const checked = group?.querySelector<HTMLElement>('[data-state="on"]')
        setTimeout(() => checked?.focus(), 500)
      }
      return
    }
    if (performance.now() - started < 5000) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})
