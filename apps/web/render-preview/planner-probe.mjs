/**
 * What is competing on a page, as numbers: the one probe the planner preset and the measurement
 * script both run, so the shot and the table cannot disagree.
 *
 * Passed to `page.evaluate`, so it must be self-contained (no imports, no closures).
 *
 *   panelsAboveFold            surfaces (a `section`/`.panel` not nested in another) on screen at load
 *   panelsFirstScreenAndHalf   the same count within the first 1.5 viewports of scroll
 *   panelsTotal                every surface on the page
 *   controls                   every interactive element on the page
 *   firstActionY/Label         the first enabled, non-nav control: how far down the page it starts
 *   typeAboveFold              distinct (font-size, font-weight) pairs on visible text above the fold
 *   docHeight                  the whole page, in CSS pixels
 */
export function measureInPage() {
  const doc = document.documentElement
  const inViewport = (rect) => rect.top < window.innerHeight && rect.bottom > 0
  const visible = (el) => {
    const rect = el.getBoundingClientRect()
    const style = getComputedStyle(el)
    return (
      rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
    )
  }

  const surfaces = [...document.querySelectorAll('main section, main .panel')].filter((el) => {
    if (!visible(el)) return false
    return !el.parentElement?.closest('main section, main .panel')
  })

  const interactive = [
    ...document.querySelectorAll(
      'main button, main a[href], main input, main select, main textarea, main [role=switch], main [role=button]',
    ),
  ].filter(visible)

  const firstActionEl = interactive
    .filter((el) => {
      if (el.closest('nav')) return false
      if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false
      if (el.matches('a[href]') && (el.getAttribute('href') || '').startsWith('#')) return false
      return true
    })
    .map((el) => ({ el, y: el.getBoundingClientRect().top + window.scrollY }))
    .sort((a, b) => a.y - b.y)[0]

  const walker = document.createTreeWalker(
    document.querySelector('main') || document.body,
    NodeFilter.SHOW_TEXT,
  )
  const voices = new Map()
  let node
  while ((node = walker.nextNode())) {
    const text = (node.textContent || '').trim()
    if (text.length < 2) continue
    const parent = node.parentElement
    if (!parent || !visible(parent)) continue
    if (!inViewport(parent.getBoundingClientRect())) continue
    const style = getComputedStyle(parent)
    const key = `${style.fontSize}/${style.fontWeight}`
    voices.set(key, (voices.get(key) || 0) + 1)
  }

  return {
    panelsAboveFold: surfaces.filter((el) => inViewport(el.getBoundingClientRect())).length,
    panelsFirstScreenAndHalf: surfaces.filter(
      (el) => el.getBoundingClientRect().top + window.scrollY < window.innerHeight * 1.5,
    ).length,
    panelsTotal: surfaces.length,
    controls: interactive.length,
    firstActionY: firstActionEl ? Math.round(firstActionEl.y) : null,
    firstActionLabel: firstActionEl
      ? (
          firstActionEl.el.getAttribute('aria-label') ||
          firstActionEl.el.textContent ||
          firstActionEl.el.getAttribute('placeholder') ||
          firstActionEl.el.tagName
        )
          .trim()
          .slice(0, 48)
      : null,
    typeAboveFold: voices.size,
    typeVoices: [...voices.entries()].sort((a, b) => b[1] - a[1]).map(([key, n]) => `${key}×${n}`),
    docHeight: Math.round(doc.scrollHeight),
    overflow: doc.scrollWidth - doc.clientWidth,
    lang: doc.lang,
    dir: doc.dir,
  }
}
