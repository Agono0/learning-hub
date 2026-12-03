/**
 * Inbound webhook storage (WHK-007): the token is shown once and stored only as a hash, rotation
 * kills the old path at once (rule 10), the idempotency ledger emits one event per key (rule 6),
 * and an endpoint never crosses workspaces (rule 8).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { initDb, type LearningHubDB } from '../src/index'
import {
  claimCall,
  createInboundEndpoint,
  deleteInboundEndpoint,
  endpointByPathToken,
  listInboundEndpoints,
  recordCallStatus,
  rotateInboundEndpoint,
  secretsForInbound,
  setInboundEnabled,
} from '../src/repos/inbound-webhooks'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'inbound-hooks-')), 'db.sqlite') })
})

describe('create and list', () => {
  it('returns the token once and lists no token hash or secret', () => {
    const { endpoint, pathToken, secret } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Builds', scheme: 'path' },
      db,
    )
    expect(pathToken).toMatch(/^whin_/)
    expect(secret).toBeNull()
    const listed = listInboundEndpoints('w1', db)
    expect(listed).toHaveLength(1)
    expect(listed[0]!.id).toBe(endpoint.id)
    const raw = JSON.stringify(listed[0])
    expect(raw).not.toContain(pathToken)
    expect(raw).not.toContain('pathTokenHash')
    expect(raw).not.toContain('secretEnc')
  })

  it('mints a secret only for the signature scheme and unseals it for the verifier', () => {
    const { endpoint, pathToken, secret } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Signed', scheme: 'signature' },
      db,
    )
    expect(secret).toMatch(/^whsec_/)
    expect(endpointByPathToken('nope', db)).toBeNull()
    // The verifier reads the unsealed secret from the stored row, never from a list call.
    const row = endpointByPathToken(pathToken, db)!
    expect(secretsForInbound(row, db)).toEqual([secret])
    const listed = listInboundEndpoints('w1', db).find((e) => e.id === endpoint.id)!
    expect(JSON.stringify(listed)).not.toContain(secret!)
  })
})

describe('workspace isolation (rule 8)', () => {
  it('another workspace cannot touch the endpoint', () => {
    const { endpoint } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'A', scheme: 'path' },
      db,
    )
    expect(() => setInboundEnabled(endpoint.id, 'w2', false, db)).toThrowError(
      expect.objectContaining({ code: 'not_found' }) as Error,
    )
    expect(() => rotateInboundEndpoint(endpoint.id, 'w2', db)).toThrowError(
      expect.objectContaining({ code: 'not_found' }) as Error,
    )
    expect(() => deleteInboundEndpoint(endpoint.id, 'w2', db)).toThrowError(
      expect.objectContaining({ code: 'not_found' }) as Error,
    )
  })
})

describe('rotate (rule 10)', () => {
  it('the old path stops resolving at once; the new one works', () => {
    const { endpoint, pathToken } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Rotate me', scheme: 'path' },
      db,
    )
    expect(endpointByPathToken(pathToken, db)?.id).toBe(endpoint.id)
    const rotated = rotateInboundEndpoint(endpoint.id, 'w1', db)
    expect(rotated.pathToken).not.toBe(pathToken)
    expect(endpointByPathToken(pathToken, db)).toBeNull()
    expect(endpointByPathToken(rotated.pathToken, db)?.id).toBe(endpoint.id)
  })
})

describe('enable and disable', () => {
  it('a disabled endpoint stops resolving, an enabled one returns', () => {
    const { endpoint, pathToken } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Toggle', scheme: 'path' },
      db,
    )
    setInboundEnabled(endpoint.id, 'w1', false, db)
    expect(endpointByPathToken(pathToken, db)).toBeNull()
    setInboundEnabled(endpoint.id, 'w1', true, db)
    expect(endpointByPathToken(pathToken, db)?.id).toBe(endpoint.id)
  })
})

describe('idempotency ledger (rule 6)', () => {
  it('one claim per key; a retry reads the first event id back', () => {
    const { endpoint } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Idem', scheme: 'path' },
      db,
    )
    const first = claimCall(
      { endpointId: endpoint.id, idemKey: 'k1', eventId: 'evt_1', status: 'accepted' },
      db,
    )
    expect(first).toEqual({ kind: 'claimed' })
    const retry = claimCall(
      { endpointId: endpoint.id, idemKey: 'k1', eventId: 'evt_2', status: 'accepted' },
      db,
    )
    expect(retry.kind).toBe('duplicate')
    if (retry.kind === 'duplicate') expect(retry.eventId).toBe('evt_1')
    const otherKey = claimCall(
      { endpointId: endpoint.id, idemKey: 'k2', eventId: 'evt_3', status: 'accepted' },
      db,
    )
    expect(otherKey).toEqual({ kind: 'claimed' })
  })
})

describe('last call (rule 7)', () => {
  it('records time and status for the owner list', () => {
    const { endpoint } = createInboundEndpoint(
      { workspaceId: 'w1', label: 'Status', scheme: 'path' },
      db,
    )
    recordCallStatus(endpoint.id, 'rejected', 1234, db)
    const listed = listInboundEndpoints('w1', db).find((e) => e.id === endpoint.id)!
    expect(listed.lastCalledAt).toBe(1234)
    expect(listed.lastStatus).toBe('rejected')
  })
})
