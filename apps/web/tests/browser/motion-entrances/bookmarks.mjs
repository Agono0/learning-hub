/** Entrance proof for /bookmarks — see ../motion-entrance-proof.mjs for what it asserts. */
import { entranceProof } from '../motion-entrance-proof.mjs'

export default entranceProof({
  name: '/bookmarks',
  entry: 'apps/web/tests/browser/entries/motion-bookmarks.tsx',
  surface: 'bookmarks.page',
  ready: 'Attention and memory',
})
