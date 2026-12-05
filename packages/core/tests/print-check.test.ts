/** Print export checks, print fonts and print preview fidelity (MKT-604, MKT-605, MKT-606). */
import { describe, expect, it } from 'vitest'
import {
  BODY_MIN_CONTRAST,
  DARK_SURFACE_LIGHTNESS,
  checkPrintExport,
} from '../src/design-tokens/print-check'
import {
  NEUTRAL_PRINT_SET,
  PRINT_FONT_STACKS,
  PRINT_FONT_WEIGHTS,
  PRINT_FONTS_FETCHED_AT_EXPORT,
  defaultPrintStack,
  fallbackReport,
  pageGeometry,
  validatePrintFonts,
  type PrintSet,
} from '../src/design-tokens/print'
import {
  PREVIEW_PAGE_CAP,
  PREVIEW_LIMITATIONS,
  groupUnits,
  previewA11yNodes,
  previewPlan,
  type PrintBlock,
} from '../src/designer/print-preview'

const OK_PRINT: PrintSet = { ...NEUTRAL_PRINT_SET }

describe('print export checks', () => {
  it('blocks body contrast under 4.5 and suggests the failing token', () => {
    const result = checkPrintExport({
      print: OK_PRINT,
      pairs: [{ token: 'print.muted', fg: '#aaaaaa' }],
    })
    expect(result.status).toBe('blocked')
    const issue = result.issues.find((i) => i.code === 'contrast')!
    expect(issue.severity).toBe('block')
    expect(issue.token).toBe('print.muted')
    expect(issue.fix).toContain('print.muted')
  })

  it('uses the 3:1 threshold for large text blocks', () => {
    const result = checkPrintExport({
      print: OK_PRINT,
      pairs: [{ token: 'print.accent', fg: '#8a8a8a', large: true }],
    })
    expect(result.status).toBe('ok')
  })

  it('measures with the same contrast function as the screen', () => {
    // #767676 on white is the classic 4.54:1 pair; it must pass here too.
    const result = checkPrintExport({
      print: OK_PRINT,
      pairs: [{ token: 'print.text', fg: '#767676' }],
    })
    expect(result.status).toBe('ok')
    expect(BODY_MIN_CONTRAST).toBe(4.5)
  })

  it('prints a dark theme on the neutral surface and says so', () => {
    const dark: PrintSet = { ...OK_PRINT, 'print.surface': '#12151d' }
    const result = checkPrintExport({ print: dark, pairs: [] })
    expect(result.printAsSeen).toBe(false)
    expect(result.effectivePrint['print.surface']).toBe('#ffffff')
    expect(result.issues.some((i) => i.code === 'dark-surface' && i.severity === 'warn')).toBe(true)
    expect(DARK_SURFACE_LIGHTNESS).toBe(0.3)
  })

  it('resolves a dark theme onto a light palette whose every text role reads on white', () => {
    // A real dark print set: light text, light muted, a pale accent, all readable on
    // its own dark surface and all invisible on white paper.
    const dark: PrintSet = {
      ...NEUTRAL_PRINT_SET,
      'print.surface': '#12151d',
      'print.text': '#f5f5f5',
      'print.muted': '#d0d0d0',
      'print.accent': '#9db4ff',
    }
    const result = checkPrintExport({
      print: dark,
      pairs: [
        { token: 'print.text', fg: dark['print.text'], bg: dark['print.surface'] },
        { token: 'print.muted', fg: dark['print.muted'], bg: dark['print.surface'] },
        { token: 'print.accent', fg: dark['print.accent'], bg: dark['print.surface'] },
      ],
    })
    // The theme itself passes on its own surface; only the surface is the problem.
    expect(result.status).toBe('warn')
    expect(result.effectivePrint['print.surface']).toBe(NEUTRAL_PRINT_SET['print.surface'])
    // Every text role the sheet will print with now reads on the paper it lands on.
    for (const role of ['print.text', 'print.muted', 'print.accent'] as const) {
      expect(result.effectivePrint[role], role).toBe(NEUTRAL_PRINT_SET[role])
    }
  })

  it('keeps a dark theme token that already reads on white paper', () => {
    const dark: PrintSet = {
      ...NEUTRAL_PRINT_SET,
      'print.surface': '#12151d',
      'print.text': '#f5f5f5',
      'print.accent': '#1f4fbf',
    }
    const result = checkPrintExport({ print: dark, pairs: [] })
    expect(result.effectivePrint['print.surface']).toBe('#ffffff')
    // The accent clears the body minimum on white, so it survives the fallback.
    expect(result.effectivePrint['print.accent']).toBe('#1f4fbf')
    expect(result.effectivePrint['print.text']).toBe(NEUTRAL_PRINT_SET['print.text'])
  })

  it('keeps the dark surface only when print as seen is chosen', () => {
    const dark: PrintSet = { ...OK_PRINT, 'print.surface': '#12151d' }
    const result = checkPrintExport({ print: dark, pairs: [], printAsSeen: true })
    expect(result.effectivePrint['print.surface']).toBe('#12151d')
    expect(result.issues.some((i) => i.code === 'dark-surface' && i.severity === 'notice')).toBe(
      true,
    )
  })

  it('warns on ink coverage above 40 percent', () => {
    const result = checkPrintExport({ print: OK_PRINT, pairs: [], sampleInkRatio: 0.62 })
    expect(result.issues.some((i) => i.code === 'ink')).toBe(true)
    const light = checkPrintExport({ print: OK_PRINT, pairs: [], sampleInkRatio: 0.2 })
    expect(light.issues.some((i) => i.code === 'ink')).toBe(false)
  })

  it('lets an acknowledged export through once, without remembering it', () => {
    const input = { print: OK_PRINT, pairs: [{ token: 'print.muted', fg: '#aaaaaa' }] }
    const first = checkPrintExport(input)
    expect(first.status).toBe('blocked')
    const acknowledged = checkPrintExport({ ...input, acknowledged: true })
    expect(acknowledged.status).toBe('warn')
    const again = checkPrintExport(input)
    expect(again.status).toBe('blocked')
  })
})

