/**
 * Taking the device-local vault out of the browser (#2383).
 *
 * The vault in `/private-vault` lives in `localStorage` and nothing else holds it: `/api/vault/*` is
 * the workspace pages export, a different thing with the same name (#2384), and the backup download
 * is the database, which has never seen a note. So the only copy a person can keep is one they write
 * themselves, and this is that file.
 *
 * Plain text on purpose. The vault protects notes at rest on the device; a file that left the device
 * encrypted with a passphrase nobody wrote down would be a file nobody can open, so the export says
 * what it is instead of pretending to be a backup: unencrypted, readable, and the person's to keep.
 */
import type { VaultItem } from './private-vault-controller'

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n)
}

/** `private-vault-2026-12-07.md`, from the device's own clock. */
export function vaultExportFileName(at: number): string {
  const d = new Date(at)
  return `private-vault-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.md`
}

/**
 * Every note as Markdown, oldest change first, each with the time it last changed. Sorted rather
 * than in storage order so two exports of the same vault differ only by the notes that changed.
 */
export function vaultExportText(items: readonly VaultItem[], exportedAt: number): string {
  const lines: string[] = [
    '# Private vault export',
    '',
    `Exported ${new Date(exportedAt).toISOString()} from this device. This file is plain text and is not encrypted.`,
    '',
  ]
  const ordered = [...items].sort(
    (a, b) => a.updatedAt - b.updatedAt || a.title.localeCompare(b.title),
  )
  for (const item of ordered) {
    lines.push(`## ${item.title}`, '', item.body, '', `_Updated ${new Date(item.updatedAt).toISOString()}_`, '')
  }
  return lines.join('\n')
}

/** Hands the file to the browser. A no-op where there is no document, so a test can import this. */
export function downloadVaultExport(items: readonly VaultItem[], at: number): void {
  if (typeof document === 'undefined') return
  const blob = new Blob([vaultExportText(items, at)], { type: 'text/markdown;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = vaultExportFileName(at)
  a.click()
  URL.revokeObjectURL(a.href)
}
