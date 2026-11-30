/**
 * The block surface is opt-in: the page body is still the Markdown textarea until this flag is on,
 * so mounting it is one line in the page workspace and nothing changes while the flag is off.
 */
export function blocksEditorEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BLOCKS_EDITOR === '1'
}
