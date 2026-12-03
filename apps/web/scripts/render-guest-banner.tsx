/**
 * Renders what a shared link answers for each kind of reader, so the privacy surface can be looked
 * at on a box where the app server does not come up (spec 16.46 PRO-002).
 *
 * What it draws is the real `GuestBanner` over the real reader body, with the strings from the real
 * catalogs. Both states are the ones `guestView` returns: a live two hour session, and the same
 * session after it ran out, where the page itself is gone and only the way back is offered. What it does not prove: the route's own answer, and anything that only
 * happens after hydration - the session clock is the hook's job and the core tests cover it.
 *
 *   npx tsx apps/web/scripts/render-guest-banner.tsx /tmp/guest-banner.html
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --screenshot=/downloads/guest-banner.png --window-size=1440,900 file:///tmp/guest-banner.html
 */
import { writeFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { GUEST_SESSION_MS, guestView, startGuest } from '@learning-hub/core/privacy/guest'
import { en as guestWords } from '@learning-hub/core/i18n/catalogs/lanes/pro-guest-reader'
import { en as sharedDeviceWords } from '@learning-hub/core/i18n/catalogs/lanes/a16-shared-device'
import { en as publishWords } from '@learning-hub/core/i18n/catalogs/lanes/l11b-publish'
import { GuestBanner, GuestEndedNotice } from '@/components/public/GuestBanner'
import { ReaderRefusal } from '@/components/public/Reader'

const out = process.argv[2] ?? '/tmp/guest-banner.html'

const words: Record<string, string> = { ...sharedDeviceWords, ...publishWords, ...guestWords }

/** The catalog's own words, with `{hours}` filled in the way the app fills it. */
function t(key: string, values?: Record<string, string | number>): string {
  const line = words[key] ?? key
  if (!values) return line
  return line.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? `{${name}}`))
}

const startedAt = 1_760_000_000_000
const live = guestView(startGuest(startedAt), startedAt + 60_000)
const over = guestView(startGuest(startedAt), startedAt + GUEST_SESSION_MS)

const article = (title: string) =>
  h(
    'article',
    { className: 'article' },
    h('h1', null, title),
    h('p', null, 'Water at 93 degrees, one minute per ten grams, and the pot waits for nobody.'),
    h('p', null, 'Filter papers live in the second drawer.'),
  )

/**
 * One reader's answer. `view` is the guest session the reader holds, or null when they hold none;
 * `member` marks the reader who reads with their own seat, so the page is served without a banner.
 */
const column = (label: string, view: typeof live | null, title: string, member = false) => {
  const ended = view?.state === 'expired'
  return h(
    'section',
    null,
    h('h2', { className: 'label' }, label),
    // A session that is over is not described by the line that starts one.
    view && !ended ? h(GuestBanner, { view, t }) : null,
    // A session that has ended does not leave the page readable behind it.
    ended
      ? h(GuestEndedNotice, { t, onRestart: () => {} })
      : view || member
        ? article(title)
        : // A reader with no seat, in a workspace that has not allowed guests: the route refuses the
          // link, so they get the neutral answer a wrong address gets, not the page.
          h(ReaderRefusal, { t }),
  )
}

const body = renderToStaticMarkup(
  h(
    'main',
    null,
    h('h1', { className: 'page-title' }, 'A shared link, read as a guest'),
    h(
      'div',
      { className: 'pair' },
      column('guest allowed, a live session', live, 'Brewing notes'),
      column('guest allowed, after two hours', over, 'Brewing notes'),
      // A member reads with their own seat: the switch does not reach them, and no banner or
      // ephemeral clock applies, because nothing is temporary for them.
      column('guest off, a member of the workspace', null, 'Brewing notes', true),
      // A reader with no seat: the link does not answer at all, so there is no page to read.
      column('guest off, a reader with no seat', null, 'Brewing notes'),
    ),
  ),
)

/** The app's own sheet cannot be compiled on this box, so the surface is framed by a small one. */
const sheet = `
  body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #f5f5f5; color: #171717; }
  main { max-width: 1440px; margin: 0 auto; padding: 32px; }
  .page-title { font-size: 20px; margin: 0 0 24px; }
  .pair { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; align-items: start; }
  .label { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #737373; margin: 0 0 8px; }
  section[role="status"] { background: #fff; border: 1px solid #d4d4d4; border-radius: 12px; padding: 12px 16px; font-size: 14px; }
  section[role="status"] p { margin: 0; }
  section[role="status"] p + p { margin-top: 4px; }
  section[role="status"] p:first-child { font-weight: 600; }
  section[role="status"] ul { margin: 6px 0 0; padding-inline-start: 20px; opacity: .85; }
  section[role="status"] button { margin-top: 12px; padding: 6px 12px; border: 1px solid #a3a3a3; border-radius: 8px; background: #fff; font: inherit; }
  .article { background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 24px; margin-top: 16px; }
  .article h1 { font-size: 24px; margin: 0 0 12px; }
  .article p { margin: 8px 0; }
`

const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>PRO-002 guest banner</title>
<style>${sheet}</style></head>
<body>${body}</body>
</html>
`

writeFileSync(out, html)
console.log(`[render] wrote ${out} (${html.length} bytes)`)
