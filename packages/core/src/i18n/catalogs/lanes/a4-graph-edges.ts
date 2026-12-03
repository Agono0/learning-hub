/**
 * Message keys owned by lane A4 (spec 05 linking and knowledge graph) for graph edges and their
 * kinds. The kinds themselves are a closed list in packages/core/src/knowledge-graph/edges.ts, so a
 * new kind needs an entry there and a key here. Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'edge.kind.link': 'Link',
  'edge.kind.relation': 'Relation',
  'edge.kind.embed': 'Embed',
  'edge.filter.all': 'All edges',
  'edge.filter.label': 'Edge kind',
  'edge.count.label': 'Edges by kind',
}

export const ar: Record<string, string> = {
  'edge.kind.link': 'رابط',
  'edge.kind.relation': 'علاقة',
  'edge.kind.embed': 'تضمين',
  'edge.filter.all': 'كل الحواف',
  'edge.filter.label': 'نوع الحافة',
  'edge.count.label': 'الحواف حسب النوع',
}
