import { describe, expect, it } from 'vitest'
import {
  EMBED_PROVIDERS,
  addHost,
  decideEmbed,
  hostCounts,
  hostMatches,
  isWholeTld,
  normalizeHost,
  providerFor,
  removeHost,
} from '../src/embeds/hosts'
import {
  EDGE_LIMIT,
  NODE_DESCRIPTION_LIMIT,
  NODE_LIMIT,
  NODE_TITLE_LIMIT,
  addEdge,
  checkNode,
  deleteNode,
  prerequisites,
} from '../src/knowledge-space/skill-graph'

describe('embed hosts (KNW-350)', () => {
  it('lists providers with a name, hosts, a template, sandbox flags and terms', () => {
    for (const p of EMBED_PROVIDERS) {
      expect(p.name).not.toBe('')
      expect(p.hosts.length).toBeGreaterThan(0)
      expect(p.template).toContain('{id}')
      expect(p.sandbox.length).toBeGreaterThan(0)
      expect(p.termsUrl.startsWith('https://')).toBe(true)
    }
  })

  it('matches an exact host or one subdomain under a wildcard, never a whole tld', () => {
    expect(hostMatches('youtube.com', 'youtube.com')).toBe(true)
    expect(hostMatches('*.youtube.com', 'www.youtube.com')).toBe(true)
    expect(hostMatches('*.youtube.com', 'youtube.com')).toBe(false)
    expect(hostMatches('*.youtube.com', 'evil-youtube.com')).toBe(false)
    expect(isWholeTld('*.com')).toBe(true)
    expect(isWholeTld('*.')).toBe(true)
    expect(isWholeTld('*.youtube.com')).toBe(false)
  })

  it('adds a host only over https with a typed confirm naming it', () => {
    const base = { workspaceHosts: [] as string[] }
    expect(addHost({ ...base, url: 'http://example.com/x', typedConfirm: 'example.com' })).toEqual({
      ok: false,
      refused: 'https-only',
    })
    expect(addHost({ ...base, url: 'https://example.com', typedConfirm: 'other.com' })).toEqual({
      ok: false,
      refused: 'confirm-mismatch',
    })
    expect(
      addHost({ ...base, url: 'https://example.com/x', typedConfirm: ' Example.COM ' }),
    ).toEqual({ ok: true, host: 'example.com' })
    expect(addHost({ ...base, url: 'https://*.com', typedConfirm: '*.com' }).ok).toBe(false)
    expect(normalizeHost('https://example.com')).toBeNull()
    expect(normalizeHost('example.com')).toBe('example.com')
  })

  it('frames a listed provider and falls back to a bookmark card otherwise', () => {
    const frame = decideEmbed({ url: 'https://www.youtube.com/watch?v=abc123' })
    expect(frame).toEqual({
      kind: 'frame',
      providerId: 'youtube',
      src: 'https://www.youtube-nocookie.com/embed/abc123',
      sandbox: ['allow-scripts', 'allow-same-origin', 'allow-presentation'],
    })
    expect(decideEmbed({ url: 'https://example.com/x' })).toEqual({
      kind: 'bookmark',
      reason: 'unlisted-host',
    })
    expect(decideEmbed({ url: 'http://www.youtube.com/watch?v=abc' }).kind).toBe('bookmark')
    expect(decideEmbed({ url: 'https://vimeo.com/' })).toEqual({
      kind: 'bookmark',
      reason: 'no-id',
    })
    expect(providerFor('youtu.be')).toMatchObject({ id: 'youtube' })
    // The nocookie twin of a youtube.com URL is the same video on the host the embed template
    // already uses, so it must decide the same way. The ambient scene background frames
    // https://www.youtube-nocookie.com/embed/<id> directly, which is why the bare domain and the
    // wildcard are both on the provider.
    expect(providerFor('www.youtube-nocookie.com')).toMatchObject({ id: 'youtube' })
    expect(providerFor('youtube-nocookie.com')).toMatchObject({ id: 'youtube' })
    expect(decideEmbed({ url: 'https://www.youtube-nocookie.com/embed/abc123' })).toEqual({
      kind: 'frame',
      providerId: 'youtube',
      src: 'https://www.youtube-nocookie.com/embed/abc123',
      sandbox: ['allow-scripts', 'allow-same-origin', 'allow-presentation'],
    })
  })

  it('removes a host at once and counts embeds per host', () => {
    expect(removeHost(['a.com', 'b.com'], 'a.com').hosts).toEqual(['b.com'])
    expect(
      hostCounts(['https://a.com/1', 'https://www.a.com/2', 'https://b.com/3'], ['a.com', 'b.com']),
    ).toEqual([
      { host: 'a.com', count: 1 },
      { host: 'b.com', count: 1 },
    ])
  })
})

