import { describe, expect, it } from 'vitest'
import {
  IMPORT_DEFAULT_ROLE,
  IMPORT_FILE_EXAMPLE,
  dryRunImport,
  runImport,
} from '../src/admin/member-import'

const rows = [
  'sam@example.com,admin',
  'nadia@example.com',
  'omar@example.com,Member',
  'not-an-address',
  'lena@example.com,superuser',
  'existing@example.com',
  'invited@example.com',
]

const dry = dryRunImport({
  rows,
  workspaceRoles: ['owner', 'admin', 'member'],
  memberAddresses: ['existing@example.com'],
  invitedAddresses: ['invited@example.com'],
  seatsRemaining: 2,
})

describe('importing members in bulk (CSV-001 and CSV-002)', () => {
  it('states the file shape and classifies every row', () => {
    expect(IMPORT_FILE_EXAMPLE).toContain('address,role')
    expect(dry.rows).toHaveLength(rows.length)
    expect(dry.rows[0]?.rowClass).toBe('would_invite')
    expect(dry.rows[1]?.rowClass).toBe('would_invite')
    expect(dry.rows[1]?.role).toBe(IMPORT_DEFAULT_ROLE)
    expect(dry.rows[2]?.rowClass).toBe('would_invite')
    expect(dry.rows[3]?.rowClass).toBe('invalid_address')
    expect(dry.rows[5]?.rowClass).toBe('already_member')
    expect(dry.rows[6]?.rowClass).toBe('already_invited')
  })

  it('treats an unknown role as a row error rather than a promotion', () => {
    const unknown = dry.rows.find((r) => r.address === 'lena@example.com')
    expect(unknown?.rowClass).toBe('unknown_role')
    expect(unknown?.detail).toContain('not defaulted')
  })

  it('says plainly how many rows fit the seats left', () => {
    expect(dry.wouldInvite).toBe(3)
    expect(dry.seatNote).toContain('Only 2 of the 3 rows fit')
    expect(dry.createsNothing).toBe(true)
  })

  it('is idempotent, because a dry run creates nothing', () => {
    const again = dryRunImport({
      rows,
      workspaceRoles: ['owner', 'admin', 'member'],
      memberAddresses: ['existing@example.com'],
      invitedAddresses: ['invited@example.com'],
      seatsRemaining: 2,
    })
    expect(again.counts).toEqual(dry.counts)
  })

  it('sends per row, keeps going past a failure and never half-sends', () => {
    const result = runImport({
      dryRun: dry,
      send: (address, role) => {
        if (address === 'nadia@example.com')
          return { ok: false, invitationId: null, reason: 'mail address refused' }
        return { ok: true, invitationId: `inv_${role}_${address}`, reason: '' }
      },
    })
    expect(result.sent).toHaveLength(2)
    expect(result.failed).toEqual([
      { address: 'nadia@example.com', reason: 'mail address refused' },
    ])
    expect(result.skipped).toBe(4)
    expect(result.sent.map((s) => s.invitationId)).toContain('inv_admin_sam@example.com')
  })
})
