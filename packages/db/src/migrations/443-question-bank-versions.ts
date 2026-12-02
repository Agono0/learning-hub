/**
 * 443, question banks that more than one course draws from (lane 12, spec 20.21 LMS-210).
 *
 * A bank holds its items under stable keys and moves a version forward on every edit; a course pins
 * one version and reads the frozen snapshot, so a later bank edit never reaches it unasked. Every
 * step is additive and idempotent: a fresh database already has all of it from `schema.ts`.
 */
import type { Migration } from './runner'

export const questionBankVersionsMigration: Migration = {
  id: 443,
  name: 'question-bank-versions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "question_banks" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "owner_id" text NOT NULL,
        "title" text NOT NULL,
        "description" text,
        "version" integer DEFAULT 1 NOT NULL,
        "created_at" integer NOT NULL,
        "updated_at" integer NOT NULL
      );
    `)
    ctx.createIndex('question_banks_owner_idx', 'question_banks', ['owner_id'])

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "question_bank_items" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "bank_id" integer NOT NULL REFERENCES "question_banks"("id") ON DELETE cascade,
        "item_key" text NOT NULL,
        "exercise" text NOT NULL,
        "position" integer DEFAULT 0 NOT NULL,
        "version" integer DEFAULT 1 NOT NULL,
        "archived_at" integer,
        "created_at" integer NOT NULL,
        "updated_at" integer NOT NULL
      );
    `)
    ctx.createIndex('question_bank_items_key_idx', 'question_bank_items', ['bank_id', 'item_key'], {
      unique: true,
    })

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "question_bank_versions" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "bank_id" integer NOT NULL REFERENCES "question_banks"("id") ON DELETE cascade,
        "version" integer NOT NULL,
        "snapshot" text NOT NULL,
        "note" text,
        "created_by" text NOT NULL,
        "created_at" integer NOT NULL
      );
    `)
    ctx.createIndex(
      'question_bank_versions_idx',
      'question_bank_versions',
      ['bank_id', 'version'],
      { unique: true },
    )

    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "course_question_bank_pins" (
        "course_id" integer PRIMARY KEY NOT NULL REFERENCES "courses"("id") ON DELETE cascade,
        "bank_id" integer NOT NULL REFERENCES "question_banks"("id") ON DELETE restrict,
        "pinned_version" integer NOT NULL,
        "pinned_at" integer NOT NULL,
        "pinned_by" text NOT NULL
      );
    `)

    // Which bank and version an attempt was graded against, so an edit can never rewrite a mark
    // already awarded (LMS-210 rule 3). Older attempts read as "no bank".
    ctx.addColumn('course_exam_attempts', 'bank_id', 'INTEGER')
    ctx.addColumn('course_exam_attempts', 'bank_version', 'INTEGER')
  },
}
