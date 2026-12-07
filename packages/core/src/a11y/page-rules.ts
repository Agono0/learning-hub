/**
 * Accessibility checks for one page body (spec 04 PGS-012).
 *
 * Five rules with stable ids: an image with no alt text, a heading level that jumps, a custom colour
 * pair that fails contrast, link text that says nothing ("click here" and its Arabic equivalents),
 * and a table with no header row. The checker reads the loaded markdown and returns findings; it
 * never blocks saving, and it never sends the body anywhere.
 *
 * AS-BUILT: `./wcag.ts` already owns the app-level contrast thresholds (`CONTRAST_THRESHOLDS`,
 * `checkWcagContrast`). This module reuses that check for page colours rather than restating it.
 */
// `takeBlockIdToken` lives in `./refs`. Through `../blocks/index` it came with the whole block
// engine: #4345 widened that barrel, and every page running these rules paid for the editor.
import { takeBlockIdToken } from '../blocks/refs'
import { checkWcagContrast } from './wcag'

export const A11Y_RULES = [
  'image-alt',
  'heading-jump',
  'contrast',
  'link-text',
  'table-header',
] as const
export type A11yRuleId = (typeof A11Y_RULES)[number]

/** A page with more findings than this shows the first 100, grouped, plus the total. */
export const A11Y_MAX_FINDINGS_SHOWN = 100
export const A11Y_LARGE_PAGE_FINDINGS = 500

export interface A11yFinding {
  rule: A11yRuleId
  /** 1-based line in the body, for the reader to place the finding. */
  line: number
  /**
   * The block the finding belongs to, taken from the `^id` token that closes that block, or null
   * when the block has no id. A jump uses the block id, never the line number.
   */
  blockId: string | null
  /** The text the finding is about, trimmed so a panel row stays one line. */
  text: string
  /** What is wrong, as a value the message text fills in. */
  detail: string
}

export interface A11yGroup {
  rule: A11yRuleId
  count: number
  findings: A11yFinding[]
}

export interface A11yReport {
  total: number
  shown: number
  truncated: boolean
  groups: A11yGroup[]
}

/** Link text that names nothing. The Arabic list matters as much as the English one. */
const VAGUE_LINK_TEXT = new Set([
  'click here',
  'here',
  'read more',
  'more',
  'this link',
  'link',
  'اضغط هنا',
  'انقر هنا',
  'هنا',
  'اقرأ المزيد',
  'المزيد',
  'هذا الرابط',
])

/** A custom colour pair the caller found on a block, innermost background last in `backgrounds`. */
export interface A11yColorBlock {
  line: number
  /** The block the colours were read from, so a jump can land on it. */
  blockId?: string | null
  text: string
  foreground: string
  /** The background stack from the outermost to the innermost; a callout inside a callout adds one. */
  backgrounds: string[]
}

/** `#rgb` or `#rrggbb` to 0..255 channels, or null when the value is not a hex colour. */
export function pageParseHexColor(value: string): [number, number, number] | null {
  const hex = value.trim().replace(/^#/, '')
  if (hex.length === 3) {
    const [r, g, b] = hex.split('')
    return [parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16)]
  }
  if (hex.length === 6) {
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ]
  }
  return null
}

function channelLuminance(channel: number): number {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function pageRelativeLuminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b)
}

/** The contrast ratio between two colours, 1 to 21, or null when either is not a hex colour. */
export function pageContrastRatio(foreground: string, background: string): number | null {
  const fg = pageParseHexColor(foreground)
  const bg = pageParseHexColor(background)
  if (!fg || !bg) return null
  const a = pageRelativeLuminance(fg)
  const b = pageRelativeLuminance(bg)
  const [light, dark] = a > b ? [a, b] : [b, a]
  return (light + 0.05) / (dark + 0.05)
}

/**
 * The colour a reader actually sees behind text: the innermost background that paints something.
 * `transparent`, `inherit` and an empty value let the layer below show through, so a callout inside
 * a callout resolves to the callout colour, not to the page default.
 */
export function effectiveBackground(backgrounds: string[]): string | null {
  for (let i = backgrounds.length - 1; i >= 0; i -= 1) {
    const value = backgrounds[i]?.trim() ?? ''
    if (value === '' || value === 'transparent' || value === 'inherit') continue
    if (pageParseHexColor(value)) return value
  }
  return null
}

/**
 * The block id for a 1-based line: a block closes with its `^id` token, so the token is usually on
 * a later line of the same block. Look forward to the end of the block first (a blank line ends it),
 * then backward, which covers a token written above its text.
 */
