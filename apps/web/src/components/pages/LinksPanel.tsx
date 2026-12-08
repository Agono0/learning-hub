'use client'
import React, { useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { commandBus } from '@/lib/command-bus'
import { useStoredSetting } from '@/lib/settings-store'
// The kit modules, not the `@/ui` barrel: the barrel re-exports every HUD, and this panel is a
// client component that would carry all of them into the bundle.
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useConfirm } from '@/components/ui/use-confirm'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

/** Enter and Space open a graph node, as on any button (spec 70 OLG-005 baseline). */
export function isGraphActivationKey(key: string): boolean {
  return key === 'Enter' || key === ' ' || key === 'Spacebar'
}

interface OutgoingLink {
  sourceBlockId: string
  occurrence: number
  rawTarget: string
  kind: 'page' | 'block'
  embed: boolean
  targetHeading: string | null
  targetPageId: string | null
  targetTitle: string | null
  resolved: boolean
}
interface Mention {
  pageId: string
  blockId: string
  pageTitle: string
  snippet: string
  match: string
  index: number
}
interface GraphNode {
  id: string
  title: string
  degree: number
}
interface GraphEdge {
  from: string
  to: string
  weight: number
}
interface LocalGraph {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

const SIZE = 240

/** Place the centre in the middle and the neighbours evenly on rings: stable, no physics, no dependency. */
export function layoutLocalGraph(graph: LocalGraph, centerId: string) {
  const others = graph.nodes.filter((n) => n.id !== centerId)
  const out = new Map<string, { x: number; y: number }>()
  out.set(centerId, { x: SIZE / 2, y: SIZE / 2 })
  others.forEach((n, i) => {
    const ring = i < 8 ? 0 : 1
    const inRing = ring === 0 ? Math.min(8, others.length) : others.length - 8
    const index = ring === 0 ? i : i - 8
    const angle = (2 * Math.PI * index) / Math.max(1, inRing) - Math.PI / 2
    const r = ring === 0 ? 70 : 108
    out.set(n.id, { x: SIZE / 2 + r * Math.cos(angle), y: SIZE / 2 + r * Math.sin(angle) })
  })
  return out
}

/** The page title a mention names, for the confirmation text: the first one, or "these pages". */
function pageTitleFor(mentions: readonly Mention[]): string {
  return mentions[0]?.pageTitle || 'Untitled'
}

/** What the mentions section needs, so it can be rendered on its own, without a running app. */
export interface MentionsSectionProps {
  mentions: readonly Mention[]
  mentionResult: string | null
  linkingAll: boolean
  t: (key: string, values?: Record<string, string | number>) => string
  onOpen: (id: string) => void
  linkIt: (m: Mention) => void
  linkAll: () => void
  ignore: (m: Mention, scope: 'match' | 'target') => void
}

/**
 * The unlinked mentions section, driven entirely by props. Behaviour-neutral extraction: the panel
 * passes the same list, result line and actions it already computes, so nothing about the requests,
 * the cap, the ignore actions or the link-all flow changes.
 */
export function MentionsSection({
  mentions,
  mentionResult,
  linkingAll,
  t,
  onOpen,
  linkIt,
  linkAll,
  ignore,
}: MentionsSectionProps) {
  return (
    <Panel
      as="section"
      data-testid="unlinked-mentions"
      aria-labelledby="unlinked-mentions"
      title={<span id="unlinked-mentions">{t('links.mentions.heading')}</span>}
      actions={
        mentions.length > 1 ? (
          <Button
            aria-label={t('links.mentions.linkAllLabel', {
              count: mentions.length,
              title: pageTitleFor(mentions),
            })}
            loading={linkingAll}
            onClick={() => void linkAll()}
          >
            {t('links.mentions.linkAll', { count: mentions.length })}
          </Button>
        ) : undefined
      }
    >
      {mentionResult ? (
        <Callout tone="success">
          <span data-testid="mentions-result">{mentionResult}</span>
        </Callout>
      ) : null}
      {mentions.length > 0 ? (
        <ul className="space-y-2">
          {mentions.map((m) => (
            <li
              key={`${m.blockId}-${m.match}`}
              dir="auto"
              className="panel-inset flex flex-col gap-2 p-3"
            >
              <button
                type="button"
                className="w-fit text-start text-sm font-semibold underline decoration-1 underline-offset-2 hover:text-hub-accent"
                onClick={() => onOpen(m.pageId)}
              >
                {m.pageTitle || 'Untitled'}
              </button>
              <p className="text-sm text-secondary">{m.snippet}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  aria-label={t('links.mentions.linkItLabel', {
                    match: m.match,
                    page: m.pageTitle || 'Untitled',
                  })}
                  onClick={() => void linkIt(m)}
                >
                  {t('links.mentions.linkIt')}
                </Button>
                <Button
                  variant="ghost"
                  aria-label={t('links.mentions.ignoreLabel', {
                    match: m.match,
                    page: m.pageTitle || 'Untitled',
                  })}
                  onClick={() => void ignore(m, 'match')}
                >
                  {t('links.mentions.ignore')}
                </Button>
                {/* The rare, wide-scope ignore: pushed to the far end and set one step down the
                    scale, so it never reads as loud as "Link it". The small type goes on a span
                    because `.btn-ghost` is unlayered CSS and beats a utility on the button. */}
                <Button
                  variant="ghost"
                  className="ms-auto"
                  aria-label={t('links.mentions.ignoreTitleLabel', {
                    title: m.pageTitle || 'Untitled',
                  })}
                  onClick={() => void ignore(m, 'target')}
                >
                  <span className="text-xs font-normal text-tertiary">
                    {t('links.mentions.ignoreTitle')}
                  </span>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {!mentions.length && !mentionResult ? (
        <p className="text-sm text-tertiary">{t('links.mentions.empty')}</p>
      ) : null}
    </Panel>
  )
}

export function LinksPanel({
  workspaceId,
  pageId,
  onOpen,
}: {
  workspaceId: string
  pageId: string
  onOpen: (id: string) => void
}) {
  const [links, setLinks] = useState<OutgoingLink[]>([])
  const [mentions, setMentions] = useState<Mention[]>([])
  const [graph, setGraph] = useState<LocalGraph>({ nodes: [], edges: [] })
  const [depth, setDepth] = useState(1)
  const [failed, setFailed] = useState(false)
  const [outgoingHidden, setOutgoingHidden] = useState(false)
  const [reload, setReload] = useState(0)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [mentionResult, setMentionResult] = useState<string | null>(null)
  const [linkingAll, setLinkingAll] = useState(false)
  const { ask, confirmDialog } = useConfirm()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  // notes.outgoing-links.toggle folds the list; notes.graph.local scrolls to the local graph.
  useEffect(() => {
    const offs = [
      commandBus.register('notes.outgoing-links.toggle', () => setOutgoingHidden((h) => !h)),
      commandBus.register('notes.graph.local', () => {
        const el = document.querySelector<HTMLElement>('[data-testid="local-graph"]')
        if (!el) return false
        el.scrollIntoView({ block: 'center' })
        el.querySelector<HTMLElement>('select')?.focus()
      }),
    ]
    return () => offs.forEach((off) => off())
  }, [])

  // "Link it": the mention becomes a link in its own page, then both lists reload.
  const linkIt = async (m: Mention) => {
    setLinkError(null)
    try {
      await pagesRequest(`pages/${pageId}/mentions`, workspaceId, 'POST', {
        blockId: m.blockId,
        index: m.index,
        match: m.match,
      })
      setReload((n) => n + 1)
    } catch {
      setLinkError(t('links.mentions.failed'))
      setReload((n) => n + 1)
    }
  }

  // "Link all": one confirmation with the count, then one call that writes the whole list in one
  // transaction, so the change is one undo step (KNW-311 rule 2). The answer says what happened.
  const linkAll = async () => {
    if (!mentions.length || linkingAll) return
    const count = mentions.length
    // The confirmation is the app's own dialog, not a browser one: design law §2.4 bans
    // window.confirm, and the answer is what starts the write.
    const confirmed = await ask({
      title: t('links.mentions.confirmTitle', { count, title: pageTitleFor(mentions) }),
      description: t('links.mentions.confirmBody'),
      confirmLabel: t('links.mentions.linkAll', { count }),
      cancelLabel: t('links.mentions.cancel'),
    })
    if (!confirmed) return
    setLinkError(null)
    setMentionResult(null)
    setLinkingAll(true)
    try {
      const out = await pagesRequest<{
        linked: number
        skipped: { reason: string }[]
        ignored?: number
      }>(`pages/${pageId}/mentions/link-all`, workspaceId, 'POST', {
        items: mentions.map((m) => ({ blockId: m.blockId, index: m.index, match: m.match })),
      })
      setMentionResult(
        t('links.mentions.resultWithIgnored', {
          linked: out.linked,
          skipped: out.skipped.length,
          ignored: out.ignored ?? 0,
        }),
      )
    } catch {
      setLinkError(t('links.mentions.failed'))
    } finally {
      setLinkingAll(false)
      setReload((n) => n + 1)
    }
  }

  // Ignore one match, or every mention of the same title on this page. The rule is remembered by
  // source, target and the text, so it survives a rescan (KNW-311 rules 4 and 5).
  const ignore = async (m: Mention, scope: 'match' | 'target') => {
    setLinkError(null)
    setMentionResult(null)
    try {
      await pagesRequest('mentions/ignore', workspaceId, 'POST', {
        sourcePageId: m.pageId,
        targetPageId: pageId,
        scope,
        ...(scope === 'match' ? { matchText: m.match } : {}),
      })
    } catch {
      setLinkError(t('links.mentions.failed'))
    } finally {
      setReload((n) => n + 1)
    }
  }

  // "Create page" on an unresolved link: a page with the link's title makes the link resolve, so
  // the same transaction that creates it rebuilds the workspace link index and the panel reloads.
  const createPage = async (rawTarget: string) => {
    setLinkError(null)
    const title = rawTarget.split('#')[0].trim()
    if (!title) return
    try {
      const { page } = await pagesRequest<{ page: { id: string } }>('pages', workspaceId, 'POST', {
        title,
      })
      setReload((n) => n + 1)
      onOpen(page.id)
    } catch {
      setLinkError(t('m1.links.pageNotCreated'))
      setReload((n) => n + 1)
    }
  }

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reload
    let live = true
    setFailed(false)
    Promise.all([
      pagesRequest<{ links: OutgoingLink[] }>(`pages/${pageId}/links`, workspaceId),
      pagesRequest<{ mentions: Mention[] }>(`pages/${pageId}/mentions`, workspaceId),
    ])
      .then(([l, m]) => {
        if (!live) return
        setLinks(l.links)
        setMentions(m.mentions)
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId, reload])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reload
    let live = true
    pagesRequest<LocalGraph>(`pages/${pageId}/graph?depth=${depth}`, workspaceId)
      .then((g) => live && setGraph(g))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId, pageId, depth, reload])

  const positions = layoutLocalGraph(graph, pageId)
  return (
    <div className="mt-6 space-y-6 border-t pt-4" data-testid="links-panel">
      {failed && (
        <p role="alert" className="text-sm text-danger-text">
          Links could not be loaded.
        </p>
      )}
      {linkError && (
        <p role="alert" className="text-sm text-danger-text">
          {linkError}
        </p>
      )}
      <section aria-labelledby="outgoing-links" data-testid="outgoing-links">
        <h2 id="outgoing-links" className="font-medium">
          <button
            className="min-h-11 text-start"
            aria-expanded={!outgoingHidden}
            onClick={() => setOutgoingHidden((h) => !h)}
          >
            {t('links.outgoing', { count: links.length })}
          </button>
        </h2>
        {outgoingHidden ? null : links.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {links.map((l) => (
              <li key={`${l.sourceBlockId}-${l.occurrence}`} dir="auto">
                {l.embed ? 'Embed: ' : ''}
                {l.resolved && l.targetPageId ? (
                  <button
                    className="min-h-11 text-start underline"
                    onClick={() => onOpen(l.targetPageId!)}
                  >
                    {l.targetTitle || 'Untitled'}
                    {l.targetHeading ? ` # ${l.targetHeading}` : ''}
                  </button>
                ) : (
                  <>
                    <span className="opacity-70">
                      {l.rawTarget || 'This page'}
                      {l.targetHeading ? ` # ${l.targetHeading}` : ''} (not found)
                    </span>
                    {l.kind === 'page' ? (
                      <button
                        className="ms-2 min-h-11 rounded border px-3"
                        aria-label={`Create page ${l.rawTarget || 'This page'}`}
                        onClick={() => void createPage(l.rawTarget)}
                      >
                        Create page
                      </button>
                    ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm opacity-60">{t('links.outgoing.empty')}</p>
        )}
      </section>
      <MentionsSection
        mentions={mentions}
        mentionResult={mentionResult}
        linkingAll={linkingAll}
        t={t}
        onOpen={onOpen}
        linkIt={(m) => void linkIt(m)}
        linkAll={() => void linkAll()}
        ignore={(m, scope) => void ignore(m, scope)}
      />
      <section aria-labelledby="local-graph" data-testid="local-graph">
        <div className="flex items-center justify-between">
          <h2 id="local-graph" className="font-medium">
            {t('links.localGraph')}
          </h2>
          <label className="text-sm">
            {t('links.depth')}{' '}
            <select
              className="min-h-11 rounded border px-2"
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
            >
              {[1, 2, 3].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        {graph.nodes.length > 1 ? (
          <svg
            role="group"
            aria-label={t('links.localGraphAria')}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="mt-2 w-full max-w-xs"
          >
            {graph.edges.map((e) => {
              const a = positions.get(e.from),
                b = positions.get(e.to)
              return a && b ? (
                <line
                  key={`${e.from}-${e.to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="currentColor"
                  opacity={0.3}
                />
              ) : null
            })}
            {graph.nodes.map((n) => {
              const p = positions.get(n.id)
              if (!p) return null
              return (
                <g
                  key={n.id}
                  {...(n.id === pageId
                    ? {}
                    : {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': n.title || 'Untitled',
                        onKeyDown: (e: React.KeyboardEvent) => {
                          if (isGraphActivationKey(e.key)) {
                            e.preventDefault()
                            onOpen(n.id)
                          }
                        },
                      })}
                  onClick={() => n.id !== pageId && onOpen(n.id)}
                  className="cursor-pointer focus-visible:outline focus-visible:outline-2"
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={n.id === pageId ? 9 : 6}
                    fill="currentColor"
                    opacity={n.id === pageId ? 1 : 0.6}
                  />
                  <text
                    x={p.x}
                    y={p.y + 18}
                    fontSize="8"
                    textAnchor="middle"
                    fill="currentColor"
                    style={{ unicodeBidi: 'plaintext' }}
                  >
                    {n.title.length > 14 ? `${n.title.slice(0, 13)}…` : n.title}
                  </text>
                </g>
              )
            })}
          </svg>
        ) : (
          <p className="mt-2 text-sm opacity-60">{t('links.localGraph.empty')}</p>
        )}
      </section>
      {confirmDialog}
    </div>
  )
}
