import { matchingBreakpoints, type TemplateDocument } from '../template-doc'

/**
 * Is a node hidden at this width? Matching breakpoints are read in cascade order and the last one
 * that says anything wins, so a tablet "show" overrides a base "hide" (VTB-130, VTB-110 rule 6).
 */
export function isHiddenAt(doc: TemplateDocument, nodeId: string, width: number): boolean {
  const node = doc.nodes[nodeId]
  if (!node) return false
  let hidden = false
  for (const b of matchingBreakpoints(doc.breakpoints, width)) {
    const v = node.hidden[b.id]
    if (v !== undefined) hidden = v
  }
  return hidden
}

/** Id of the narrowest-first breakpoint that matches the width and is the most specific. */
export function activeBreakpointId(doc: TemplateDocument, width: number): string | undefined {
  const m = matchingBreakpoints(doc.breakpoints, width)
  return m[m.length - 1]?.id
}