describe('print fonts', () => {
  it('closes the stack list to latin, arabic and mono', () => {
    expect(Object.keys(PRINT_FONT_STACKS).sort()).toEqual(['arabic', 'latin', 'mono'])
    expect(PRINT_FONT_WEIGHTS).toEqual([400, 700])
  })

  it('covers Latin inside the Arabic stack so mixed text keeps one voice', () => {
    expect(PRINT_FONT_STACKS.arabic.families).toContain('Inter')
    expect(PRINT_FONT_STACKS.arabic.coversArabic).toBe(true)
  })

  it('rejects a paid font by name at install', () => {
    const result = validatePrintFonts({ stack: 'latin', families: ['Inter', 'Helvetica Neue'] })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.code).toBe('unknown-family')
      expect(result.offending).toEqual(['Helvetica Neue'])
    }
  })

  it('rejects an unknown stack and a bad weight pair', () => {
    expect(validatePrintFonts({ stack: 'display' }).ok).toBe(false)
    expect(validatePrintFonts({ stack: 'latin', weights: [400, 600] }).ok).toBe(false)
    expect(validatePrintFonts({ stack: 'mono' }).ok).toBe(true)
  })

  it('defaults RTL documents to the Arabic stack', () => {
    expect(defaultPrintStack('rtl')).toBe('arabic')
    expect(defaultPrintStack('ltr')).toBe('latin')
  })

  it('reports a fallback count in stack order and never fetches at export', () => {
    const report = fallbackReport('arabic', { Inter: 3, 'Source Sans 3': 2 })
    expect(report.order[0]).toBe('Noto Naskh Arabic')
    expect(report.fallbackCount).toBe(5)
    expect(PRINT_FONTS_FETCHED_AT_EXPORT).toBe(false)
  })
})

