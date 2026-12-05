/**
 * Learning HUB — the offline page the service worker serves (PWS-001).
 *
 * The page is a single static file with no other request behind it: styles are
 * inline, the only script is the reload handler, and both languages are in the
 * file because a static page cannot read the app locale while offline.
 *
 * Owner note: the page is served by the route at OFFLINE_URL
 * (`apps/web/app/offline/route.ts`), which renders it from this module, and
 * `apps/web/public/sw.js` precaches that route on install and falls back to it
 * when a navigation fails. `apps/web/public/offline.html` stays shipped as the
 * same document, and a test holds the two equal, so neither can drift. This
 * module owns the page's content rules and the checks; it does not touch the
 * worker or the cache.
 */

/** The cache key the worker precaches and the fetch handler falls back to. */
export const OFFLINE_URL = '/offline'

/** WCAG AA floor for body text. */
export const AA_CONTRAST = 4.5

/** Minimum touch target, in CSS pixels. */
export const MIN_TARGET_PX = 44

/** Colours of the shipped page, kept so the contrast check has one source. */
export const OFFLINE_COLORS = {
  background: '#0e120f',
  heading: '#d6ded7',
  body: '#8a938a',
} as const

function channel(value: number): number {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** Relative luminance of a #rrggbb colour, per the WCAG formula. */
export function luminance(hex: string): number {
  const clean = hex.replace('#', '')
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** Contrast ratio between two #rrggbb colours, always >= 1. */
export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground)
  const b = luminance(background)
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

export interface OfflinePageCopy {
  title: string
  heading: string
  body: string
  retry: string
  worksHeading: string
  works: readonly string[]
}

export interface OfflinePageContent {
  en: OfflinePageCopy
  ar: OfflinePageCopy
}

/** The words the page carries, in both languages. */
export const OFFLINE_PAGE_CONTENT: OfflinePageContent = {
  en: {
    title: 'Learning HUB — offline',
    heading: "You're offline",
    body: 'Learning HUB is local-first, but this page has not been cached yet. Reconnect once and it will open without a network from then on.',
    retry: 'Try again',
    worksHeading: 'Still works offline',
    works: ['Pages you have already opened', 'Review of cards already on this device'],
  },
  ar: {
    title: 'Learning HUB — بلا اتصال',
    heading: 'أنت بلا اتصال',
    body: 'التطبيق يعمل محليًا أولًا، لكن هذه الصفحة لم تُخزَّن بعد. اتصل بالشبكة مرة واحدة وستُفتح بعدها بلا اتصال.',
    retry: 'حاول مرة أخرى',
    worksHeading: 'ما يزال يعمل بلا اتصال',
    works: ['الصفحات التي فتحتها من قبل', 'مراجعة البطاقات الموجودة على هذا الجهاز'],
  },
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function block(copy: OfflinePageCopy, lang: 'en' | 'ar', dir: 'ltr' | 'rtl'): string {
  const items = copy.works.map((item) => `        <li>${escapeHtml(item)}</li>`).join('\n')
  return `      <section lang="${lang}" dir="${dir}">
        <h2>${escapeHtml(copy.heading)}</h2>
        <p>${escapeHtml(copy.body)}</p>
        <h3>${escapeHtml(copy.worksHeading)}</h3>
        <ul>
${items}
        </ul>
        <button type="button" onclick="location.reload()">${escapeHtml(copy.retry)}</button>
      </section>`
}

/**
 * Renders the page. One `h1` (the document title), one `main`, one language
 * block per language, a real button at the 44 pixel minimum, and no external
 * request of any kind. The `h1` is the title and not the English heading: the
 * English block carries its own `h2`, so using the heading for both printed
 * "You're offline" twice, once large and once slightly smaller, above one
 * paragraph.
 */
export function renderOfflinePage(content: OfflinePageContent = OFFLINE_PAGE_CONTENT): string {
  const { background, heading, body } = OFFLINE_COLORS
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escapeHtml(content.en.title)}</title>
    <style>
      body {
        margin: 0;
        min-height: 100dvh;
        display: grid;
        place-items: center;
        background: ${background};
        color: ${heading};
        font-family: ui-sans-serif, system-ui, sans-serif;
        /* max(design, inset): on a notched phone the card must clear the cutout
           and the home indicator in either orientation, not just in portrait. */
        padding: max(24px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right))
          max(24px, env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
      }
      main {
        max-width: 420px;
      }
      h1 {
        font-size: 1.4rem;
        margin: 0 0 8px;
        color: ${heading};
      }
      h2 {
        font-size: 1.15rem;
        margin: 0 0 8px;
      }
      h3 {
        font-size: 1rem;
        margin: 16px 0 8px;
      }
      p,
      li {
        color: ${body};
        line-height: 1.6;
        margin: 0;
      }
      ul {
        margin: 0;
        padding-inline-start: 1.2em;
      }
      button {
        min-width: ${MIN_TARGET_PX}px;
        min-height: ${MIN_TARGET_PX}px;
        margin-block-start: 16px;
        padding: 10px 18px;
        font: inherit;
        color: ${background};
        background: ${heading};
        border: 0;
        border-radius: 8px;
      }
      section + section {
        margin-block-start: 24px;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(content.en.title)}</h1>
${block(content.en, 'en', 'ltr')}
${block(content.ar, 'ar', 'rtl')}
    </main>
  </body>
</html>
`
}

export interface OfflinePageFinding {
  code: string
}

/**
 * Checks the shipped page against the rules that can be read from the file
 * itself. Anything needing a browser is out of scope here.
 */
export function checkOfflinePage(html: string): OfflinePageFinding[] {
  const findings: OfflinePageFinding[] = []
  const count = (pattern: RegExp): number => (html.match(pattern) ?? []).length
  if (count(/<h1[\s>]/g) !== 1) findings.push({ code: 'offline_h1_count' })
  const h1Text = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1]?.trim() ?? ''
  const sectionHeadings = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].trim())
  if (sectionHeadings.includes(h1Text)) findings.push({ code: 'offline_heading_repeat' })
  if (count(/<main[\s>]/g) !== 1) findings.push({ code: 'offline_main_count' })
  if (!/<section[^>]*lang="ar"[^>]*dir="rtl"/.test(html)) findings.push({ code: 'offline_ar_dir' })
  if (!/<section[^>]*lang="en"[^>]*dir="ltr"/.test(html)) findings.push({ code: 'offline_en_dir' })
  if (!/<button[^>]*onclick="location\.reload\(\)"/.test(html))
    findings.push({ code: 'offline_retry' })
  if (!new RegExp(`min-height: ${MIN_TARGET_PX}px`).test(html))
    findings.push({ code: 'offline_retry_size' })
  if (/<script[\s>]/.test(html.replace(/onclick="[^"]*"/g, '')))
    findings.push({ code: 'offline_extra_script' })
  if (!/viewport-fit=cover/.test(html)) findings.push({ code: 'offline_viewport_cover' })
  if (!/env\(safe-area-inset-left\)/.test(html)) findings.push({ code: 'offline_safe_area' })
  if (/@font-face|fonts\.googleapis|src="http/.test(html))
    findings.push({ code: 'offline_external_asset' })
  if (contrastRatio(OFFLINE_COLORS.heading, OFFLINE_COLORS.background) < AA_CONTRAST) {
    findings.push({ code: 'offline_contrast_heading' })
  }
  if (contrastRatio(OFFLINE_COLORS.body, OFFLINE_COLORS.background) < AA_CONTRAST) {
    findings.push({ code: 'offline_contrast_body' })
  }
  return findings
}
