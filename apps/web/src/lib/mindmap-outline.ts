/**
 * @file mindmap-outline.ts
 * @description The markdown outline a saved mind map opens as. A map with no stored nodes opens as
 * its own title alone, never as whatever outline the editor held before, so Save cannot write one
 * map's content into another's row.
 */
import type { MindmapNode } from '@learning-hub/core/visual'

export function outlineFromNodes(title: string, nodes: MindmapNode[]): string {
  let md = `# ${title}\n`
  for (const n of nodes) {
    if (n.parentId === 'root') md += `- ${n.text}\n`
    else if (n.parentId) md += `  - ${n.text}\n`
  }
  return md
}
