/**
 * Bulk page share (section 6 slice U): the plan names who is acted on and who is skipped, and why.
 */
import { describe, expect, it } from 'vitest'
import { BULK_SHARE_LIMIT, planBulkShare, type BulkSharePage } from '../src/share/bulk-share'
import { en } from '../src/i18n/catalogs/lanes/bulk-share-S6-U'
import { ar } from '../src/i18n/catalogs/lanes/bulk-share-S6-U.ar'

const page = (id: string, over: Partial<BulkSharePage> = {}): BulkSharePage => ({
  id,
  title: id,
  access: 'full',
  trashed: false,
  hasPrivateVaultItem: false,
  link: { state: 'off', level: 'view' },
  ...over,
})

describe('planBulkShare', () => {
  it('acts on every page the person fully owns, in the order named', () => {
    const plan = planBulkShare([page('a'), page('b'), page('c')], ['c', 'a', 'b'], {
      state: 'workspace',
      level: 'view',
    })
    expect(plan.act).toEqual(['c', 'a', 'b'])
    expect(plan.skipped).toEqual([])
    expect(plan.needsConfirm).toBe(false)
  })

  it('names each skipped page with its reason instead of failing the batch', () => {
    const plan = planBulkShare(
      [
        page('ok'),
        page('gone', { trashed: true }),
        page('edit', { access: 'edit' }),
        page('same', { link: { state: 'workspace', level: 'view' } }),
      ],
      ['ok', 'gone', 'edit', 'same', 'nope'],
      { state: 'workspace', level: 'view' },
    )
    expect(plan.act).toEqual(['ok'])
    expect(plan.skipped).toEqual([
      { id: 'gone', reason: 'trashed' },
      { id: 'edit', reason: 'not-full-access' },
      { id: 'same', reason: 'unchanged' },
      { id: 'nope', reason: 'missing' },
    ])
  })

  it('counts a repeated id once', () => {
    const plan = planBulkShare([page('a')], ['a', 'a'], { state: 'workspace', level: 'view' })
    expect(plan.act).toEqual(['a'])
  })

  it('treats a level change on an already shared page as a change', () => {
    const plan = planBulkShare(
      [page('a', { link: { state: 'workspace', level: 'view' } })],
      ['a'],
      { state: 'workspace', level: 'comment' },
    )
    expect(plan.act).toEqual(['a'])
  })

  it('asks for confirmation when more than one page goes to anyone, and carries the warning', () => {
    const two = planBulkShare([page('a'), page('b')], ['a', 'b'], {
      state: 'anyone',
      level: 'view',
    })
    expect(two.needsConfirm).toBe(true)
    expect(two.warningKey).toBe('share.link.anyone-warning')
    const one = planBulkShare([page('a')], ['a'], { state: 'anyone', level: 'view' })
    expect(one.needsConfirm).toBe(false)
  })

  it('refuses anyone for a page that holds a private vault item', () => {
    const plan = planBulkShare([page('v', { hasPrivateVaultItem: true })], ['v'], {
      state: 'anyone',
      level: 'view',
    })
    expect(plan.skipped).toEqual([{ id: 'v', reason: 'vault-blocks-anyone' }])
  })

  it('can turn links off', () => {
    const plan = planBulkShare([page('a', { link: { state: 'anyone', level: 'view' } })], ['a'], {
      state: 'off',
      level: 'view',
    })
    expect(plan.act).toEqual(['a'])
    expect(plan.needsConfirm).toBe(false)
  })
})

describe('words', () => {
  it('has every skip reason in both locales, with the same keys', () => {
    for (const reason of [
      'missing',
      'trashed',
      'not-full-access',
      'vault-blocks-anyone',
      'unchanged',
    ]) {
      expect(en[`bulkShare.reason.${reason}`]).toBeTruthy()
      expect(ar[`bulkShare.reason.${reason}`]).toBeTruthy()
    }
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    expect(BULK_SHARE_LIMIT).toBe(200)
  })
})
