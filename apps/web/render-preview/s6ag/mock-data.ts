/** Fixtures for the S6-AG render harness: the same answers the S6-R DOM sweep uses, so both runs see one screen. */
import { HubApiError } from '../sweep/stub-transport-full'

export const items = [
  {
    id: 1,
    text: 'Spaced repetition article',
    sourceUrl: 'https://example.com/a',
    sourceTitle: 'Spaced repetition',
    tags: [],
    createdAt: '2026-12-01T10:00:00.000Z',
    state: 'new',
    deferredUntil: null,
    acceptedRef: null,
    conversion: {
      state: 'lossy',
      losses: { image: 4, table: 2, link: 1 },
      sourceChars: 9000,
      textChars: 6000,
    },
  },
]
const actions = {
  rows: [
    {
      name: 'resend-invite',
      effect: 'Sends the invite again.',
      undo: 'none',
      secondConfirmation: false,
      enabled: true,
      why: '',
    },
    {
      name: 'unlock-account',
      effect: 'Clears a lockout.',
      undo: 'available',
      secondConfirmation: true,
      enabled: true,
      why: '',
    },
    {
      name: 'export-content',
      effect: 'Exports content.',
      undo: 'none',
      secondConfirmation: true,
      enabled: false,
      why: 'Refused for operators.',
    },
  ],
  contentActions: ['export-content'],
  canBulk: false,
  counts: { total: 3, refused: 1 },
}
export function makeMock(refuseTerms: boolean) {
  return {
    get(path: string): unknown {
      if (path === '/api/workspaces') return { workspaces: [{ id: 'w1', name: 'Team' }] }
      if (path === '/api/operator/actions') return actions
      if (path === '/api/operator/audit')
        return {
          rows: [
            {
              id: 'a1',
              actor: 'op',
              target: 'w1',
              action: 'resend-invite',
              reason: 'asked',
              allowed: true,
              at: 1_700_000_000_000,
            },
          ],
        }
      if (path.startsWith('/api/invites/'))
        return {
          state: 'acceptable',
          workspaceName: 'Team',
          role: 'editor',
          inviterName: 'Sam',
          email: 'a@b.test',
          expiresAt: '2027-01-01T00:00:00Z',
        }
      if (path === '/api/cards')
        return {
          cards: Array.from({ length: 12 }, (_, i) => ({
            id: i + 1,
            type: 'basic',
            content: { front: `front ${i}`, back: `back ${i}` },
          })),
        }
      if (path === '/api/decks') return { decks: [{ id: 7, name: 'Biology' }] }
      if (path === '/api/snapshots')
        return {
          workspaceId: 'w1',
          setting: { keepSource: true, updatedAt: '2026-12-01T00:00:00Z', updatedBy: null },
          defaultKeepSource: true,
          explainerKey: 's6l.snapshot.settingExplainer',
          retentionDays: 30,
          items: [
            {
              captureId: 1,
              snapshotBytes: 2048,
              keptAt: '2026-12-01T00:00:00Z',
              expiresAt: '2026-12-31T00:00:00Z',
              daysLeft: 27,
            },
          ],
          totalBytes: 2048,
        }
      if (path.startsWith('/api/capture/items'))
        return { items, counts: { new: 1, deferred: 0, accepted: 0, discarded: 0 } }
      return {}
    },
    send(path: string): unknown {
      if (path === '/api/invites/accept' && refuseTerms) {
        refuseTerms = false
        throw Object.assign(new HubApiError(409, 'terms required'), {
          detail: termsError,
          code: 'terms_required',
        })
      }
      return {}
    },
  }
}
export const termsError = {
  terms: { version: 3, text: 'No sharing outside the workspace. Keep material private.' },
}
