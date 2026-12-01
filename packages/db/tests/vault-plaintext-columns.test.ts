import { describe, expect, it } from 'vitest'
import { getTableColumns } from 'drizzle-orm'
import { findPlaintextColumns } from '@learning-hub/core/vault/metadata'
import {
  vaultHealthMarks,
  vaultImportRuns,
  vaultKeyRecords,
  vaultSecuritySettings,
  vaultShredLog,
  workspaceCanvases,
  workspaceFileBlobs,
  workspaceFiles,
  workspacePageBodies,
  workspacePageLinks,
  workspacePages,
} from '../src/schema'

/**
 * ENC-201: a plaintext column on a vault table may hold an id, a time or a count, and never a
 * value, a title or a kind. The rule itself is `findPlaintextColumns` in
 * `packages/core/src/vault/metadata.ts`, and until this file existed it was only ever handed a
 * hand written column list, so a new plaintext column in `schema.ts` passed every gate.
 *
 * This walks the real tables. It fails on a sixth plaintext column, which is the point: the five
 * below are the leak the security note records (ENC-160) and the one the export warning states in
 * plain words, so adding another has to be a decision someone records here, not an accident in a
 * migration.
 */
const VAULT_TABLES = {
  workspacePages,
  workspacePageBodies,
  workspacePageLinks,
  workspaceFiles,
  workspaceFileBlobs,
  workspaceCanvases,
  vaultImportRuns,
  vaultKeyRecords,
  vaultSecuritySettings,
  vaultShredLog,
  vaultHealthMarks,
} as const

const plaintextIn = (table: object): string[] =>
  findPlaintextColumns(Object.keys(getTableColumns(table as never)))

const found = (): string[] =>
  Object.entries(VAULT_TABLES)
    .flatMap(([name, table]) => plaintextIn(table).map((column) => `${name}.${column}`))
    .sort()

describe('plaintext columns on the vault tables', () => {
  it('has exactly the plaintext columns recorded today', () => {
    expect(found()).toEqual([
      'workspaceCanvases.title',
      'workspaceFiles.name',
      'workspacePageLinks.kind',
      'workspacePages.kind',
      'workspacePages.title',
    ])
  })

  it('keeps ciphertext and key material tables free of plaintext names', () => {
    for (const [name, table] of Object.entries({
      workspaceFileBlobs,
      vaultKeyRecords,
      vaultSecuritySettings,
      vaultShredLog,
      vaultHealthMarks,
      vaultImportRuns,
      workspacePageBodies,
    })) {
      expect(plaintextIn(table), name).toEqual([])
    }
  })

  it('counts five, so a sixth shows up as a change here and not in production', () => {
    expect(found()).toHaveLength(5)
  })
})
