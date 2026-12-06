/**
 * The create dialog's answer when the workspace cap refuses it (PGS-007 `MAX_WORKSPACES`).
 *
 * The sentence has to carry the number and the remedy, and it has to come from the constant: a
 * person who reads "at most 20" while the rule allows a different number has been told something
 * false about their own account. Every other refusal keeps the retry sentence.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { MAX_WORKSPACES } from '@learning-hub/core/workspaces'
import { HubApiError } from '@/lib/transport'
import { createFailureCopy } from '@/components/WorkspaceRegionDialog'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

describe('the refusal the create dialog shows', () => {
  it('names the limit and the remedy when the cap is what refused', () => {
    const copy = createFailureCopy(new HubApiError(400, 'limit', undefined, 'workspace_limit'), en)
    expect(copy).toContain(String(MAX_WORKSPACES))
    expect(copy).toContain('Delete one')
    expect(copy).toContain('restore')
    // It is not the retry sentence: nothing about a cap is fixed by trying again.
    expect(copy).not.toBe(en('residency.create.failed'))
  })

  it('keeps the retry sentence for every other refusal', () => {
    expect(createFailureCopy(new HubApiError(400, 'nope', undefined, 'invalid_name'), en)).toBe(
      en('residency.create.failed'),
    )
    expect(createFailureCopy(new Error('network'), en)).toBe(en('residency.create.failed'))
  })

  it('says it in Arabic too, with the number in the same place', () => {
    const copy = createFailureCopy(new HubApiError(400, 'limit', undefined, 'workspace_limit'), ar)
    expect(copy).toContain(String(MAX_WORKSPACES))
    expect(copy).not.toBe(en('residency.create.limit', { limit: String(MAX_WORKSPACES) }))
  })
})
