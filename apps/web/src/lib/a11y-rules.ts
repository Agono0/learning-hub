/**
 * Static accessibility rules over component source (spec 22/06 REL-701). The
 * rule list is data. A rule that cannot pass yet goes in KNOWN_EXCEPTIONS with
 * a reason and a date, and the list is capped so it cannot grow into a
 * permanent allow list. Source-level only: it complements the rendered axe run.
 */
export interface A11yRule {
  id: string
  summary: string
  /** Returns the 1-based line numbers that break the rule in `source`. */
  check: (source: string) => number[]
}

const lineOf = (source: string, index: number): number => source.slice(0, index).split('\n').length

function tagBlocks(source: string, tag: string): Array<{ text: string; index: number }> {
  const out: Array<{ text: string; index: number }> = []
  const re = new RegExp(`<${tag}\\b`, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    // The opening tag ends at the first '>' that is not part of '=>' or inside braces.
    let depth = 0
    let i = m.index + m[0].length
    for (; i < source.length; i++) {
      const c = source[i]
      if (c === '{') depth++
      else if (c === '}') depth--
      else if (c === '>' && depth === 0 && source[i - 1] !== '=') break
    }
    out.push({ text: source.slice(m.index, i + 1), index: m.index })
  }
  return out
}

/** A reduced-motion check, in any of the forms this app asks for it. */
const MOTION_GUARD =
  /motionOK\(|prefersReducedMotion|useReducedMotion|prefersStillness|useStillness|matchMedia\(\s*['"]\(prefers-reduced-motion/

/** The braces enclosing `index`, innermost first, up to `levels` of nesting. */
function enclosingBlocks(source: string, index: number, levels = 3): Array<[number, number]> {
  const out: Array<[number, number]> = []
  let from = index
  for (let level = 0; level < levels; level++) {
    let depth = 0
    let start = -1
    for (let k = from - 1; k >= 0; k--) {
      const c = source[k]
      if (c === '}') depth++
      else if (c === '{') {
        if (depth === 0) {
          start = k
          break
        }
        depth--
      }
    }
    if (start < 0) break
    let d = 0
    let end = source.length
    for (let k = start; k < source.length; k++) {
      const c = source[k]
      if (c === '{') d++
      else if (c === '}') {
        d--
        if (d === 0) {
          end = k
          break
        }
      }
    }
    out.push([start, end])
    from = start
  }
  return out
}

/**
 * Whether the code around `index` asks about reduced motion before it scrolls. Call-site level on
 * purpose: a file that guards one scroll and not the next is the defect this rule exists for, and a
 * whole-file check read as coverage while missing exactly that.
 */
function motionGuarded(source: string, index: number): boolean {
  return enclosingBlocks(source, index).some(([a, b]) => MOTION_GUARD.test(source.slice(a, b)))
}

export const A11Y_RULES: readonly A11yRule[] = [
  {
    id: 'img-alt',
    summary: 'Every image has a text alternative (alt="" marks it decorative).',
    check: (s) =>
      tagBlocks(s, 'img')
        .filter((b) => !/\balt\s*=/.test(b.text) && !/\{\.\.\./.test(b.text))
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'no-positive-tabindex',
    summary: 'No element sets tabIndex above zero.',
    check: (s) => {
      const out: number[] = []
      const re = /tabIndex\s*=\s*\{?\s*["']?(\d+)/g
      let m: RegExpExecArray | null
      while ((m = re.exec(s))) if (Number(m[1]) > 0) out.push(lineOf(s, m.index))
      return out
    },
  },
  {
    id: 'click-needs-keyboard',
    summary:
      'A non-interactive element with onClick needs role, tabIndex and a key handler, or must be a real button. Backdrops, stopPropagation wrappers and elements marked data-a11y-pointer-shortcut="reason" are exempt.',
    check: (s) =>
      ['div', 'span', 'li', 'td', 'tr', 'p', 'section', 'article']
        .flatMap((tag) => tagBlocks(s, tag))
        .filter((b) => {
          if (!/\bonClick\s*=/.test(b.text) || /\{\.\.\./.test(b.text)) return false
          if (/aria-hidden|data-a11y-pointer-shortcut=/.test(b.text)) return false
          if (/stopPropagation|target\s*===\s*e\.currentTarget|currentTarget\s*===/.test(b.text))
            return false
          if (/backdropDismisses|onClick=\{onClose\}/.test(b.text)) return false
          const keyed = /\bonKeyDown\s*=|\bonKeyUp\s*=/.test(b.text)
          return !(/\brole\s*=/.test(b.text) && /\btabIndex\s*=/.test(b.text) && keyed)
        })
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'external-link-rel',
    summary: 'A link that opens a new tab carries rel="noopener" (noreferrer implies it).',
    check: (s) =>
      tagBlocks(s, 'a')
        .filter(
          (b) =>
            /target\s*=\s*["']_blank["']/.test(b.text) &&
            !/noopener|noreferrer/.test(b.text) &&
            !/\{\.\.\./.test(b.text),
        )
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'icon-button-name',
    summary: 'A button that holds only an icon has an aria-label, aria-labelledby or title.',
    check: (s) =>
      tagBlocks(s, 'button')
        .filter((b) => {
          if (/aria-label|aria-labelledby|title\s*=|\{\.\.\./.test(b.text)) return false
          const end = s.indexOf('</button>', b.index + b.text.length)
          if (end < 0) return false
          const body = s.slice(b.index + b.text.length, end)
          if (!/<svg\b|<[A-Z][A-Za-z0-9]*\b/.test(body)) return false
          const withoutIcons = body
            .replace(/<[A-Z][A-Za-z0-9.]*\b[^>]*\/>/g, '')
            .replace(/<[^>]+>/g, '')
          return withoutIcons.trim() === ''
        })
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'error-text-needs-alert',
    summary:
      'Error text that appears after an action (red text showing an error, failure or message value) sits in an element with role="alert" or aria-live, or inside one, so a screen reader hears it.',
    check: (s) =>
      ['p', 'div', 'span', 'li']
        .flatMap((tag) => tagBlocks(s, tag).map((b) => ({ ...b, tag })))
        .filter((b) => {
          if (!/text-(red|rose|danger)|border-rose|bg-rose|bg-red/.test(b.text)) return false
          if (/\brole\s*=|aria-live|aria-atomic|\{\.\.\./.test(b.text)) return false
          // Self-closing decoration has no error content. Never borrow an error
          // variable from a sibling or from beyond this element's closing tag.
          if (/\/\s*>$/.test(b.text)) return false
          const start = b.index + b.text.length
          const end = s.indexOf(`</${b.tag}>`, start)
          const after = s.slice(start, end < 0 ? start : Math.min(end, start + 160))
          if (!/\{[^}]*(error|err\b|message|fail)/i.test(after)) return false
          // Already inside a live region opened shortly above.
          return !/role=["'](alert|status)["']|aria-live/.test(
            s.slice(Math.max(0, b.index - 260), b.index),
          )
        })
        .map((b) => lineOf(s, b.index)),
  },
  {
    id: 'smooth-scroll-needs-guard',
    summary:
      'A script-driven smooth scroll checks reduced motion at the call, not somewhere in the file: the CSS reduced-motion rule does not override a smooth behavior passed from script. Write behavior: motionOK() ? "smooth" : "auto", or return early when !motionOK().',
    check: (s) => {
      const out: number[] = []
      const re = /behavior\s*:\s*['"]smooth['"]/g
      let m: RegExpExecArray | null
      while ((m = re.exec(s))) if (!motionGuarded(s, m.index)) out.push(lineOf(s, m.index))
      return out
    },
  },
  {
    id: 'modal-needs-trap',
    summary:
      'A file that claims aria-modal="true" also renders the kit FocusTrap or calls useModalOverlay: a modal promise without a trap leaves the page reachable by Tab, so the screen reader is told the page is gone while the keyboard can still walk it.',
    check: (s) => {
      const out: number[] = []
      const re = /aria-modal\s*=\s*["']true["']/g
      let m: RegExpExecArray | null
      while ((m = re.exec(s))) out.push(lineOf(s, m.index))
      if (out.length === 0) return []
      return /FocusTrap|useModalOverlay/.test(s) ? [] : out
    },
  },
  {
    id: 'english-name-needs-lang',
    summary:
      'One rule, stated once (#5244): prose in an accessible name is a catalog key, and a name that must stay English is a brand name and belongs in the BRAND_ALLOWLIST with its reason. This rule covers the second case only - an English name on a plain element carries lang="en" so an Arabic screen reader switches voice for it instead of reading it as Arabic - and it does not ask for that attribute on prose, because prose should not be English here at all. Translated names (a braced expression or t(...)) are not scanned; neither are kit components, which have to forward the attribute themselves.',
    check: (s) =>
      [
        'button',
        'div',
        'section',
        'span',
        'input',
        'select',
        'textarea',
        'svg',
        'canvas',
        'a',
        'ul',
        'ol',
        'li',
        'form',
        'table',
        'nav',
        'aside',
        'main',
        'header',
        'footer',
        'figure',
        'label',
        'p',
        'dialog',
        'img',
      ]
        .flatMap((tag) => tagBlocks(s, tag))
        .filter((b) => /aria-label\s*=\s*"[A-Za-z][^"]*"/.test(b.text) && !/\blang\s*=/.test(b.text))
        .map((b) => lineOf(s, b.index)),
  },
]

export interface KnownException {
  rule: string
  file: string
  reason: string
  /** YYYY-MM-DD the exception was recorded. */
  since: string
}

export const MAX_KNOWN_EXCEPTIONS = 10
export const KNOWN_EXCEPTIONS: readonly KnownException[] = []

/**
 * Findings that already exist in files an open PR is editing, counted per rule
 * and file. A ratchet: the count may only fall. The static test fails when a
 * file gains a finding, and also when it fixes one without lowering the number
 * here, so the list shrinks with the fixes. This is separate from
 * KNOWN_EXCEPTIONS, which is a short capped list of accepted cases.
 */
export const BASELINE: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  'src/components/designer/EntityPicker.tsx': { 'click-needs-keyboard': 1 },
  'src/components/designer/SettingsSearch.tsx': { 'click-needs-keyboard': 1 },
  // English accessible names that stay English. `check:a11y-labels` forbids `lang="en"` on an
  // element that already has an accessible name - its remedy is a catalog key, or a BRAND_ALLOWLIST
  // entry with the reason the name must stay English - and that gate already baselines each of these
  // literals in scripts/aria-label-baseline.json. Removing the attribute therefore satisfied one
  // gate and made `english-name-needs-lang` fire on the same element, which is how this list grew
  // from two entries to twenty in one landing. Recording them here is the measurement, not the fix:
  // the fix is to translate these names, and it is tracked in #6778.
  'src/components/CalendarSubscriptions.tsx': { 'english-name-needs-lang': 1 },
  'src/components/DualCodingAnalyzer.tsx': { 'english-name-needs-lang': 1 },
  'src/components/EmergencyDialerTile.tsx': { 'english-name-needs-lang': 1 },
  'src/components/MaxFocusReportCard.tsx': { 'english-name-needs-lang': 2 },
  'src/components/PlatformCapabilitiesPanel.tsx': { 'english-name-needs-lang': 4 },
  'src/components/PlatformLinksPanel.tsx': { 'english-name-needs-lang': 1 },
  'src/components/PretestingLab.tsx': { 'english-name-needs-lang': 2 },
  'src/components/TonightConsolidationPanel.tsx': { 'english-name-needs-lang': 3 },
  'src/components/VaultSearch.tsx': { 'english-name-needs-lang': 1 },
  'src/components/journal/StudyLogPanel.tsx': { 'english-name-needs-lang': 5 },
  'src/components/pages/ShareDialog.tsx': { 'english-name-needs-lang': 1 },
  'src/components/share/AdvancedPanel.tsx': { 'english-name-needs-lang': 3 },
  'src/ui/FeedbackStudioHUD.tsx': { 'english-name-needs-lang': 1 },
  'src/ui/LeitnerBox.tsx': { 'english-name-needs-lang': 1 },
  'src/ui/MetacognitiveCalibrationLivePanel.tsx': { 'english-name-needs-lang': 1 },
  'app/elaborative-interrogation/page.tsx': { 'english-name-needs-lang': 1 },
  'app/graph/page.tsx': { 'english-name-needs-lang': 1 },
  'app/palace-3d/page.tsx': { 'english-name-needs-lang': 1 },
}