function blockIdFor(lines: string[], line: number): string | null {
  for (let i = line - 1; i < lines.length; i += 1) {
    const current = lines[i] ?? ''
    if (i > line - 1 && current.trim() === '') break
    const id = takeBlockIdToken(current).id
    if (id) return id
  }
  for (let i = line - 2; i >= 0; i -= 1) {
    const current = lines[i] ?? ''
    if (current.trim() === '') break
    const id = takeBlockIdToken(current).id
    if (id) return id
  }
  return null
}

/** Fenced code is not prose, so a rule never fires inside it. */
function fencedLines(markdown: string): boolean[] {
  const lines = markdown.split('\n')
  const fenced: boolean[] = []
  let inside = false
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced.push(true)
      inside = !inside
      continue
    }
    fenced.push(inside)
  }
  return fenced
}

/**
 * Run every rule over the body. Findings keep line order inside a rule and rules keep the order of
 * {@link A11Y_RULES}, so the panel reads the same way twice.
 */
export function checkPageA11y(input: { markdown: string; colors?: A11yColorBlock[] }): A11yReport {
  const lines = input.markdown.split('\n')
  const fenced = fencedLines(input.markdown)
  const findings: A11yFinding[] = []

  let lastHeadingLevel = 0
  for (let i = 0; i < lines.length; i += 1) {
    if (fenced[i]) continue
    const line = lines[i]
    const at = i + 1

    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      if (lastHeadingLevel > 0 && level > lastHeadingLevel + 1) {
        findings.push({
          rule: 'heading-jump',
          line: at,
          blockId: blockIdFor(lines, at),
          text: heading[2].trim(),
          detail: `${lastHeadingLevel} to ${level}`,
        })
      }
      lastHeadingLevel = level
    }

    for (const image of line.matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g)) {
      if (image[1].trim() === '') {
        findings.push({
          rule: 'image-alt',
          line: at,
          blockId: blockIdFor(lines, at),
          text: image[2].trim(),
          detail: 'empty',
        })
      }
    }

    for (const link of line.matchAll(/(^|[^!])\[([^\]]+)\]\(([^)]*)\)/g)) {
      const text = link[2].trim()
      if (VAGUE_LINK_TEXT.has(text.toLowerCase())) {
        findings.push({
          rule: 'link-text',
          line: at,
          blockId: blockIdFor(lines, at),
          text,
          detail: link[3].trim(),
        })
      }
    }

    // A table is a run of `|` rows; its first row must be followed by a header separator row.
    if (/^\s*\|/.test(line) && !/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) {
      const previous = lines[i - 1] ?? ''
      if (!/^\s*\|/.test(previous)) {
        findings.push({
          rule: 'table-header',
          line: at,
          blockId: blockIdFor(lines, at),
          text: line.trim().slice(0, 80),
          detail: 'no-header-row',
        })
      }
    }
  }

  for (const block of input.colors ?? []) {
    if (fenced[block.line - 1]) continue
    const background = effectiveBackground(block.backgrounds)
    if (!background) continue
    const ratio = pageContrastRatio(block.foreground, background)
    if (ratio === null) continue
    if (!checkWcagContrast(ratio, 'AA')) {
      findings.push({
        rule: 'contrast',
        line: block.line,
        blockId: block.blockId ?? blockIdFor(lines, block.line),
        text: block.text.trim().slice(0, 80),
        detail: ratio.toFixed(2),
      })
    }
  }

  const ordered = [...findings].sort((a, b) => {
    const rule = A11Y_RULES.indexOf(a.rule) - A11Y_RULES.indexOf(b.rule)
    return rule === 0 ? a.line - b.line : rule
  })
  const groups: A11yGroup[] = A11Y_RULES.map((rule) => {
    const all = ordered.filter((f) => f.rule === rule)
    return { rule, count: all.length, findings: all }
  }).filter((group) => group.count > 0)

  const total = ordered.length
  if (total <= A11Y_LARGE_PAGE_FINDINGS) {
    return { total, shown: total, truncated: false, groups }
  }
  // A very long list stops being a list: keep the first 100 in rule order and report the total.
  let left = A11Y_MAX_FINDINGS_SHOWN
  const capped = groups
    .map((group) => {
      const take = group.findings.slice(0, Math.max(0, left))
      left -= take.length
      return { ...group, findings: take }
    })
    .filter((group) => group.findings.length > 0)
  return { total, shown: A11Y_MAX_FINDINGS_SHOWN, truncated: true, groups: capped }
}
