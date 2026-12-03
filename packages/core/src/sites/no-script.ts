/**
 * Published sites and embeds without JavaScript (NJS-002, spec 14.122).
 *
 * A site visitor is a stranger on a browser we do not control, the same as a
 * form respondent, so a published site is reading matter first: navigation,
 * search and pages work as server-rendered HTML before a single script runs,
 * and the scripts are the enhancement rather than the floor. The owner's
 * builder and admin surfaces make no such promise; they are signed-in tools
 * (rule 3), and nothing here touches them.
 *
 * Three decisions live here, away from the render:
 *
 * - Search is a server round trip. The box is a plain form whose GET lands on
 *   a results page (rule 1). This is the floor, not NAV-002's indexed search:
 *   the scan here reads the published pages directly, states its scope, and
 *   refuses a query shorter than two letters. Highlighting, access-rule
 *   filtering and the publish-time index belong to NAV-002 when it ships.
 * - Arabic matches without diacritics. A visitor types "تعليم" and finds
 *   "تَعْلِيم", because vowel marks are a writing convention, not a spelling
 *   the visitor owes us.
 * - An embed degrades to a link. The snippet carries a `noscript` block that
 *   points at the canonical page (rule 2), because an embed that vanishes
 *   leaves a hole in someone else's page with no explanation.
 */

import { normalizeSearchText } from './search'
import { escapeHtml, plainDirection } from '../forms/no-script'

/** One navigation entry as the plain render needs it. */
export interface PlainNavItem {
  slug: string
  title: string
  children?: PlainNavItem[]
}

/** One page's searchable text. */
export interface PlainSitePageText {
  slug: string
  title: string
  markdown: string
}

/** One search result: where it leads and the line that matched. */
export interface SiteSearchHit {
  slug: string
  title: string
  snippet: string
}

/** A query shorter than this is refused rather than scanning everything. */
export const SITE_SEARCH_MIN_QUERY = 2

/** At most this many results on one page. */
export const SITE_SEARCH_LIMIT = 20

/**
 * Markdown to HTML for the reading floor. Deliberately small: headings,
 * paragraphs, emphasis, code, lists, quotes and links. Anything richer is the
 * scripted renderer's job, and a construct this does not know shows as the
 * text it is rather than vanishing. Every value is escaped first, so a pasted
 * tag can never reach the page as markup.
 */
export function plainMarkdownToHtml(markdown: string): string {
  const lines = String(markdown ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
  const out: string[] = []
  let para: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let fence: string[] | null = null
  const flushPara = () => {
    if (para.length > 0) {
      out.push(`<p>${inline(para.join(' '))}</p>`)
      para = []
    }
  }
  const flushList = () => {
    if (list) {
      const tag = list.ordered ? 'ol' : 'ul'
      out.push(`<${tag}>${list.items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`)
      list = null
    }
  }
  for (const line of lines) {
    const trimmed = line.trim()
    if (/^```/.test(trimmed)) {
      if (fence) {
        out.push(`<pre><code>${escapeHtml(fence.join('\n'))}</code></pre>`)
        fence = null
      } else {
        flushPara()
        flushList()
        fence = []
      }
      continue
    }
    if (fence) {
      fence.push(line)
      continue
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushPara()
      flushList()
      const level = heading[1].length
      out.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`)
      continue
    }
    if (/^(---+|\*\*\*+)$/.test(trimmed)) {
      flushPara()
      flushList()
      out.push('<hr>')
      continue
    }
    const quote = /^>\s?(.*)$/.exec(trimmed)
    if (quote) {
      flushPara()
      flushList()
      out.push(`<blockquote>${inline(quote[1])}</blockquote>`)
      continue
    }
    const unordered = /^[-*+]\s+(.*)$/.exec(trimmed)
    const ordered = /^\d+[.)]\s+(.*)$/.exec(trimmed)
    if (unordered || ordered) {
      flushPara()
      const isOrdered = ordered !== null
      const text = (unordered?.[1] ?? ordered?.[1]) as string
      if (!list || list.ordered !== isOrdered) {
        flushList()
        list = { ordered: isOrdered, items: [] }
      }
      list.items.push(text)
      continue
    }
    if (trimmed === '') {
      flushPara()
      flushList()
      continue
    }
    para.push(trimmed)
  }
  flushPara()
  flushList()
  // A fence the author never closed still shows what was typed.
  if (fence) out.push(`<pre><code>${escapeHtml(fence.join('\n'))}</code></pre>`)
  return out.join('\n')
}

/** Inline emphasis, code and links over already-safe text. */
function inline(text: string): string {
  let html = escapeHtml(text)
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  // A link survives only when it leads somewhere a browser may go; anything
  // else renders as its label, so no script: or data: URL ever ships.
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label: string, href: string) => {
    if (/^(https:\/\/|http:\/\/|mailto:)/i.test(href))
      return `<a href="${href}" rel="nofollow noopener">${label}</a>`
    return label
  })
  return html
}

