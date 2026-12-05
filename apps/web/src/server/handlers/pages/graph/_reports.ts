/**
 * The four graph reports the insight cards point at (spec 05 KNW-202 to KNW-205).
 *
 * Every report is built from the stored link graph and the stored link rows, so a card that says
 * "12 orphans" opens a list with those 12 pages. Each report is capped and says how many rows it
 * left out.
 */
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import {
  MIN_PAGES_FOR_BRIDGES,
  REPORT_ROW_CAP,
  bridgePages,
} from '@learning-hub/core/pages/graph-analysis'
import { crossClusterPairs, detectClusters } from '@learning-hub/core/pages/graph-clusters'
import { orphanPages } from '@learning-hub/core/pages/link-graph'
import { graphFacts } from './insights/route'

export type GraphReportKind = 'bridges' | 'orphans' | 'pairs' | 'broken-links'

export interface GraphReportRow {
  id: string
  title: string
  /** A second page for a pair report. */
  otherId?: string
  otherTitle?: string
  /** The number the card showed: links broken, neighbours shared, components added. */
  count: number
}

export interface GraphReport {
  kind: GraphReportKind
  rows: GraphReportRow[]
  total: number
  capped: boolean
  /** Bridges need a graph of a certain size; below it the report says so instead of listing. */
  tooSmall?: true
  minPages?: number
}

const cap = (rows: GraphReportRow[], extra: Partial<GraphReport> = {}): GraphReport => ({
  kind: extra.kind ?? 'orphans',
  rows: rows.slice(0, REPORT_ROW_CAP),
  total: rows.length,
  capped: rows.length > REPORT_ROW_CAP,
  ...extra,
})

export function bridgeReport(workspaceId: string): GraphReport {
  const graph = storedLinkGraph(workspaceId)
  const title = new Map(graph.nodes.map((n) => [n.id, n.title]))
  const bridges = bridgePages(graph)
  if ('tooSmall' in bridges)
    return {
      kind: 'bridges',
      rows: [],
      total: 0,
      capped: false,
      tooSmall: true,
      minPages: MIN_PAGES_FOR_BRIDGES,
    }
  return cap(
    bridges.map((b) => ({
      id: b.id,
      title: title.get(b.id) ?? '',
      count: b.componentsAdded,
    })),
    { kind: 'bridges' },
  )
}

export function orphanReport(workspaceId: string): GraphReport {
  const graph = storedLinkGraph(workspaceId)
  return cap(
    orphanPages(graph).map((n) => ({ id: n.id, title: n.title, count: 0 })),
    { kind: 'orphans' },
  )
}

export function pairReport(workspaceId: string): GraphReport {
  const graph = storedLinkGraph(workspaceId)
  const title = new Map(graph.nodes.map((n) => [n.id, n.title]))
  const labels = detectClusters(graph)
  return cap(
    crossClusterPairs(graph, labels, 1000).map((p) => ({
      id: p.a,
      title: title.get(p.a) ?? '',
      otherId: p.b,
      otherTitle: title.get(p.b) ?? '',
      count: p.shared,
    })),
    { kind: 'pairs' },
  )
}

export function brokenLinkReport(workspaceId: string): GraphReport {
  const graph = storedLinkGraph(workspaceId)
  const title = new Map(graph.nodes.map((n) => [n.id, n.title]))
  const facts = graphFacts(workspaceId)
  return cap(
    [...facts.broken.entries()]
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .map(([id, count]) => ({ id, title: title.get(id) ?? '', count })),
    { kind: 'broken-links' },
  )
}
