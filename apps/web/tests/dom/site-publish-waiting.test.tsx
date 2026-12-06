/** COL-038 rule 5 on the sites screen: a refused publish lists the pages that wait for approval. */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup } from '@testing-library/react'
import { HubApiError } from '../../src/lib/transport'

import { waitingPages } from '../../src/components/sites/SitesWorkspace'

afterEach(cleanup)

const refusal = (messageId: string) =>
  new HubApiError(409, 'Publishing waits for approval', {
    messageId,
    pages: [{ pageId: 'p1', title: 'Plan', required: 2, approved: 1 }],
  })

describe('waitingPages', () => {
  it('reads the pages from an approval refusal', () => {
    expect(waitingPages(refusal('approvals.publish.blocked'))).toEqual([
      { pageId: 'p1', title: 'Plan', required: 2, approved: 1 },
    ])
  })
  it('reads a page whose stored version could not be read as waiting, with no count', () => {
    const err = new HubApiError(409, 'Publishing waits for approval', {
      messageId: 'approvals.publish.blocked',
      pages: [{ pageId: 'p2', title: 'Handbook two', required: null, approved: 0, unread: true }],
    })
    expect(waitingPages(err)).toEqual([
      { pageId: 'p2', title: 'Handbook two', required: null, approved: 0, unread: true },
    ])
  })
  it('ignores other refusals and other errors', () => {
    expect(waitingPages(refusal('something.else'))).toBeNull()
    expect(waitingPages(new HubApiError(500, 'boom'))).toBeNull()
    expect(waitingPages(new Error('x'))).toBeNull()
  })
})
