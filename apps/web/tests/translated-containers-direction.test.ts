import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en as databases } from '@learning-hub/core/i18n/catalogs/lanes/l13-a2-databases'

/**
 * Direction is a document-level property here: `app/layout.tsx` inlines
 * LOCALE_INIT_SCRIPT and mounts LocaleBootstrap, and both set
 * `document.documentElement.dir` for the interface language. So a container
 * inside a page must not hardcode `dir="ltr"` for copy that is translated.
 * It may hardcode `dir="ltr"` for a value that is LTR whatever the interface
 * language is: a host name, a file path, a byte count, a code, a machine
 * identifier, a chart, a math block, a Mermaid diagram.
 *
 * Part of #3135. The exception list below is the point of this test: it says
 * which containers are LTR on purpose, so removing one has to be a decision
 * rather than a tidy-up.
 */

/**
 * The two delimiter characters this file's tag reader compares against. Both are live catalog
 * strings (the database lane's less-than and greater-than operator labels), so they are read from
 * the catalog instead of being typed: `check:copy-literals` refuses a typed copy of a catalog
 * string and cannot tell a delimiter from a sentence.
 */
const LT = databases['database.views.op.number.lt']
const GT = databases['database.views.op.number.gt']

const WEB = join(__dirname, '..')
const read = (rel: string) => readFileSync(join(WEB, rel), 'utf8')

/** Source with runs of whitespace collapsed, so a snippet can span lines. */
const flat = (src: string) => src.replace(/\s+/g, ' ')

/**
 * The opening tag of the element that encloses `needle`. Scans forward from
 * the nearest `<`, skipping quoted attribute values and `{...}` expressions
 * so a `=>` or a `>` inside an attribute does not end the tag early.
 */
function openingTagBefore(src: string, needle: string): string {
  const at = src.indexOf(needle)
  if (at === -1) throw new Error(`needle not found: ${needle}`)
  let open = src.lastIndexOf(LT, at)
  while (open > 0 && src[open + 1] === '/') open = src.lastIndexOf(LT, open - 1)
  if (open === -1) throw new Error(`no opening tag for ${needle}`)
  let quote: string | null = null
  let braces = 0
  for (let i = open; i < src.length; i += 1) {
    const c = src[i]
    if (quote) {
      if (c === quote) quote = null
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c
      continue
    }
    if (c === '{') braces += 1
    else if (c === '}') braces -= 1
    else if (c === GT && braces === 0) return src.slice(open, i + 1)
  }
  throw new Error(`no end of tag for ${needle}`)
}

describe('the tag reader (guards the assertions below)', () => {
  it('finds the opening tag and survives > inside attributes', () => {
    const src = [
      '<div className="a">',
      '  <ul dir="ltr" className="x">',
      '    {items.map((i) => (',
      '      <li key={i} onClick={() => go(i)}>{label}</li>',
      '    ))}',
      '  </ul>',
      '</div>',
    ].join('\n')
    expect(openingTagBefore(src, '{label}')).toBe('<li key={i} onClick={() => go(i)}>')
    expect(openingTagBefore(src, 'items.map')).toBe('<ul dir="ltr" className="x">')
  })
})

