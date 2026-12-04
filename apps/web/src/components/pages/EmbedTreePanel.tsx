'use client'
import React, { useEffect, useState } from 'react'
import {
  EMBED_MAX_DEPTH,
  resolveEmbedTree,
  type EmbedNode,
  type EmbedRef,
  type EmbedTreeResult,
} from '@learning-hub/core/embeds/cycle'
import { currentAppLocale } from '@/lib/app-locale'
import { apiGet } from '@/lib/transport'

/**
 * What the embeds in this page would show when it opens, and what they would not (KNW embed rules).
 * A page that embeds another page which embeds it back would repeat forever, so the walk stops at
 * the repeat and says where the loop closes, so the author can fix it at the source. Nesting stops
 * at three levels and the number of rendered embeds per page is capped; both are said out loud
 * instead of leaving a gap. A page with no embeds shows nothing.
 *
 * The page graph comes from the links query route, one call per embedded page, over at most
 * three hops: exactly the pages the walk can reach. Copy is in both interface languages here
 * because the shared page catalogs belong to another lane.
 */

type Lang = 'en' | 'ar'

const COPY = {
  en: {
    title: 'Embeds in this page',
    loop: (path: string) => `This embed loops back: ${path}`,
    tooDeep: (n: number) => `Nested more than ${n} levels, so it opens as a link.`,
    budget: 'Too many embeds on this page, so this one is not shown.',
    failed: 'The embeds could not be read.',
    arrow: ' > ',
  },
  ar: {
    title: 'التضمينات في هذه الصفحة',
    loop: (path: string) => `هذا التضمين يعود إلى نفسه: ${path}`,
    tooDeep: (n: number) => `متداخل أكثر من ${n} مستويات، لذلك يُفتح كرابط.`,
    budget: 'تضمينات كثيرة في هذه الصفحة، لذلك لا يُعرض هذا التضمين.',
    failed: 'تعذّرت قراءة التضمينات.',
    arrow: ' < ',
  },
} as const

interface EmbedQuery {
  nodes: { pageId: string; distance: number }[]
  titles?: Record<string, string>
}

/** How far the walk can reach: the page itself, then three hops of embeds. */
const HOPS = EMBED_MAX_DEPTH

export async function loadEmbedGraph(
  workspaceId: string,
  rootId: string,
  fetchEmbeds: (pageId: string) => Promise<EmbedQuery> = (pageId) =>
    apiGet<EmbedQuery>(
      `/api/links/query?workspaceId=${encodeURIComponent(workspaceId)}&pageId=${encodeURIComponent(
        pageId,
      )}&direction=out&depth=1&types=embed`,
    ),
): Promise<{ embeds: Map<string, EmbedRef[]>; titles: Record<string, string> }> {
  const embeds = new Map<string, EmbedRef[]>()
  const titles: Record<string, string> = {}
  let layer = [rootId]
  for (let hop = 0; hop <= HOPS && layer.length > 0; hop++) {
    const answers = await Promise.all(layer.map((id) => fetchEmbeds(id)))
    const next: string[] = []
    answers.forEach((answer, i) => {
      const id = layer[i]!
      Object.assign(titles, answer.titles ?? {})
      const refs = answer.nodes.filter((n) => n.distance === 1).map((n) => ({ page: n.pageId }))
      embeds.set(id, refs)
      for (const ref of refs) if (!embeds.has(ref.page) && !next.includes(ref.page)) next.push(ref.page)
    })
    layer = next
  }
  return { embeds, titles }
}

function Row({
  node,
  titles,
  words,
}: {
  node: EmbedNode
  titles: Record<string, string>
  words: (typeof COPY)[Lang]
}) {
  const name = titles[node.page] || node.page
  return (
    <li>
      <span dir="auto">{name}</span>
      {node.kind === 'depth' ? (
        <span className="block opacity-60">{words.tooDeep(EMBED_MAX_DEPTH)}</span>
      ) : null}
      {node.kind === 'budget' ? <span className="block opacity-60">{words.budget}</span> : null}
      {node.children.length > 0 ? (
        <ul className="ms-4 mt-1 space-y-1">
          {node.children.map((child, i) => (
            <Row key={`${child.page}-${i}`} node={child} titles={titles} words={words} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function EmbedTreeView({
  tree,
  titles,
  lang,
}: {
  tree: EmbedTreeResult
  titles: Record<string, string>
  lang: Lang
}) {
  const words = COPY[lang]
  if (tree.nodes.length === 0) return null
  return (
    <section
      data-testid="embed-tree-panel"
      aria-label={words.title}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">{words.title}</h2>
      {tree.cycles.map((cycle, i) => (
        <p
          key={i}
          role="alert"
          className="mt-2 text-xs text-amber-800 dark:text-amber-300"
        >
          {words.loop(cycle.path.map((p) => titles[p] || p).join(words.arrow))}
        </p>
      ))}
      <ul className="mt-2 space-y-1 text-xs">
        {tree.nodes.map((node, i) => (
          <Row key={`${node.page}-${i}`} node={node} titles={titles} words={words} />
        ))}
      </ul>
    </section>
  )
}

export function EmbedTreePanel({
  workspaceId = '',
  pageId = '',
}: {
  workspaceId?: string
  pageId?: string
}) {
  const [state, setState] = useState<
    { tree: EmbedTreeResult; titles: Record<string, string> } | 'failed' | null
  >(null)
  const lang: Lang = currentAppLocale() === 'ar' ? 'ar' : 'en'

  useEffect(() => {
    if (!workspaceId || !pageId) return
    let live = true
    loadEmbedGraph(workspaceId, pageId)
      .then(({ embeds, titles }) => {
        if (!live) return
        setState({ tree: resolveEmbedTree(pageId, (p) => embeds.get(p) ?? []), titles })
      })
      .catch(() => live && setState('failed'))
    return () => {
      live = false
    }
  }, [workspaceId, pageId])

  if (state === null) return null
  if (state === 'failed')
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {COPY[lang].failed}
      </p>
    )
  return <EmbedTreeView tree={state.tree} titles={state.titles} lang={lang} />
}
