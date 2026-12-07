/** Entrance proof for /reading/book/:id — see ../motion-entrance-proof.mjs for what it asserts. */
import { entranceProof } from '../motion-entrance-proof.mjs'

export default entranceProof({
  name: '/reading/book/:id',
  entry: 'apps/web/tests/browser/entries/motion-reading-book.tsx',
  surface: 'reading.book',
})