describe('translated copy is not pinned to LTR (part of #3135)', () => {
  const sites: [string, string][] = [
    ['src/components/designer/ConfigInspector.tsx', 'key={`${issue.path}-${issue.expected}`}'],
    ['src/components/designer/ConfigInspector.tsx', 'ready.changed.length === 0'],
    ['src/components/workspace-admin/DomainPanel.tsx', 'l7.admin.domain.method.'],
    ['app/settings/sections/PracticeSection.tsx', 'times.map((x) =>'],
  ]

  it.each(sites)('%s: the container of %s carries no hardcoded dir', (file, needle) => {
    const tag = openingTagBefore(read(file), needle)
    expect(tag).not.toContain('dir="ltr"')
    expect(tag).not.toContain('dir="rtl"')
  })

  it('RulesPanel follows the value it renders: a translated label or a machine id', () => {
    const tag = openingTagBefore(
      read('src/components/automations/RulesPanel.tsx'),
      "t('l7.date.kind.label')",
    )
    expect(tag).toContain('dir="auto"')
    expect(tag).not.toContain('dir="ltr"')
  })

  it('the LTR value itself keeps its direction through bdi', () => {
    expect(flat(read('src/components/designer/ConfigInspector.tsx'))).toContain(
      '<bdi dir="ltr">{issue.path || \'(root)\'}</bdi>',
    )
    expect(flat(read('src/components/designer/ConfigInspector.tsx'))).toContain(
      '<bdi dir="ltr">{key}</bdi>',
    )
    expect(flat(read('src/components/workspace-admin/DomainPanel.tsx'))).toContain(
      '<bdi dir="ltr"> {record.name} = {record.value}',
    )
  })
})

describe('containers that are LTR on purpose keep their dir (part of #3135)', () => {
  const exceptions: [string, string, string][] = [
    [
      'app/capture/share/page.tsx',
      '<div className="break-all text-2xl font-semibold" dir="ltr">',
      'a host name',
    ],
    [
      'app/diagnostics/spec-honesty/page.tsx',
      'className="break-all px-2 py-1 font-mono text-tertiary" dir="ltr"',
      'a repository path',
    ],
    [
      'src/components/admin/StoragePanel.tsx',
      '<td className="text-end tabular-nums" dir="ltr">',
      'a byte count',
    ],
    [
      'src/components/CertificateSheet.tsx',
      'dir="ltr" className="font-mono font-medium text-neutral-900"',
      'a certificate code',
    ],
    [
      'src/components/automations/KeysPanel.tsx',
      '<div className="mt-1 text-xs text-tertiary" dir="ltr"> {k.scopes.join(\', \')}',
      'scope identifiers',
    ],
    [
      'src/components/automations/OverviewPanel.tsx',
      '<div className="mt-1 text-xs text-tertiary" dir="ltr"> {r.triggerEvent || r.triggerKind}',
      'an event kind',
    ],
    [
      'src/components/automations/WebhooksPanel.tsx',
      '<div className="mt-1 text-xs text-tertiary" dir="ltr"> {e.events.join(\', \')}',
      'event identifiers',
    ],
    [
      'src/components/pages/editor/renderers/MathBlock.tsx',
      'dir="ltr" onClick={activate}',
      'math markup',
    ],
    [
      'src/components/pages/editor/renderers/MermaidBlock.tsx',
      'dir="ltr" className="cursor-text rounded-xl border',
      'a diagram',
    ],
    [
      'src/components/databases/DatabaseChart.tsx',
      'dir="ltr" className="space-y-3 rounded border p-3"',
      'a bar chart',
    ],
    [
      'src/components/databases/DatabaseChart.tsx',
      '<div dir="ltr" className="overflow-x-auto rounded border p-2">',
      'a line chart',
    ],
    [
      'src/components/databases/DatabaseTimeline.tsx',
      'aria-label={t(\'database.timeline.chart\')} dir="ltr"',
      'a timeline',
    ],
    [
      'src/components/exam-profiles/ExamHistoryStudio.tsx',
      '<div className="overflow-x-auto" dir="ltr">',
      'a heatmap',
    ],
    [
      'src/components/planner/EnergyCurveCard.tsx',
      'dir="ltr" role="img"',
      'a chart whose time axis runs left to right',
    ],
  ]

  it.each(exceptions)('%s: %s (%s) still carries dir="ltr"', (file, snippet) => {
    expect(flat(read(file))).toContain(snippet)
  })

  it('the planner chart says why it is not mirrored', () => {
    expect(read('src/components/planner/EnergyCurveCard.tsx')).toContain('AMB-501 RTL')
  })
})
