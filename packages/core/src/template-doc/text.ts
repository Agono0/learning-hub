/**
 * Text runs and language (VTB-131). Rich text is a list of runs, each with a
 * language tag, so mixed Arabic and English renders with the right direction
 * and font. Links are an internal page or https only.
 */
import { z } from 'zod'

export const TEXT_LIMITS = { maxRunChars: 20000, maxRunsPerNode: 100 } as const

export const MARK_TYPES = ['bold', 'italic', 'code', 'highlight', 'link'] as const

const markSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('bold') }).strict(),
  z.object({ type: z.literal('italic') }).strict(),
  z.object({ type: z.literal('code') }).strict(),
  z.object({ type: z.literal('highlight') }).strict(),
  z.object({ type: z.literal('link'), href: z.string().min(1).max(2000) }).strict(),
])

export const textRunSchema = z
  .object({
    text: z.string().max(TEXT_LIMITS.maxRunChars),
    /** BCP 47 tag. Missing means the template language. */
    lang: z
      .string()
      .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/)
      .optional(),
    marks: z.array(markSchema).max(8).default([]),
  })
  .strict()
export type TextRun = z.infer<typeof textRunSchema>

export const textRunsSchema = z.array(textRunSchema).max(TEXT_LIMITS.maxRunsPerNode)

/** Internal link form: `page:<pageId>`. */
const INTERNAL = /^page:[A-Za-z0-9_-]{1,40}$/

/** Is a link target allowed? Internal page or https. Everything else is not. */
export function isSafeLink(href: string): boolean {
  if (INTERNAL.test(href)) return true
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return false
  }
  return url.protocol === 'https:' && url.hostname.length > 0
}

export interface RunProblem {
  index: number
  message: string
}

/** Validate runs: limits and link schemes. Returns problems, empty when fine. */
export function checkRuns(runs: readonly TextRun[]): RunProblem[] {
  const out: RunProblem[] = []
  if (runs.length > TEXT_LIMITS.maxRunsPerNode) {
    out.push({ index: -1, message: `at most ${TEXT_LIMITS.maxRunsPerNode} runs per node` })
  }
  runs.forEach((r, index) => {
    if (r.text.length > TEXT_LIMITS.maxRunChars) {
      out.push({ index, message: `run is over ${TEXT_LIMITS.maxRunChars} characters` })
    }
    for (const m of r.marks) {
      if (m.type === 'link' && !isSafeLink(m.href)) {
        out.push({ index, message: `unsafe link target "${m.href.slice(0, 40)}"` })
      }
    }
  })
  return out
}

export type Direction = 'ltr' | 'rtl'

const RTL_RANGES: [number, number][] = [
  [0x0590, 0x08ff],
  [0xfb1d, 0xfdff],
  [0xfe70, 0xfeff],
  [0x10800, 0x10fff],
  [0x1e800, 0x1efff],
]

function isRtlChar(cp: number): boolean {
  return RTL_RANGES.some(([a, b]) => cp >= a && cp <= b)
}

function isLetter(ch: string): boolean {
  return /\p{L}/u.test(ch)
}

/**
 * Direction of a text from its first strong character (the Unicode bidi
 * "first strong" rule). Text with no letters takes the fallback.
 */
export function detectDirection(text: string, fallback: Direction = 'ltr'): Direction {
  for (const ch of text) {
    if (!isLetter(ch)) continue
    return isRtlChar(ch.codePointAt(0) as number) ? 'rtl' : 'ltr'
  }
  return fallback
}

/** Direction of a run: its language when known, else the first strong character. */
export function runDirection(run: TextRun, templateDirection: Direction = 'ltr'): Direction {
  if (run.lang) {
    const primary = run.lang.split('-')[0].toLowerCase()
    if (['ar', 'fa', 'he', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv'].includes(primary)) return 'rtl'
    return detectDirection(run.text, 'ltr')
  }
  return detectDirection(run.text, templateDirection)
}

/** Plain text of a run list, for search and accessibility names. */
export function runsToPlainText(runs: readonly TextRun[]): string {
  return runs.map((r) => r.text).join('')
}
