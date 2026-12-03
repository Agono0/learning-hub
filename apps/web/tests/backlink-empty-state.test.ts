/**
 * PRM-037 rule 6: the empty backlink state says what the reader can see, never that nothing exists.
 * The list is already filtered by the grant check, so "none" and "none you can see" are the same
 * set, and only the second is honest about why the set is empty.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { BACKLINK_EMPTY_KEY } from '../src/components/pages/PageWorkspace'

describe('the empty backlink line', () => {
  it('is its own key, not the old no incoming references line', () => {
    expect(BACKLINK_EMPTY_KEY).toBe('pagesWs.noBacklinksYouCanSee')
    expect(BACKLINK_EMPTY_KEY).not.toBe('pagesWs.noBacklinks')
  })

  it('reads as what the reader can see, in both languages', () => {
    expect(createTranslator('en').t(BACKLINK_EMPTY_KEY)).toBe('No backlinks you can see.')
    expect(createTranslator('ar').t(BACKLINK_EMPTY_KEY)).toBe('لا توجد روابط واردة يمكنك رؤيتها.')
  })

  it('is translated rather than falling back to the key', () => {
    expect(createTranslator('en').t(BACKLINK_EMPTY_KEY)).not.toBe(BACKLINK_EMPTY_KEY)
    expect(createTranslator('ar').t(BACKLINK_EMPTY_KEY)).not.toBe(BACKLINK_EMPTY_KEY)
  })
})