describe('skill graph (KNW-351)', () => {
  const node = (id: string, title = id) => ({ id, subjectId: 's1', title })

  it('checks the node title, description and per subject uniqueness', () => {
    expect(checkNode({ title: ' Basics ', subjectId: 's1', existing: [] })).toEqual({
      ok: true,
      title: 'Basics',
      normalized: 'basics',
    })
    expect(checkNode({ title: ' ', subjectId: 's1', existing: [] })).toEqual({
      ok: false,
      refused: 'empty-title',
    })
    expect(
      checkNode({ title: 'x'.repeat(NODE_TITLE_LIMIT + 1), subjectId: 's1', existing: [] }),
    ).toEqual({
      ok: false,
      refused: 'title-too-long',
    })
    expect(
      checkNode({
        title: 'x',
        description: 'd'.repeat(NODE_DESCRIPTION_LIMIT + 1),
        subjectId: 's1',
        existing: [],
      }),
    ).toEqual({ ok: false, refused: 'description-too-long' })
    expect(
      checkNode({ title: 'basics', subjectId: 's1', existing: [node('n1', 'Basics')] }),
    ).toEqual({
      ok: false,
      refused: 'title-clash',
    })
    expect(
      checkNode({ title: 'basics', subjectId: 's2', existing: [node('n1', 'Basics')] }).ok,
    ).toBe(true)
    const full = Array.from({ length: NODE_LIMIT }, (_, i) => node(`n${i}`))
    expect(checkNode({ title: 'new', subjectId: 's1', existing: full })).toEqual({
      ok: false,
      refused: 'too-many-nodes',
    })
  })

  it('refuses a self edge, a duplicate and a missing node', () => {
    const nodes = [node('a'), node('b')]
    const edges = [{ subjectId: 's1', from: 'a', to: 'b' }]
    expect(addEdge({ from: 'a', to: 'a', subjectId: 's1', nodes, edges })).toEqual({
      ok: false,
      refused: 'self-edge',
    })
    expect(addEdge({ from: 'a', to: 'b', subjectId: 's1', nodes, edges })).toEqual({
      ok: false,
      refused: 'duplicate',
    })
    expect(addEdge({ from: 'a', to: 'z', subjectId: 's1', nodes, edges })).toEqual({
      ok: false,
      refused: 'missing-node',
    })
  })

  it('flags a skip level edge as redundant but keeps it', () => {
    const nodes = [node('a'), node('b'), node('c')]
    const edges = [
      { subjectId: 's1', from: 'a', to: 'b' },
      { subjectId: 's1', from: 'b', to: 'c' },
    ]
    expect(addEdge({ from: 'a', to: 'c', subjectId: 's1', nodes, edges })).toEqual({
      ok: true,
      redundant: true,
    })
    expect(addEdge({ from: 'c', to: 'a', subjectId: 's1', nodes, edges })).toEqual({
      ok: true,
      redundant: false,
    })
    const full = Array.from({ length: EDGE_LIMIT }, (_, i) => ({
      subjectId: 's1',
      from: `x${i}`,
      to: `y${i}`,
    }))
    expect(addEdge({ from: 'a', to: 'b', subjectId: 's1', nodes, edges: full })).toEqual({
      ok: false,
      refused: 'too-many-edges',
    })
  })

  it('reconnects parents to children on delete, or removes the edges', () => {
    const edges = [
      { subjectId: 's1', from: 'p1', to: 'n' },
      { subjectId: 's1', from: 'p2', to: 'n' },
      { subjectId: 's1', from: 'n', to: 'c1' },
    ]
    expect(deleteNode({ nodeId: 'n', subjectId: 's1', edges, choice: 'remove' })).toEqual({
      action: 'remove',
      edges: [],
    })
    expect(deleteNode({ nodeId: 'n', subjectId: 's1', edges, choice: 'reconnect' }).edges).toEqual([
      { subjectId: 's1', from: 'p1', to: 'c1' },
      { subjectId: 's1', from: 'p2', to: 'c1' },
    ])
    expect(prerequisites('c1', edges)).toEqual(['n', 'p1', 'p2'])
  })
})

describe('skill graph, cycles and redundant edges (editor)', () => {
  const e = (from: string, to: string) => ({ subjectId: 's', from, to })

  it('sees a loop before it is stored', async () => {
    const { wouldCycle } = await import('../src/knowledge-space/skill-graph')
    const edges = [e('a', 'b'), e('b', 'c')]
    expect(wouldCycle(edges, 'c', 'a')).toBe(true)
    expect(wouldCycle(edges, 'a', 'c')).toBe(false)
  })

  it('flags the edge that skips a level and keeps it', async () => {
    const { redundantEdges } = await import('../src/knowledge-space/skill-graph')
    const edges = [e('a', 'b'), e('b', 'c'), e('a', 'c')]
    expect(redundantEdges(edges)).toEqual([e('a', 'c')])
    expect(redundantEdges([e('a', 'b'), e('b', 'c')])).toEqual([])
  })
})
