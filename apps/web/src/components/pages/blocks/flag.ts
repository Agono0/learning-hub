/**
 * The block surface is on by default: a page body is edited as blocks, and `NEXT_PUBLIC_BLOCKS_EDITOR=0`
 * is the switch that puts the Markdown body back. Reading the variable this way keeps one seam for
 * the page workspace, so the choice is a build flag and not a second code path.
 */
export function blocksEditorEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BLOCKS_EDITOR !== '0'
}
