/** Entrance proof for /exam-sim/packs — see ../motion-entrance-proof.mjs for what it asserts. */
import { entranceProof } from '../motion-entrance-proof.mjs'

export default entranceProof({
  name: '/exam-sim/packs',
  entry: 'apps/web/tests/browser/entries/motion-exam-packs.tsx',
  surface: 'exam-sim.packs',
})
