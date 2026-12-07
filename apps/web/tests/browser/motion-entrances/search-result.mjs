/** Entrance proof for /search/result — see ../motion-entrance-proof.mjs for what it asserts. */
import { entranceProof } from '../motion-entrance-proof.mjs'

export default entranceProof({
  name: '/search/result',
  entry: 'apps/web/tests/browser/entries/motion-search-result.tsx',
  surface: 'search.result',
})