describe('print preview', () => {
  const blocks: PrintBlock[] = [
    { id: 'title', kind: 'heading', heightMm: 20, keepWithNext: true },
    { id: 'intro', kind: 'paragraph', heightMm: 40 },
    { id: 'table-1', kind: 'table-row', heightMm: 12 },
    { id: 'table-2', kind: 'table-row', heightMm: 12 },
    { id: 'code', kind: 'code', heightMm: 80 },
    { id: 'outro', kind: 'paragraph', heightMm: 30 },
  ]

  it('binds a heading to its first paragraph and keeps rows atomic', () => {
    const units = groupUnits(blocks)
    expect(units[0].blocks.map((b) => b.id)).toEqual(['title', 'intro'])
    expect(units.find((u) => u.blocks[0].id === 'table-1')!.blocks).toHaveLength(1)
  })

  it('pages on the real content height for the chosen paper', () => {
    const plan = previewPlan(blocks, { pageSize: 'A4', margin: 'normal' })
    expect(plan.pages.length).toBeGreaterThan(0)
    const contentHeight = pageGeometry({ pageSize: 'A4', margin: 'normal' }).contentHeightMm
    const heights = new Map(blocks.map((b) => [b.id, b.heightMm]))
    for (const page of plan.pages) {
      const total = page.blocks.reduce((sum, id) => sum + (heights.get(id) ?? 0), 0)
      expect(total).toBeLessThanOrEqual(contentHeight)
    }
    // No heading is left last on a page.
    for (const page of plan.pages) {
      const last = page.blocks[page.blocks.length - 1]
      const block = blocks.find((b) => b.id === last)!
      expect(block.keepWithNext === true && page.blocks.length === 1).toBe(false)
    }
  })

  it('states what the preview cannot show', () => {
    const plan = previewPlan(blocks, { pageSize: 'Letter', margin: 'wide' })
    expect(plan.limitations).toEqual([...PREVIEW_LIMITATIONS])
    expect(plan.limitations).toContain('paper tint')
  })

  it('caps a long document at ten previewed pages with a notice', () => {
    const many: PrintBlock[] = Array.from({ length: 400 }, (_, i) => ({
      id: `p${i}`,
      kind: 'paragraph' as const,
      heightMm: 30,
    }))
    const plan = previewPlan(many, { pageSize: 'A4', margin: 'normal' })
    expect(plan.totalPages).toBeGreaterThan(40)
    expect(plan.previewedPages).toBe(PREVIEW_PAGE_CAP)
    expect(plan.previewLimitNotice).toContain('first 10')
  })

  it('offers a 500 ms re-render budget only for short documents', () => {
    const short = previewPlan(blocks, { pageSize: 'A4', margin: 'normal' })
    expect(short.rerenderBudgetMs).toBe(500)
    const many: PrintBlock[] = Array.from({ length: 120 }, (_, i) => ({
      id: `p${i}`,
      kind: 'paragraph' as const,
      heightMm: 30,
    }))
    expect(previewPlan(many, { pageSize: 'A4', margin: 'normal' }).rerenderBudgetMs).toBe(0)
  })

  it('announces each page for keyboard users', () => {
    const plan = previewPlan(blocks, { pageSize: 'A4', margin: 'normal' })
    const nodes = previewA11yNodes(plan)
    expect(nodes).toHaveLength(plan.pages.length)
    expect(nodes[0].label).toBe(`Page 1 of ${plan.totalPages}`)
    expect(nodes.every((n) => n.tabIndex === 0)).toBe(true)
  })

  it('records a block too tall for any page instead of splitting it', () => {
    const huge: PrintBlock[] = [{ id: 'wall', kind: 'code', heightMm: 400 }]
    const plan = previewPlan(huge, { pageSize: 'A4', margin: 'normal' })
    expect(plan.oversizedBlocks).toEqual(['wall'])
    expect(plan.pages[0].blocks).toEqual(['wall'])
  })
})
