import { describe, expect, it } from 'vitest'
import {
  activeExceptions,
  allowCheck,
  apiRefusal,
  clientAddress,
  firstEntryConfirm,
  grantException,
  ipInCidr,
  parseCidr,
  refusalCount,
  refusalPage,
  type AllowEntry,
  type IpException,
} from '../src/admin/ip-allowlist'

const office: AllowEntry = {
  cidr: '203.0.113.0/24',
  label: 'Cairo office',
  addedBy: 'owner-1',
  addedAt: '2026-06-01T00:00:00Z',
}

describe('workspace IP allow-list (IPW-001 to IPW-003)', () => {
  it('reads a CIDR network and matches addresses inside it', () => {
    expect(parseCidr('203.0.113.0/24').ok).toBe(true)
    expect(parseCidr('203.0.113.0').ok).toBe(false)
    expect(parseCidr('203.0.113.0/33').ok).toBe(false)
    expect(ipInCidr('203.0.113.7', '203.0.113.0/24')).toBe(true)
    expect(ipInCidr('203.0.114.7', '203.0.113.0/24')).toBe(false)
    expect(ipInCidr('198.51.100.4', '0.0.0.0/0')).toBe(true)
  })

  it('takes the client address from the trusted chain, never from a client header', () => {
    const resolved = clientAddress({
      trustedChain: ['198.51.100.9', '203.0.113.7'],
      clientSuppliedHeader: '203.0.113.200',
    })
    expect(resolved.address).toBe('203.0.113.7')
    expect(resolved.fromHeader).toBe(false)
  })

  it('requires the first entry to include the address the owner is on', () => {
    const outside = firstEntryConfirm({ currentAddress: '198.51.100.4', cidr: '203.0.113.0/24' })
    expect(outside.includesCurrent).toBe(false)
    expect(outside.requiresConfirm).toBe(true)
    expect(outside.line).toContain('lock you out')
    const inside = firstEntryConfirm({ currentAddress: '203.0.113.4', cidr: '203.0.113.0/24' })
    expect(inside.includesCurrent).toBe(true)
    expect(inside.line).toContain('Confirm to turn the list on')
  })

  it('refuses an address outside the list before any handler, and lets a listed one through', () => {
    const refused = allowCheck({
      clientIp: '198.51.100.4',
      memberId: 'm1',
      entries: [office],
      exceptions: [],
      now: '2026-06-02T00:00:00Z',
    })
    expect(refused.allowed).toBe(false)
    if (refused.allowed) throw new Error('expected a refusal')
    expect(refused.refusedAt).toBe('gate')

    const allowed = allowCheck({
      clientIp: '203.0.113.9',
      memberId: 'm1',
      entries: [office],
      exceptions: [],
      now: '2026-06-02T00:00:00Z',
    })
    expect(allowed.allowed).toBe(true)
    if (!allowed.allowed) throw new Error('expected access')
    expect(allowed.via).toBe('listed-network')
    expect(allowed.label).toBe('Cairo office')
  })

  it('states the rule and the options on the refusal page and withholds the list', () => {
    const page = refusalPage({ workspaceName: 'Nile Study', otherWorkspaces: ['Home Study'] })
    expect(page.line).toContain('Nile Study is limited to certain networks')
    expect(page.options).toContain('contact the workspace owner')
    expect(page.withholds).toContain('the list of allowed networks')
    expect(page.withholds).toContain('your own address')
    expect(page.ownerNamed).toBe(false)
    expect(page.otherWorkspaces).toEqual(['Home Study'])
  })

  it('gives API traffic the API error shape rather than the human page', () => {
    const refusal = apiRefusal()
    expect(refusal.status).toBe(403)
    expect(refusal.body.error.code).toBe('workspace_network_not_allowed')
    expect(refusal.humanPage).toBe(false)
  })

  it('counts refusals so a misconfigured entry shows up as a number', () => {
    const counted = refusalCount({
      refusals: [
        { at: '2026-06-02T08:00:00Z', workspaceId: 'w1' },
        { at: '2026-06-02T09:00:00Z', workspaceId: 'w1' },
      ],
    })
    expect(counted.count).toBe(2)
    expect(counted.line).toContain('2 requests refused')
  })

  it('grants an owner a scoped exception and tells the member, while support is refused', () => {
    const granted = grantException({
      actorRole: 'owner',
      actorId: 'owner-1',
      memberId: 'm1',
      scope: '198.51.100.0/24',
      reason: 'conference wifi in Berlin',
      endsAt: '2026-06-10T00:00:00Z',
      at: '2026-06-02T00:00:00Z',
    })
    expect(granted.ok).toBe(true)
    if (!granted.ok) throw new Error('expected a grant')
    expect(granted.exception.scope).toBe('198.51.100.0/24')
    expect(granted.memberNotice).toContain('until 2026-06-10T00:00:00Z')
    expect(granted.audit).toBe('workspace.allowlist.exception_granted')

    const support = grantException({
      actorRole: 'support',
      actorId: 's1',
      memberId: 'm1',
      scope: 'any-network',
      reason: 'helping',
      endsAt: '2026-06-10T00:00:00Z',
      at: '2026-06-02T00:00:00Z',
    })
    expect(support.ok).toBe(false)
    if (support.ok) throw new Error('expected a refusal')
    expect(support.reason).toContain('ask the owner')
  })

  it('lets an active exception through, lets it lapse, and shows the remaining time', () => {
    const exception: IpException = {
      memberId: 'm1',
      scope: '198.51.100.0/24',
      reason: 'conference wifi',
      endsAt: '2026-06-10T00:00:00Z',
      grantedBy: 'owner-1',
      grantedAt: '2026-06-02T00:00:00Z',
    }
    const during = allowCheck({
      clientIp: '198.51.100.4',
      memberId: 'm1',
      entries: [office],
      exceptions: [exception],
      now: '2026-06-05T00:00:00Z',
    })
    expect(during.allowed).toBe(true)
    if (!during.allowed) throw new Error('expected access')
    expect(during.via).toBe('exception')

    const after = allowCheck({
      clientIp: '198.51.100.4',
      memberId: 'm1',
      entries: [office],
      exceptions: [exception],
      now: '2026-06-11T00:00:00Z',
    })
    expect(after.allowed).toBe(false)

    const active = activeExceptions({ exceptions: [exception], now: '2026-06-05T00:00:00Z' })
    expect(active).toHaveLength(1)
    expect(active[0].daysLeft).toBe(5)
    expect(activeExceptions({ exceptions: [exception], now: '2026-06-11T00:00:00Z' })).toHaveLength(
      0,
    )
  })
})
