import type { Migration } from './runner'

/**
 * 713, the subject skill graph (spec 05.26 KNW-351).
 *
 * `packages/core/src/knowledge-space/skill-graph.ts` decides what a node and an edge may be, over
 * text ids and a subject. The live skill DAG (`skills`, `skill_edges`) has integer ids and no
 * subject, and it drives mastery and unlocking, so the editor does not write it. These three tables
 * are the authoring graph instead. Nothing existing changes shape.
 *
 *   skill_subjects      one per drawing, unique by the normalized name for each person
 *   skill_graph_nodes   text id minted once and never reused; the title is unique within a subject
 *                       by its normalized form (the index backs `checkNode`)
 *   skill_graph_edges   a directed pair per subject; redundant edges are worked out on read
 *
 * Deleting a subject cascades to its nodes and edges. Deleting a node is done by the repo, which
 * applies the person's choice (reconnect parents to children, or remove its edges) first.
 */
export const skillSubjectGraphMigration: Migration = {
  id: 713,
  name: 'skill-subject-graph',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS skill_subjects (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        normalized_name TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS skill_subjects_user_name_idx
        ON skill_subjects (user_id, normalized_name);
      CREATE TABLE IF NOT EXISTS skill_graph_nodes (
        id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL REFERENCES skill_subjects (id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        normalized_title TEXT NOT NULL,
        description TEXT,
        teaches_json TEXT NOT NULL DEFAULT '[]',
        tests_json TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS skill_graph_nodes_title_idx
        ON skill_graph_nodes (subject_id, normalized_title);
      CREATE INDEX IF NOT EXISTS skill_graph_nodes_subject_idx ON skill_graph_nodes (subject_id);
      CREATE TABLE IF NOT EXISTS skill_graph_edges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject_id TEXT NOT NULL REFERENCES skill_subjects (id) ON DELETE CASCADE,
        from_node_id TEXT NOT NULL REFERENCES skill_graph_nodes (id) ON DELETE CASCADE,
        to_node_id TEXT NOT NULL REFERENCES skill_graph_nodes (id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS skill_graph_edges_pair_idx
        ON skill_graph_edges (subject_id, from_node_id, to_node_id);
      CREATE INDEX IF NOT EXISTS skill_graph_edges_subject_idx ON skill_graph_edges (subject_id);
    `)
  },
}
