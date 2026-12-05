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
        .flatMap((tag) => tagBlocks(s, tag))
        .filter((b) => {
          if (!/text-(red|rose|danger)|border-rose|bg-rose|bg-red/.test(b.text)) return false
          if (/\brole\s*=|aria-live|aria-atomic|\{\.\.\./.test(b.text)) return false
          const after = s.slice(b.index + b.text.length, b.index + b.text.length + 160)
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
  'app/canvas/page.tsx': { 'click-needs-keyboard': 1 },
  'app/decks/page.tsx': { 'error-text-needs-alert': 3 },
  'app/mindmap/page.tsx': { 'click-needs-keyboard': 1 },
  'app/online/page.tsx': { 'click-needs-keyboard': 1 },
  'app/schedule/page.tsx': { 'click-needs-keyboard': 2 },
  'app/settings/page.tsx': { 'error-text-needs-alert': 1, 'external-link-rel': 1 },
  'app/settings/storage/page.tsx': { 'error-text-needs-alert': 1 },
  'app/sleep-tmr/page.tsx': { 'error-text-needs-alert': 1 },
  'src/components/AdaptiveExamStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/AnchoredInstructionStudio.tsx': {
    'click-needs-keyboard': 1,
    'error-text-needs-alert': 1,
  },
  'src/components/ArgumentationStudio.tsx': { 'click-needs-keyboard': 3 },
  'src/components/Bookmarks.tsx': { 'error-text-needs-alert': 1 },
  'src/components/CollaborativeScriptsStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/ComplexProblemSolvingStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/ContrastingCasesStudio.tsx': { 'click-needs-keyboard': 2 },
  'src/components/CounterfactualStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/CourseOutlinePanel.tsx': { 'error-text-needs-alert': 2 },
  'src/components/CoveragePaceCard.tsx': { 'error-text-needs-alert': 1 },
  'src/components/DeckDoctorSheet.tsx': { 'error-text-needs-alert': 2 },
  'src/components/DeliberatePracticeStudio.tsx': { 'error-text-needs-alert': 1 },
  'src/components/DesirableDifficultyStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/DualCodingStudio.tsx': { 'click-needs-keyboard': 2 },
  'src/components/DynamicAssessmentStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/InquiryStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/ModelInquiryStudio.tsx': { 'click-needs-keyboard': 2 },
  'src/components/OntologicalShiftStudio.tsx': { 'click-needs-keyboard': 4 },
  'src/components/PeerInstructionStudio.tsx': { 'click-needs-keyboard': 4 },
  'src/components/ProductiveFailureStudio.tsx': { 'click-needs-keyboard': 2 },
  'src/components/PushSettingsPanel.tsx': { 'error-text-needs-alert': 1 },
  'src/components/QuickReviewWidget.tsx': { 'error-text-needs-alert': 1 },
  'src/components/SchemaDistillationStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/SelfExplanationStudio.tsx': { 'click-needs-keyboard': 2 },
  'src/components/SocraticDialecticStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/SyncDiagnosticsPanel.tsx': { 'error-text-needs-alert': 2 },
  'src/components/SystemDynamicsStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/TagPane.tsx': { 'error-text-needs-alert': 1 },
  'src/components/ThresholdStudio.tsx': { 'click-needs-keyboard': 1 },
  'src/components/VaultHealthStudio.tsx': { 'error-text-needs-alert': 1 },
  'src/components/WorkspaceRegionDialog.tsx': { 'error-text-needs-alert': 1 },
  'src/components/ambient/MixerPanel.tsx': { 'icon-button-name': 1 },
  'src/components/automations/RulesPanel.tsx': { 'error-text-needs-alert': 1 },
  'src/components/designer/EntityPicker.tsx': { 'click-needs-keyboard': 1 },
  'src/components/designer/SettingsSearch.tsx': { 'click-needs-keyboard': 1 },
  'src/components/exam-profiles/ExamSittingStudio.tsx': { 'error-text-needs-alert': 1 },
  'src/components/pages/LinksPanel.tsx': { 'error-text-needs-alert': 1 },
  'src/components/pages/designer/SelectableBlock.tsx': { 'click-needs-keyboard': 1 },
  'src/components/template-studio/TemplateEditor.tsx': { 'click-needs-keyboard': 1 },
  'src/ui/DeliberatePracticeHUD.tsx': { 'error-text-needs-alert': 1 },
  'src/ui/FeynmanExplanationCard.tsx': { 'click-needs-keyboard': 1 },
  'src/ui/ToulminArgumentHUD.tsx': { 'click-needs-keyboard': 1 },
}