/**
 * Text normalized for search. The one implementation lives in ./search so the
 * no-script floor and the search box cannot drift; re-exported here because the
 * floor's own callers and tests read it from this module. The import above is the
 * one binding; this line only republishes it, because a second `import` of the
 * same name is TS2300 and main carried both.
 */
export { normalizeSearchText }

/**
 * The no-script search floor: a direct scan of the published pages. Title
 * matches sort first. The snippet is the first line that carries the match,
 * unhighlighted; the highlighted snippet is NAV-002's indexed search.
 */
export function searchSitePages(
  pages: readonly PlainSitePageText[],
  query: string,
): SiteSearchHit[] {
  const needle = normalizeSearchText(query).trim()
  if (needle.length < SITE_SEARCH_MIN_QUERY) return []
  const titleHits: SiteSearchHit[] = []
  const bodyHits: SiteSearchHit[] = []
  for (const page of pages) {
    const titleMatch = normalizeSearchText(page.title).includes(needle)
    const bodyLine = String(page.markdown ?? '')
      .split('\n')
      .find((line) => normalizeSearchText(line).includes(needle))
    if (!titleMatch && bodyLine === undefined) continue
    const hit: SiteSearchHit = {
      slug: page.slug,
      title: page.title,
      snippet: (bodyLine ?? page.title).trim().slice(0, 200),
    }
    if (titleMatch) titleHits.push(hit)
    else bodyHits.push(hit)
    if (titleHits.length + bodyHits.length >= SITE_SEARCH_LIMIT) break
  }
  return [...titleHits, ...bodyHits]
}

/** The menu as nested lists in the owner's document order (NAV-001 rule 9). */
export function plainSiteNavHtml(
  items: readonly PlainNavItem[],
  currentSlug: string | null,
  basePath: string,
): string {
  const render = (list: readonly PlainNavItem[]): string =>
    `<ul>${list
      .map((item) => {
        const href = `${basePath}?path=${encodeURIComponent(item.slug)}`
        const link =
          item.slug === currentSlug
            ? `<span aria-current="page">${escapeHtml(item.title)}</span>`
            : `<a href="${escapeHtml(href)}">${escapeHtml(item.title)}</a>`
        const children = item.children && item.children.length > 0 ? render(item.children) : ''
        return `<li>${link}${children}</li>`
      })
      .join('')}</ul>`
  return render(items)
}

/** A document with no script in it, in the site's own language and direction. */
function siteDocument(input: {
  title: string
  language: string | undefined
  body: string
  noIndex?: boolean
}): string {
  const { language, dir } = plainDirection(input.language)
  return `<!doctype html>
<html lang="${language}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
${input.noIndex ? '<meta name="robots" content="noindex, nofollow">' : ''}
<title>${escapeHtml(input.title)}</title>
<style>
body{font-family:system-ui,sans-serif;line-height:1.6;margin:0 auto;max-width:44rem;padding:1.5rem}
nav ul{display:flex;flex-wrap:wrap;gap:.75rem;list-style:none;padding:0}
nav ul ul{padding-inline-start:1rem}
article img{max-width:100%}
pre{overflow-x:auto;padding:.75rem;background:#f4f4f4}
blockquote{border-inline-start:3px solid #ccc;margin-inline-start:0;padding-inline-start:1rem;color:#444}
.hint{color:#555;font-size:.875rem}
footer{margin-top:2rem;border-top:1px solid #ddd;padding-top:.75rem;font-size:.875rem;color:#555}
form.site-search{margin:1rem 0;display:flex;gap:.5rem}
form.site-search input{flex:1;padding:.5rem;font:inherit}
form.site-search button{padding:.5rem 1rem;font:inherit}
</style>
</head>
<body>
${input.body}
</body>
</html>`
}

/** One switcher option as a plain link, a current marker or an unavailable note. */
export interface PlainLanguageOption {
  language: string
  name: string
  state: 'current' | 'available' | 'not_available'
  slug: string | null
}

/**
 * One site page as server-rendered reading matter: the menu, the search box
 * as a plain GET form, the language switcher as links, and the page itself.
 */
