import type { Migration } from './runner'

/**
 * A text direction per block (spec 09 COL-1210): auto, ltr or rtl. The column is nullable, so every
 * existing block reads as auto and nothing has to be rewritten. Guarded so a database that already
 * carries the column is left alone.
 */
export const blockDirectionMigration: Migration = {
  id: 483,
  name: 'block-direction',
  up(ctx) {
    const columns = ctx.raw.prepare(`PRAGMA table_info(workspace_blocks)`).all() as {
      name: string
    }[]
    if (!columns.some((column) => column.name === 'dir'))
      ctx.raw.exec(`ALTER TABLE workspace_blocks ADD COLUMN dir TEXT`)
  },
}
