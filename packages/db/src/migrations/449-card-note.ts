/**
 * 449, a personal note on a card (lane 11b, spec 10.47 PNT-001).
 *
 * The note is the learner's margin: one nullable text column on the card, never part of `content`, so
 * no format renderer, computation, share or export of shared output ever reads it. Additive,
 * device-local, idempotent; existing cards simply have no note.
 */
import type { Migration } from './runner'

export const cardNoteMigration: Migration = {
  id: 449,
  name: 'card-note',
  up(ctx) {
    ctx.addColumn('cards', 'note', 'TEXT')
  },
}
