/**
 * CAP-26: the audit document and `CAPABILITY_AUDIT` agree, and every permission the manifest declares
 * has a row, so a new permission cannot ship without saying what uses it and what is lost without it.
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CAPABILITY_AUDIT, releaseCheck } from '@learning-hub/core/capture/access/audit'
import { AUDIT_DOC_PATH, renderAuditMarkdown } from '../src/audit-doc'

const manifest = JSON.parse(readFileSync(join(__dirname, '../src/manifest.json'), 'utf8')) as {
  permissions: string[]
}
const doc = readFileSync(join(__dirname, '../../../', AUDIT_DOC_PATH), 'utf8')

describe('the capture capability audit document', () => {
  it('is the module rendered, row for row', () => {
    expect(doc).toBe(renderAuditMarkdown(CAPABILITY_AUDIT))
  })

  it('lists every permission the manifest declares', () => {
    for (const permission of manifest.permissions) expect(doc).toContain(`\`${permission}\``)
  })

  it('passes the release check for the manifest as it stands', () => {
    const check = releaseCheck(manifest.permissions)
    expect(check.missing).toEqual([])
    expect(check.pass).toBe(true)
  })

  it('fails the release check when the manifest gains a permission with no row', () => {
    const check = releaseCheck([...manifest.permissions, 'history'])
    expect(check.pass).toBe(false)
    expect(check.missing).toEqual(['history'])
  })

  it('has no permission row the manifest does not declare', () => {
    const rows = CAPABILITY_AUDIT.filter((row) => row.kind === 'permission').map(
      (row) => row.capability,
    )
    expect([...rows].sort()).toEqual([...manifest.permissions].sort())
  })
})