export function plainSiteHtml(input: {
  siteTitle: string
  pageTitle: string
  markdown: string
  nav: readonly PlainNavItem[]
  currentSlug: string | null
  /** Where one page link leads, e.g. /api/s/:publicId/plain. */
  basePath: string
  /** Where the search form's GET lands. */
  searchAction: string
  language?: string
  languages?: readonly PlainLanguageOption[]
  /** Served in another language than asked for (MSL-001 rule 3). */
  languageFallbackName?: string
  /** The access-mode line the footer states (SIT-003). */
  footerNote: string
  /** Words the page needs, so this module owns no interface language. */
  words: {
    searchPlaceholder: string
    searchButton: string
    languageUnavailable: string
    languageFallback: string
  }
}): string {
  const { language } = plainDirection(input.language)
  const nav = `<nav aria-label="${escapeHtml(input.siteTitle)}">${plainSiteNavHtml(input.nav, input.currentSlug, input.basePath)}</nav>`
  const search = `<form class="site-search" method="get" action="${escapeHtml(input.searchAction)}">
<label class="hint" for="q">${escapeHtml(input.words.searchPlaceholder)}</label>
<input id="q" name="q" type="search" minlength="${SITE_SEARCH_MIN_QUERY}" required>
<button type="submit">${escapeHtml(input.words.searchButton)}</button>
</form>`
  const switcher =
    input.languages && input.languages.length > 1
      ? `<p class="site-langs">${input.languages
          .map((option) => {
            if (option.state === 'current')
              return `<span aria-current="true" lang="${escapeHtml(option.language)}"><strong>${escapeHtml(option.name)}</strong></span>`
            if (option.state === 'available' && option.slug)
              return `<a href="${escapeHtml(`${input.basePath}?path=${encodeURIComponent(option.slug)}`)}" lang="${escapeHtml(option.language)}">${escapeHtml(option.name)}</a>`
            return `<span lang="${escapeHtml(option.language)}">${escapeHtml(option.name)} (${escapeHtml(input.words.languageUnavailable)})</span>`
          })
          .join(' ')}</p>`
      : ''
  const fallback = input.languageFallbackName
    ? `<p class="hint">${escapeHtml(input.words.languageFallback.replace('{language}', input.languageFallbackName))}</p>`
    : ''
  const body = `<header>
<h1>${escapeHtml(input.siteTitle)}</h1>
${nav}
${search}
${switcher}
${fallback}
</header>
<article>
${plainMarkdownToHtml(`# ${input.pageTitle}\n\n${input.markdown}`)}
</article>
<footer>${escapeHtml(input.footerNote)}</footer>`
  return siteDocument({ title: `${input.pageTitle} — ${input.siteTitle}`, language, body })
}

/** The results page a plain search GET lands on (NJS-002 rule 1). */
export function plainSiteSearchHtml(input: {
  siteTitle: string
  query: string
  hits: readonly SiteSearchHit[]
  /** True when the query was refused for being under the minimum length. */
  tooShort: boolean
  /** Said under the results when the scan stopped at its page cap. */
  partialNote?: string
  nav: readonly PlainNavItem[]
  basePath: string
  searchAction: string
  language?: string
  words: {
    title: string
    /** The scope statement: this site only (NAV-002 rule 5's stance). */
    scope: string
    resultsFor: string
    noResults: string
    tooShort: string
    searchPlaceholder: string
    searchButton: string
  }
}): string {
  const { language } = plainDirection(input.language)
  const search = `<form class="site-search" method="get" action="${escapeHtml(input.searchAction)}">
<label class="hint" for="q">${escapeHtml(input.words.searchPlaceholder)}</label>
<input id="q" name="q" type="search" value="${escapeHtml(input.query)}" minlength="${SITE_SEARCH_MIN_QUERY}" required>
<button type="submit">${escapeHtml(input.words.searchButton)}</button>
</form>`
  const outcome = input.tooShort
    ? `<p>${escapeHtml(input.words.tooShort.replace('{min}', String(SITE_SEARCH_MIN_QUERY)))}</p>`
    : input.hits.length === 0
      ? // No results says so and offers the navigation, never an empty page.
        `<p>${escapeHtml(input.words.noResults)}</p>${input.partialNote ? `<p class="hint">${escapeHtml(input.partialNote)}</p>` : ''}<nav>${plainSiteNavHtml(input.nav, null, input.basePath)}</nav>`
      : `<p>${escapeHtml(input.words.resultsFor.replace('{query}', input.query))}</p>
<p class="hint">${escapeHtml(input.words.scope)}</p>
${input.partialNote ? `<p class="hint">${escapeHtml(input.partialNote)}</p>` : ''}
<ul>${input.hits
          .map(
            (hit) =>
              `<li><a href="${escapeHtml(`${input.basePath}?path=${encodeURIComponent(hit.slug)}`)}">${escapeHtml(hit.title)}</a><br><span class="hint">${escapeHtml(hit.snippet)}</span></li>`,
          )
          .join('')}</ul>`
  const body = `<header>
<h1>${escapeHtml(input.siteTitle)}</h1>
${search}
</header>
<article>
<h2>${escapeHtml(input.words.title)}</h2>
${outcome}
</article>`
  return siteDocument({
    title: `${input.words.title} — ${input.siteTitle}`,
    language,
    body,
    noIndex: true,
  })
}

/**
 * The embed snippet (EMB-002 rules 1 and 4): one iframe, no key or secret in
 * it, and a `noscript` block that points at the canonical page, because an
 * embed that vanishes leaves a hole in someone else's page with no
 * explanation (NJS-002 rule 2).
 */
export function embedSnippetHtml(input: {
  /** The canonical page the embed shows, e.g. /f/:publicId or /s/:publicId. */
  url: string
  title: string
  height?: number
}): string {
  const height = input.height ?? 480
  const url = escapeHtml(input.url)
  const title = escapeHtml(input.title)
  return `<iframe src="${url}" title="${title}" loading="lazy" referrerpolicy="no-referrer" style="border:0;width:100%;height:${height}px"></iframe>
<noscript><p><a href="${url}" rel="nofollow noopener">${title}</a></p></noscript>`
}
