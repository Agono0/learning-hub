/**
 * The capture capability audit as a document (CPA-008, CAP-26). `docs/security/capture-capability-audit.md`
 * is this function's output over `CAPABILITY_AUDIT`, and `tests/capability-audit-doc.test.ts` fails when
 * the file and the module disagree or the manifest gains a permission with no row.
 */
import { CAPABILITY_AUDIT, type AuditRow } from '@learning-hub/core/capture/access/audit'
import { text } from './access-text'

export const AUDIT_DOC_PATH = 'docs/security/capture-capability-audit.md'

const cell = (value: string) => value.replace(/\|/g, '\\|')

/** A table padded the way Prettier pads one, so the checked in file is also format-stable. */
function table(header: string[], body: string[][]): string[] {
  const widths = header.map((h, c) =>
    Math.max(h.length, 3, ...body.map((r) => (r[c] ?? '').length)),
  )
  const line = (cells: string[]) =>
    `| ${cells.map((v, c) => v.padEnd(widths[c] ?? 0)).join(' | ')} |`
  return [line(header), `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`, ...body.map(line)]
}

export function renderAuditMarkdown(rows: readonly AuditRow[] = CAPABILITY_AUDIT): string {
  return [
    '# Capture capability audit',
    '',
    'Generated from `CAPABILITY_AUDIT` in `packages/core/src/capture/access/audit.ts` (CPA-008).',
    'Do not edit by hand: `apps/extension/tests/capability-audit-doc.test.ts` compares this file with',
    'the module and with `apps/extension/src/manifest.json`, and fails when they disagree or when a',
    'manifest permission has no row.',
    '',
    ...table(
      ['Capability', 'Kind', 'What uses it', 'What is lost without it', 'Removable', 'Remove by'],
      rows.map((row) => [
        `\`${row.capability}\``,
        row.kind,
        cell(text(row.usedBy)),
        cell(text(row.lostWithout)),
        row.removable ? 'yes' : 'no',
        row.removeBy === null ? 'n/a' : cell(row.removeBy),
      ]),
    ),
    '',
  ].join('\n')
}
