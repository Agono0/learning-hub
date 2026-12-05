import type { Migration } from './runner'

/**
 * The capture mail receiver's storage (spec 17.04 EML-001..004, 17.12 WFD-007, WFD-008).
 *
 * Five tables, each one thing the receiver cannot answer from a row it is about to write:
 *
 * - `capture_mail_addresses` is the address table: the random local part (which is the credential),
 *   its label, the destination and tags an alias files itself through, and the two timestamps that
 *   end it - `revoked_at` for a person who turned it off, `expires_at` for a rotated-away address
 *   still inside its 24 hour grace;
 * - `capture_mail_rules` is the allow and block list, keyed by (kind, rule) so a sender cannot be
 *   on the same list twice; the block list wins when a sender is on both;
 * - `capture_mail_messages` is one row per delivery the receiver decided about, and the pair
 *   (address, message id) is what makes a duplicate delivery a no-op. It is also what the daily and
 *   hourly limits count. `capture_id` is set only for a message that became a capture;
 * - `capture_mail_held` is mail over a limit. It is its own table so a held message is never a
 *   capture and never shows up in the inbox count;
 * - `capture_mail_events` is what the receiver refused, as a kind and a time and no content, for the
 *   repeated abuse report.
 *
 * Number 619: 618 is the highest on origin/main. Additive and idempotent: a database created from
 * `schema.ts` already has all five tables, and an existing one gets them here.
 */
export const captureMailMigration: Migration = {
  id: 619,
  name: 'capture-mail',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_mail_addresses (
        id TEXT PRIMARY KEY NOT NULL,
        local_part TEXT NOT NULL,
        label TEXT NOT NULL,
        destination_id TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        revoked_at TEXT,
        expires_at TEXT
      );
    `)
    ctx.createIndex('capture_mail_addresses_local_idx', 'capture_mail_addresses', ['local_part'], {
      unique: true,
    })

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_mail_rules (
        rule TEXT NOT NULL,
        kind TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (kind, rule)
      );
    `)

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_mail_messages (
        address_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        received_at TEXT NOT NULL,
        outcome TEXT NOT NULL,
        capture_id INTEGER,
        PRIMARY KEY (address_id, message_id)
      );
    `)
    ctx.createIndex('capture_mail_messages_received_idx', 'capture_mail_messages', ['received_at'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_mail_held (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        address_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        sender TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        byte_size INTEGER NOT NULL,
        reason TEXT NOT NULL,
        received_at TEXT NOT NULL,
        released_at TEXT,
        deleted_at TEXT
      );
    `)
    ctx.createIndex('capture_mail_held_open_idx', 'capture_mail_held', [
      'released_at',
      'deleted_at',
    ])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_mail_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        kind TEXT NOT NULL,
        at TEXT NOT NULL
      );
    `)
    ctx.createIndex('capture_mail_events_at_idx', 'capture_mail_events', ['at'])
  },
}
