PRAGMA foreign_keys=OFF;
BEGIN TRANSACTION;
CREATE TABLE `academic_calendar_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `calendar_id` integer NOT NULL,
  `version` integer NOT NULL,
  `periods` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`calendar_id`) REFERENCES `academic_calendars`(`id`) ON DELETE cascade
);
CREATE TABLE `academic_calendars` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name_en` text NOT NULL,
  `name_ar` text NOT NULL,
  `region_tag` text NOT NULL DEFAULT 'any',
  `source_note` text NOT NULL DEFAULT '',
  `version` integer NOT NULL DEFAULT 1,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `academic_periods` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `calendar_id` integer NOT NULL,
  `name_en` text NOT NULL,
  `name_ar` text NOT NULL,
  `start_date` text NOT NULL,
  `end_date` text NOT NULL,
  `position` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`calendar_id`) REFERENCES `academic_calendars`(`id`) ON DELETE cascade
);
CREATE TABLE `access_grants` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `scope` text NOT NULL DEFAULT 'page',
  `principal_kind` text NOT NULL DEFAULT 'user',
  `principal_id` text NOT NULL,
  `role` text NOT NULL,
  `effect` text NOT NULL DEFAULT 'allow',
  `expires_at_ms` integer,
  `created_by` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `access_links` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `role` text NOT NULL,
  `expires_at_ms` integer,
  `revoked_at_ms` integer,
  `created_by` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `access_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `user_id` text NOT NULL,
  `level` text NOT NULL,
  `note` text NOT NULL,
  `state` text NOT NULL,
  `created_at` integer NOT NULL,
  `decided_by` text,
  `decided_at` integer,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `accommodation_reviews` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `term_start` integer NOT NULL,
  `term_end` integer NOT NULL,
  `item_kind` text NOT NULL,
  `item_id` integer NOT NULL,
  `decision` text,
  `reviewer_id` text,
  `decided_at` integer
);
CREATE TABLE `accommodations` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL,
  `factor_value` integer NOT NULL,
  `reason_code` text NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `granted_by` text NOT NULL,
  `granted_at` integer NOT NULL,
  `withdrawn_at` integer,
  `hidden_by_learner` integer NOT NULL DEFAULT false,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `achievements` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `key` text NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `unlocked_at` text
);
CREATE TABLE `agenda_skips` (
  `day_key` text NOT NULL,
  `kind` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`day_key`, `kind`)
);
CREATE TABLE `analogy_progress` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `suite_id` text NOT NULL,
  `surface` text NOT NULL DEFAULT 'analogy',
  `stage` integer NOT NULL DEFAULT 1,
  `trace_id` text,
  `principle_ids` text NOT NULL DEFAULT '[]',
  `answers` text NOT NULL DEFAULT '{}',
  `analogy_score` integer,
  `apprenticeship_score` integer,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `anki_sync_mappings` (
  `card_id` integer PRIMARY KEY NOT NULL,
  `anki_note_id` integer NOT NULL,
  `anki_card_id` integer,
  `sync_mode` text NOT NULL DEFAULT 'live_loopback',
  `last_sync_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `annotation_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `annotation_id` integer NOT NULL,
  `source_id` integer NOT NULL,
  `at` text NOT NULL,
  `field` text NOT NULL,
  `before` text,
  `after` text,
  `size` integer NOT NULL DEFAULT 0
);
INSERT INTO annotation_log VALUES(1,1,1,'2026-12-05T06:00:00.000Z','note',NULL,'the claim the chapter is built on',33);
INSERT INTO annotation_log VALUES(2,1,1,'2026-12-05T06:00:00.000Z','triaged','0','1',1);
CREATE TABLE `api_keys` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `label` text NOT NULL,
  `prefix` text NOT NULL,
  `hash` text NOT NULL,
  `scopes` text NOT NULL,
  `expires_at` integer,
  `last_used_at` integer,
  `last_used_route` text,
  `created_at` integer NOT NULL,
  `revoked_at` integer
);
CREATE TABLE `arena_runs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text NOT NULL DEFAULT 'default',
  `deck_ids` text NOT NULL,
  `result` text NOT NULL,
  `archetype` text NOT NULL DEFAULT 'warden',
  `boss` integer NOT NULL DEFAULT false,
  `rounds` integer NOT NULL,
  `correct` integer NOT NULL,
  `accuracy` real NOT NULL,
  `best_combo` integer NOT NULL,
  `crits` integer NOT NULL,
  `score` integer NOT NULL,
  `coins` integer NOT NULL,
  `xp` integer NOT NULL,
  `duration_ms` integer NOT NULL DEFAULT 0,
  `reference_id` text UNIQUE NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `arena_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL DEFAULT 'default',
  `deck_ids` text NOT NULL,
  `card_ids` text NOT NULL,
  `archetype` text NOT NULL DEFAULT 'warden',
  `boss` integer NOT NULL DEFAULT false,
  `modifier` text,
  `drill_of_run_id` text,
  `status` text NOT NULL DEFAULT 'open',
  `settle_attempt` integer NOT NULL DEFAULT 0,
  `grade_log` text,
  `settlement_json` text,
  `settling_started_at` text,
  `created_at` text NOT NULL,
  `settled_at` text
);
CREATE TABLE `assessment_releases` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `assignment_id` integer NOT NULL,
  `mode` text NOT NULL DEFAULT 'manual',
  `scheduled_at` integer,
  `released_at` integer,
  `zone` text NOT NULL DEFAULT 'UTC',
  `held` text NOT NULL DEFAULT '[]',
  `created_at` integer NOT NULL,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `assignments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `unit_id` integer,
  `title` text NOT NULL,
  `instructions` text NOT NULL DEFAULT '',
  `due_at` integer,
  `zone` text,
  `points_max` integer,
  `submission_kind` text NOT NULL DEFAULT 'text',
  `rubric_id` text,
  `state` text NOT NULL DEFAULT 'draft',
  `resubmission_allowed` integer NOT NULL DEFAULT true,
  `resubmission_max` integer NOT NULL DEFAULT 1,
  `graded_submission_id` integer,
  `reopened_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `published_at` integer,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `attempt_marks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `raw_value` real NOT NULL,
  `released_value` integer NOT NULL,
  `released_at` integer NOT NULL,
  `released_by` text NOT NULL DEFAULT '',
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `attempt_runs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` text NOT NULL,
  `user_id` text NOT NULL,
  `started_at` integer NOT NULL,
  `limit_seconds` integer NOT NULL,
  `state` text NOT NULL,
  `interrupted_at` integer,
  `ended_at` integer,
  `accommodated` integer NOT NULL DEFAULT false
);
CREATE TABLE `audio_pack_listings` (
  `pack_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `kind` text NOT NULL,
  `name` text NOT NULL,
  `author` text NOT NULL,
  `license` text NOT NULL,
  `current_version` integer NOT NULL,
  `state` text NOT NULL DEFAULT 'available',
  `withdrawn_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `audio_pack_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `pack_id` text NOT NULL,
  `version` integer NOT NULL,
  `manifest` text NOT NULL,
  `size_bytes` integer NOT NULL,
  `peak_db` real NOT NULL,
  `max_transient_db` real NOT NULL,
  `loop_points` text NOT NULL DEFAULT '{}',
  `change_note` text,
  `published_at` text NOT NULL
);
CREATE TABLE `audio_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `deck_id` integer,
  `mode` text NOT NULL DEFAULT 'handsfree_review',
  `card_count` integer NOT NULL DEFAULT 0,
  `duration_seconds` integer NOT NULL DEFAULT 0,
  `speech_engine` text NOT NULL DEFAULT 'webspeech',
  `created_at` text NOT NULL
);
CREATE TABLE `audit_saved_filters` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `name` text NOT NULL,
  `filter_json` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `authoring_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `version` text,
  `actor_id` text NOT NULL,
  `action` text NOT NULL,
  `target_kind` text,
  `target_id` text,
  `at` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `automation_date_fires` (
  `rule_id` text NOT NULL,
  `response_id` text NOT NULL,
  `day` text NOT NULL,
  `fired_at` integer NOT NULL,
  PRIMARY KEY (`rule_id`, `response_id`, `day`)
);
CREATE TABLE `automation_messages` (
  `id` text PRIMARY KEY NOT NULL,
  `rule_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `created_at` integer NOT NULL,
  `dismissed_at` integer
);
CREATE TABLE `automation_notices` (
  `id` text PRIMARY KEY NOT NULL,
  `rule_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `kind` text NOT NULL,
  `streak_key` text NOT NULL,
  `error_class` text NOT NULL,
  `action_type` text NOT NULL,
  `failures` integer NOT NULL,
  `created_at` integer NOT NULL,
  `dismissed_at` integer
);
CREATE TABLE `automation_rules` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `name` text NOT NULL,
  `description` text NOT NULL DEFAULT '',
  `enabled` integer NOT NULL,
  `paused_reason` text,
  `auto_pause` integer NOT NULL DEFAULT true,
  `trigger_kind` text NOT NULL,
  `trigger_event` text NOT NULL DEFAULT '',
  `trigger` text NOT NULL,
  `conditions` text NOT NULL,
  `actions` text NOT NULL,
  `last_slot_at` integer,
  `template_id` text,
  `template_version` integer,
  `streak_reset_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer
);
CREATE TABLE `automation_run_drops` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `rule_id` text NOT NULL,
  `run_key` text NOT NULL,
  `period_start` text NOT NULL,
  `reason` text NOT NULL,
  `code` text NOT NULL DEFAULT 'over_cap',
  `created_at` integer NOT NULL
);
CREATE TABLE `automation_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `rule_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `run_key` text NOT NULL,
  `source_id` text NOT NULL,
  `status` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'live',
  `depth` integer NOT NULL DEFAULT 0,
  `attempt` integer NOT NULL DEFAULT 1,
  `next_attempt_at` integer,
  `steps` text NOT NULL,
  `plan` text NOT NULL DEFAULT '[]',
  `error` text,
  `started_at` integer NOT NULL,
  `finished_at` integer,
  FOREIGN KEY (`rule_id`) REFERENCES `automation_rules`(`id`)
);
CREATE TABLE `backup_schedules` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `enabled` integer NOT NULL DEFAULT false,
  `frequency` text NOT NULL DEFAULT 'weekly',
  `hour` integer NOT NULL DEFAULT 3,
  `keep` integer NOT NULL DEFAULT 7,
  `destination` text NOT NULL DEFAULT '',
  `last_run_at` integer,
  `next_run_at` integer,
  `last_bytes` integer,
  `last_verify` text,
  `snoozed_until` integer,
  `restored_at` integer,
  `updated_at` integer NOT NULL
);
CREATE TABLE `bookmark_groups` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `user_id` text NOT NULL,
  `name` text NOT NULL,
  `sort_key` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `bookmarks` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL,
  `target` text NOT NULL,
  `title` text NOT NULL,
  `group_id` text,
  `sort_key` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `boss_battles` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `boss_key` text NOT NULL,
  `boss_name` text NOT NULL,
  `max_hp` integer NOT NULL,
  `current_hp` integer NOT NULL,
  `player_hp` integer NOT NULL DEFAULT 100,
  `status` text NOT NULL DEFAULT 'active',
  `started_at` text NOT NULL,
  `ended_at` text,
  `revlog_start_id` integer NOT NULL
);
CREATE TABLE `buddy_pairings` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` text NOT NULL,
  `inviter` text NOT NULL,
  `invitee` text NOT NULL,
  `state` text NOT NULL DEFAULT 'invited',
  `last_active_at` integer NOT NULL,
  `ended_by` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `buddy_peer_checks` (
  `id` text PRIMARY KEY NOT NULL,
  `pairing_id` text NOT NULL,
  `sender` text NOT NULL,
  `body` text NOT NULL,
  `created_at` integer NOT NULL,
  `verdict` text,
  `comment` text,
  `closed_at` integer,
  FOREIGN KEY (`pairing_id`) REFERENCES `buddy_pairings`(`id`) ON DELETE cascade
);
CREATE TABLE `buddy_share` (
  `pairing_id` text NOT NULL,
  `alias` text NOT NULL,
  `course_name` integer NOT NULL DEFAULT true,
  `days_studied` integer NOT NULL DEFAULT true,
  `items_done` integer NOT NULL DEFAULT true,
  `streak` integer NOT NULL DEFAULT true,
  PRIMARY KEY (`pairing_id`, `alias`),
  FOREIGN KEY (`pairing_id`) REFERENCES `buddy_pairings`(`id`) ON DELETE cascade
);
CREATE TABLE `calendar_feed_tokens` (
  `id` text PRIMARY KEY NOT NULL,
  `token_hash` text NOT NULL,
  `label` text NOT NULL,
  `scopes` text NOT NULL DEFAULT '["exams"]',
  `created_at` integer NOT NULL,
  `last_used_at` integer,
  `revoked_at` integer,
  `rotated_from_hash` text
);
CREATE TABLE `calendar_feeds` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `url` text NOT NULL,
  `url_display` text NOT NULL,
  `enabled` integer NOT NULL DEFAULT true,
  `last_ok_at` text,
  `last_error` text,
  `fail_count` integer NOT NULL DEFAULT 0,
  `last_attempt_at` text,
  `created_at` integer NOT NULL,
  `deleted_at` integer
);
CREATE TABLE `canvas_views` (
  `id` text PRIMARY KEY NOT NULL,
  `canvas_id` integer NOT NULL,
  `name` text NOT NULL,
  `x` real NOT NULL,
  `y` real NOT NULL,
  `zoom` real NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text,
  FOREIGN KEY (`canvas_id`) REFERENCES `canvases`(`id`)
);
CREATE TABLE `canvases` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `scope` text NOT NULL DEFAULT 'free',
  `scope_id` integer,
  `items` text NOT NULL DEFAULT '[]',
  `edges` text NOT NULL DEFAULT '[]',
  `updated_at` text NOT NULL
);
CREATE TABLE `capture_attachments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `capture_id` integer NOT NULL,
  `client_id` text NOT NULL,
  `mime_type` text NOT NULL,
  `byte_size` integer NOT NULL,
  `sha256` text NOT NULL,
  `data_base64` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`capture_id`) REFERENCES `quick_captures`(`id`) ON DELETE cascade
);
CREATE TABLE `capture_auto_tag_patterns` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `pattern_key` text NOT NULL,
  `tag` text NOT NULL,
  `matches_json` text NOT NULL,
  `enabled` integer NOT NULL DEFAULT true,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `capture_inputs` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` integer NOT NULL,
  `content_hash` text NOT NULL,
  `client_version` text,
  `created_at` text NOT NULL,
  `expires_at` text NOT NULL
);
CREATE TABLE `capture_mail_addresses` (
  `id` text PRIMARY KEY NOT NULL,
  `local_part` text NOT NULL,
  `label` text NOT NULL,
  `destination_id` text,
  `tags` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL,
  `revoked_at` text,
  `expires_at` text,
  `last_notified_at` text
);
CREATE TABLE `capture_mail_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `at` text NOT NULL
);
CREATE TABLE `capture_mail_held` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `address_id` text NOT NULL,
  `message_id` text NOT NULL,
  `sender` text NOT NULL,
  `subject` text NOT NULL,
  `body` text NOT NULL,
  `byte_size` integer NOT NULL,
  `reason` text NOT NULL,
  `received_at` text NOT NULL,
  `released_at` text,
  `deleted_at` text
);
CREATE TABLE `capture_mail_messages` (
  `address_id` text NOT NULL,
  `message_id` text NOT NULL,
  `sender` text NOT NULL,
  `byte_size` integer NOT NULL,
  `received_at` text NOT NULL,
  `outcome` text NOT NULL,
  `capture_id` integer,
  PRIMARY KEY (`address_id`, `message_id`)
);
CREATE TABLE `capture_mail_rules` (
  `rule` text NOT NULL,
  `kind` text NOT NULL,
  `created_at` text NOT NULL,
  PRIMARY KEY (`kind`, `rule`)
);
CREATE TABLE `capture_merge_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kept_item_id` integer NOT NULL,
  `merged_input_id` text NOT NULL,
  `merged_at` text NOT NULL,
  `original` text NOT NULL,
  `undone_at` text
);
CREATE TABLE `capture_merges` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `merge_key` text NOT NULL,
  `record` text NOT NULL,
  `note_id` integer,
  `created_at` text NOT NULL,
  `undone_at` text
);
CREATE TABLE `capture_queue` (
  `id` text PRIMARY KEY NOT NULL,
  `account` text NOT NULL,
  `client_id` text NOT NULL,
  `path` text NOT NULL,
  `body_ref` text NOT NULL,
  `attempts` integer NOT NULL DEFAULT 0,
  `state` text NOT NULL DEFAULT 'queued',
  `parked_reason` text,
  `queued_at` text NOT NULL,
  `next_attempt_at` text NOT NULL
);
CREATE TABLE `capture_rule_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `capture_id` integer NOT NULL,
  `rule_key` text NOT NULL,
  `action_type` text NOT NULL,
  `action_value` text NOT NULL DEFAULT '',
  `tags_before` text,
  `course_before` text,
  `pinned_before` integer,
  `applied_at` text NOT NULL,
  `run_id` text NOT NULL
);
CREATE TABLE `capture_rules` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `rule_key` text NOT NULL,
  `condition_type` text NOT NULL,
  `condition_value` text NOT NULL,
  `action_type` text NOT NULL,
  `action_value` text NOT NULL DEFAULT '',
  `enabled` integer NOT NULL DEFAULT true,
  `position` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `capture_snapshot_purges` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `capture_id` integer NOT NULL,
  `snapshot_bytes` integer NOT NULL,
  `purged_at` text NOT NULL,
  `reason` text NOT NULL,
  `actor` text NOT NULL
);
CREATE TABLE `capture_snapshot_settings` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `keep_source` integer NOT NULL DEFAULT false,
  `updated_at` text NOT NULL,
  `updated_by` text
);
CREATE TABLE `capture_source_snapshots` (
  `capture_id` integer PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `source_snapshot` text NOT NULL,
  `snapshot_bytes` integer NOT NULL,
  `kept_at` text NOT NULL,
  `snapshot_expires_at` text NOT NULL
);
CREATE TABLE `capture_sources` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL DEFAULT 'web',
  `title` text NOT NULL,
  `authors` text,
  `year` integer,
  `url` text,
  `url_key` text,
  `publisher` text,
  `container` text,
  `doi` text,
  `isbn` text,
  `pages` text,
  `capture_ids` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `card_attempt_images` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_id` integer NOT NULL,
  `review_id` integer,
  `image_data` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`)
);
CREATE TABLE `card_content_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_id` integer NOT NULL,
  `author` text,
  `content` text NOT NULL,
  `format` text NOT NULL,
  `source` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `card_embeddings` (
  `card_id` integer PRIMARY KEY NOT NULL,
  `embedding` text NOT NULL,
  `model` text NOT NULL DEFAULT 'all-MiniLM-L6-v2',
  `updated_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `card_replace_undos` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `field` text NOT NULL,
  `count` integer NOT NULL,
  `log_line` text NOT NULL,
  `payload` text NOT NULL,
  `created_at` text NOT NULL,
  `undone_at` text
);
CREATE TABLE `card_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `channel_id` text NOT NULL,
  `source_key` text NOT NULL,
  `reporter_user_id` text NOT NULL,
  `kind` text NOT NULL,
  `note` text,
  `state` text NOT NULL DEFAULT 'open',
  `created_at` text NOT NULL,
  `resolved_at` text
);
CREATE TABLE `cards` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `deck_id` integer NOT NULL,
  `note_id` integer,
  `bullet_id` integer,
  `type` text NOT NULL,
  `content` text NOT NULL,
  `tags` text NOT NULL DEFAULT '[]',
  `source` text,
  `skill_id` integer,
  `source_key` text,
  `note` text,
  `suspended` integer NOT NULL DEFAULT false,
  `bury_until` text,
  `due` text NOT NULL,
  `stability` real NOT NULL DEFAULT 0,
  `difficulty` real NOT NULL DEFAULT 0,
  `elapsed_days` integer NOT NULL DEFAULT 0,
  `scheduled_days` integer NOT NULL DEFAULT 0,
  `reps` integer NOT NULL DEFAULT 0,
  `lapses` integer NOT NULL DEFAULT 0,
  `state` integer NOT NULL DEFAULT 0,
  `last_review` text,
  `learning_step` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON DELETE cascade
);
CREATE TABLE `certificate_audit_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `at` integer NOT NULL,
  `actor_id` text NOT NULL,
  `actor_role` text NOT NULL,
  `action` text NOT NULL,
  `course_id` integer NOT NULL,
  `rule_version` integer,
  `summary_json` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `certificate_history` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `certificate_id` integer NOT NULL,
  `code` text NOT NULL,
  `issued_at` text NOT NULL,
  `expires_at` text,
  `snapshot_json` text NOT NULL,
  `reason` text NOT NULL,
  `recorded_at` integer NOT NULL,
  FOREIGN KEY (`certificate_id`) REFERENCES `certificates`(`id`) ON DELETE cascade
);
CREATE TABLE `certificates` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `code` text NOT NULL,
  `issued_at` text NOT NULL,
  `snapshot` text NOT NULL,
  `state` text NOT NULL DEFAULT 'issued',
  `revoked_at` text,
  `revoke_reason` text,
  `revoke_note` text,
  `revoked_by` text,
  `reissued_at` text,
  `expires_at` text,
  `holder_name` text,
  `user_id` text NOT NULL DEFAULT 'default',
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `channel_collections` (
  `id` text PRIMARY KEY NOT NULL,
  `collection_json` text NOT NULL,
  `title` text NOT NULL,
  `owner_handle` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `channel_proposals` (
  `id` text PRIMARY KEY NOT NULL,
  `channel_id` text NOT NULL,
  `author_handle` text NOT NULL,
  `title` text NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `base_version` integer NOT NULL,
  `operations_json` text NOT NULL,
  `status` text NOT NULL DEFAULT 'open',
  `accepted_version` integer,
  `created_at` text NOT NULL,
  `decided_at` text
);
CREATE TABLE `chat_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `context_type` text,
  `context_id` integer,
  `title` text,
  `messages` text NOT NULL DEFAULT '[]',
  `score` text,
  `hints_used` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `circadian_audio_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `session_mode` text NOT NULL,
  `deck_id` integer,
  `cards_reviewed` integer NOT NULL DEFAULT 0,
  `duration_seconds` integer NOT NULL DEFAULT 0,
  `binaural_mode` text,
  `hands_free_inputs` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON DELETE set null
);
CREATE TABLE `cognitive_telemetry_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_id` integer,
  `response_latency_ms` integer NOT NULL,
  `hesitation_variance` real,
  `edit_churn_count` integer NOT NULL DEFAULT 0,
  `estimated_cli` real NOT NULL,
  `flow_zone` text NOT NULL,
  `intervention_applied` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `collab_flags` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `live` integer NOT NULL DEFAULT false,
  `updated_at` integer NOT NULL
);
CREATE TABLE `collab_ops` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_id` text NOT NULL,
  `op_key` text NOT NULL,
  `replica` text NOT NULL,
  `op_json` text NOT NULL,
  `actor_id` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `collab_seeds` (
  `page_id` text PRIMARY KEY NOT NULL,
  `seeded_at` integer NOT NULL,
  `block_count` integer NOT NULL,
  `op_count` integer NOT NULL
);
CREATE TABLE `collab_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `opened_by` text NOT NULL,
  `started_at` integer NOT NULL,
  `closed_at` integer,
  `close_reason` text,
  `last_seq` integer NOT NULL DEFAULT 0
);
CREATE TABLE `collection_items` (
  `id` text PRIMARY KEY NOT NULL,
  `collection_id` text NOT NULL,
  `note_id` text NOT NULL,
  `position` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `collection_shares` (
  `id` text PRIMARY KEY NOT NULL,
  `collection_id` text NOT NULL,
  `principal_kind` text NOT NULL,
  `principal_id` text NOT NULL,
  `role` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `collections` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `name` text NOT NULL,
  `name_key` text NOT NULL,
  `icon` text,
  `description` text,
  `position` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `comment_comments` (
  `id` text PRIMARY KEY NOT NULL,
  `thread_id` text NOT NULL,
  `reply_to_id` text,
  `body` text NOT NULL,
  `author_id` text NOT NULL,
  `created_at` integer NOT NULL,
  `edited_at` integer,
  `deleted_at` integer,
  `hidden_at` integer,
  `hidden_by` text,
  `hide_reason` text,
  `previous_versions_json` text,
  FOREIGN KEY (`thread_id`) REFERENCES `comment_threads`(`id`) ON DELETE cascade
);
CREATE TABLE `comment_inbox_state` (
  `user_id` text NOT NULL,
  `thread_id` text NOT NULL,
  `read_at` integer,
  PRIMARY KEY (`user_id`, `thread_id`),
  FOREIGN KEY (`thread_id`) REFERENCES `comment_threads`(`id`) ON DELETE cascade
);
CREATE TABLE `comment_mentions` (
  `comment_id` text NOT NULL,
  `user_id` text NOT NULL,
  `notified_at` integer,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`comment_id`, `user_id`),
  FOREIGN KEY (`comment_id`) REFERENCES `comment_comments`(`id`) ON DELETE cascade
);
CREATE TABLE `comment_page_watches` (
  `user_id` text NOT NULL,
  `page_id` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`user_id`, `page_id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `comment_reactions` (
  `comment_id` text NOT NULL,
  `user_id` text NOT NULL,
  `emoji` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`comment_id`, `user_id`, `emoji`),
  FOREIGN KEY (`comment_id`) REFERENCES `comment_comments`(`id`) ON DELETE cascade
);
CREATE TABLE `comment_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `comment_id` text NOT NULL,
  `reporter_id` text NOT NULL,
  `reason` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`comment_id`) REFERENCES `comment_comments`(`id`) ON DELETE cascade
);
CREATE TABLE `comment_threads` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `block_id` text,
  `start_offset` integer,
  `end_offset` integer,
  `quote` text,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  `resolved_at` integer,
  `resolved_by` text,
  `orphaned_at` integer,
  `deleted_at` integer,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `commitments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `metric` text NOT NULL,
  `threshold` integer NOT NULL,
  `stakes` text,
  `status` text NOT NULL DEFAULT 'active',
  `started_at` text NOT NULL,
  `ends_at` text
);
CREATE TABLE `community_copies` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `copier` text NOT NULL,
  `deck_id` text NOT NULL,
  `credit_visible` integer NOT NULL DEFAULT 1,
  `withdrawn_notice` integer NOT NULL DEFAULT 0,
  `created_at` integer NOT NULL
);
CREATE TABLE `community_items` (
  `id` text PRIMARY KEY NOT NULL,
  `kind` text NOT NULL,
  `author` text NOT NULL,
  `language` text NOT NULL,
  `licence_line` text,
  `title` text,
  `version` integer,
  `snapshot` text NOT NULL,
  `copy_count` integer NOT NULL DEFAULT 0,
  `state` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `community_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `reporter` text NOT NULL,
  `reason_code` text NOT NULL,
  `note` text,
  `state` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `decided_at` integer,
  `decided_by` text
);
CREATE TABLE `community_reviews` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `automated_results` text NOT NULL,
  `path` text NOT NULL,
  `decision` text,
  `reason_code` text,
  `note` text,
  `reviewer` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `completion_audits` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `rule_version` integer,
  `content_version` integer NOT NULL,
  `ran_at` integer NOT NULL,
  `ran_by` text NOT NULL,
  `fingerprint` text NOT NULL,
  `result_json` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `concept_dag_edges` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `prerequisite_id` text NOT NULL,
  `dependent_id` text NOT NULL,
  `weight` real NOT NULL DEFAULT 1,
  `created_at` text NOT NULL,
  FOREIGN KEY (`prerequisite_id`) REFERENCES `concept_dag_nodes`(`id`) ON DELETE cascade,
  FOREIGN KEY (`dependent_id`) REFERENCES `concept_dag_nodes`(`id`) ON DELETE cascade
);
CREATE TABLE `concept_dag_nodes` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` integer,
  `title` text NOT NULL,
  `description` text,
  `mastery_prob` real NOT NULL DEFAULT 0.1,
  `slip_prob` real NOT NULL DEFAULT 0.1,
  `guess_prob` real NOT NULL DEFAULT 0.2,
  `transit_prob` real NOT NULL DEFAULT 0.15,
  `last_assessed_at` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `concept_dependencies` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_concept` text NOT NULL,
  `target_concept` text NOT NULL,
  `strength` real NOT NULL DEFAULT 1,
  `created_at` text NOT NULL
);
CREATE TABLE `context_goals` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `label` text NOT NULL,
  `place` text NOT NULL,
  `start_hour` integer NOT NULL,
  `end_hour` integer NOT NULL,
  `noise` text,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `context_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `started_at` text NOT NULL,
  `ended_at` text,
  `place` text NOT NULL,
  `noise` text,
  `tags` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `course_access_notices` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL,
  `reason` text NOT NULL DEFAULT '',
  `created_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_announcements` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `author_id` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `posted_at` integer NOT NULL,
  `recipients` integer NOT NULL,
  `withdrawn_at` integer,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_answers` (
  `id` text PRIMARY KEY NOT NULL,
  `question_id` text NOT NULL,
  `author_id` text NOT NULL,
  `body` text NOT NULL,
  `teacher_answer` integer NOT NULL DEFAULT false,
  `accepted` integer NOT NULL DEFAULT false,
  `created_at` integer NOT NULL,
  `edited_at` integer,
  `removed_at` integer,
  FOREIGN KEY (`question_id`) REFERENCES `course_questions`(`id`) ON DELETE cascade
);
CREATE TABLE `course_certificate_validity` (
  `course_id` integer PRIMARY KEY NOT NULL,
  `months` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `updated_by` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_changelog_entries` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `course_id` text NOT NULL,
  `edition` text NOT NULL,
  `entity` text NOT NULL,
  `kind` text NOT NULL,
  `key` text NOT NULL,
  `label` text NOT NULL,
  `field` text,
  `before` text,
  `after` text,
  `detail_from` text,
  `detail_to` text,
  `at` text NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `course_completion_rules` (
  `course_id` integer PRIMARY KEY NOT NULL,
  `version` integer NOT NULL,
  `min_lesson_completion` real NOT NULL,
  `require_final_exam` integer NOT NULL,
  `exam_pass_score` real NOT NULL,
  `require_projects` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `updated_by` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_exam_attempts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `score` real NOT NULL,
  `passed` integer NOT NULL,
  `results` text NOT NULL DEFAULT '[]',
  `taken_at` text NOT NULL,
  `bank_id` integer,
  `bank_version` integer,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_exam_settings` (
  `course_id` integer PRIMARY KEY NOT NULL,
  `cooldown_minutes` integer,
  `max_attempts` integer,
  `updated_at` integer NOT NULL,
  `updated_by` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_feedback_issues` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `course_id` text NOT NULL,
  `unit_id` text NOT NULL,
  `kind` text NOT NULL,
  `edition` text NOT NULL,
  `note_ids` text NOT NULL DEFAULT '[]',
  `state` text NOT NULL DEFAULT 'open',
  `reason` text,
  `at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `course_feedback_notes` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `course_id` text NOT NULL,
  `unit_id` text NOT NULL,
  `edition` text NOT NULL,
  `learner_id` text NOT NULL,
  `kind` text NOT NULL,
  `body` text NOT NULL,
  `state` text NOT NULL DEFAULT 'pending',
  `at` integer NOT NULL,
  `share_name` integer NOT NULL DEFAULT false,
  `read_at` integer,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `course_feedback_replies` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `note_id` text NOT NULL,
  `author_id` text NOT NULL,
  `body` text NOT NULL,
  `at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `course_imports` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `manifest_name` text NOT NULL,
  `course_id` integer,
  `course_slug` text NOT NULL,
  `unit_count` integer NOT NULL,
  `lesson_count` integer NOT NULL,
  `skipped_count` integer NOT NULL DEFAULT 0,
  `byte_size` integer NOT NULL DEFAULT 0,
  `author_id` text,
  `created_at` text NOT NULL
);
CREATE TABLE `course_notices_sent` (
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL,
  `sent_at` integer NOT NULL,
  PRIMARY KEY (`course_id`, `user_id`, `kind`),
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_pass_mark_audit` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `before_mark` real,
  `after_mark` real,
  `at` integer NOT NULL,
  `actor_id` text NOT NULL,
  `certificates_below` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_pass_marks` (
  `course_id` integer PRIMARY KEY NOT NULL,
  `pass_mark` real NOT NULL,
  `updated_at` integer NOT NULL,
  `updated_by` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_prerequisite_exceptions` (
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `granted_at` integer NOT NULL,
  `reason` text NOT NULL,
  PRIMARY KEY (`course_id`, `user_id`),
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_prerequisites` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `requires_course_id` integer NOT NULL,
  `condition` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade,
  FOREIGN KEY (`requires_course_id`) REFERENCES `courses`(`id`) ON DELETE restrict
);
CREATE TABLE `course_project_stages` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `project_slug` text NOT NULL,
  `project_title` text NOT NULL,
  `stage_slug` text NOT NULL,
  `title` text NOT NULL,
  `description` text NOT NULL,
  `checklist` text NOT NULL DEFAULT '[]',
  `checked` text NOT NULL DEFAULT '[]',
  `order` integer NOT NULL DEFAULT 0,
  `completed_at` text,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_question_bank_pins` (
  `course_id` integer PRIMARY KEY NOT NULL,
  `bank_id` integer NOT NULL,
  `pinned_version` integer NOT NULL,
  `pinned_at` integer NOT NULL,
  `pinned_by` text NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade,
  FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE restrict
);
CREATE TABLE `course_questions` (
  `id` text PRIMARY KEY NOT NULL,
  `course_id` integer NOT NULL,
  `lesson_id` integer NOT NULL,
  `block_id` text,
  `author_id` text NOT NULL,
  `body` text NOT NULL,
  `anonymous` integer NOT NULL DEFAULT false,
  `created_at` integer NOT NULL,
  `edited_at` integer,
  `removed_at` integer,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade,
  FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON DELETE cascade
);
CREATE TABLE `course_release_notes` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `course_id` text NOT NULL,
  `edition` text NOT NULL,
  `body` text NOT NULL,
  `locale` text NOT NULL,
  `at` integer NOT NULL,
  `history` text NOT NULL DEFAULT '[]',
  `updated_at` text NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `course_scales` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `kind` text NOT NULL DEFAULT 'points',
  `bands` text NOT NULL DEFAULT '[]',
  `rounding` text NOT NULL DEFAULT 'half_up',
  `half_marks` integer NOT NULL DEFAULT false,
  `pass_threshold` integer,
  `set_at` integer NOT NULL,
  `set_by` text NOT NULL DEFAULT ''
);
CREATE TABLE `course_share_links` (
  `token` text PRIMARY KEY NOT NULL,
  `course_id` integer NOT NULL,
  `shared_by` text NOT NULL,
  `visibility` text NOT NULL,
  `created_at` text NOT NULL,
  `withdrawn_at` text
);
CREATE TABLE `course_teacher_audit` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `teacher_id` text NOT NULL,
  `action` text NOT NULL,
  `role` text NOT NULL,
  `at` integer NOT NULL,
  `actor_id` text NOT NULL,
  `reason` text,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `course_teachers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `teacher_id` text NOT NULL,
  `teacher_name` text NOT NULL,
  `role` text NOT NULL DEFAULT 'co_teacher',
  `added_at` integer NOT NULL,
  `added_by` text NOT NULL,
  `removed_at` integer,
  `removed_by` text,
  `removed_reason` text,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `courses` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `track_id` integer NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `order` integer NOT NULL DEFAULT 0,
  `slug` text,
  `subtitle` text,
  `emoji` text,
  `level` text,
  `language` text,
  `est_hours` real,
  `spec` text,
  `deck_id` integer,
  `enrollment_mode` text NOT NULL DEFAULT 'open',
  `ends_at` integer,
  `retired_at` integer,
  `retired_reason` text,
  `retired_by` text,
  `copied_from_id` integer,
  `published_at` integer,
  `archived_at` integer,
  `late_policy_kind` text NOT NULL DEFAULT 'none',
  `late_deduction_per_day` integer,
  `late_cutoff_at` integer,
  `late_rounding` text NOT NULL DEFAULT 'round',
  `updated_at` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`track_id`) REFERENCES `tracks`(`id`) ON DELETE cascade
);
CREATE TABLE `database_export_audit` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `format` text NOT NULL,
  `row_count` integer NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `database_import_mappings` (
  `database_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `signature` text NOT NULL,
  `columns` text NOT NULL,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`database_id`, `signature`)
);
CREATE TABLE `database_import_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `source` text NOT NULL,
  `created_database` integer NOT NULL DEFAULT false,
  `row_ids` text NOT NULL,
  `property_ids` text NOT NULL,
  `options` text NOT NULL,
  `stamp` integer NOT NULL,
  `created_at` integer NOT NULL,
  `rolled_back_at` integer
);
CREATE TABLE `db_properties` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `name` text NOT NULL,
  `type` text NOT NULL,
  `config` text NOT NULL,
  `position` text NOT NULL,
  `deleted_at` integer,
  FOREIGN KEY (`database_id`) REFERENCES `databases`(`id`)
);
CREATE TABLE `db_rows` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `page_id` text UNIQUE NOT NULL,
  `position` text NOT NULL,
  FOREIGN KEY (`database_id`) REFERENCES `databases`(`id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `db_values` (
  `row_id` text NOT NULL,
  `property_id` text NOT NULL,
  `value` text NOT NULL,
  PRIMARY KEY (`row_id`, `property_id`),
  FOREIGN KEY (`row_id`) REFERENCES `db_rows`(`id`),
  FOREIGN KEY (`property_id`) REFERENCES `db_properties`(`id`)
);
CREATE TABLE `db_views` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `name` text NOT NULL,
  `layout` text NOT NULL,
  `config` text NOT NULL,
  `position` text NOT NULL,
  FOREIGN KEY (`database_id`) REFERENCES `databases`(`id`)
);
CREATE TABLE `databases` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text UNIQUE NOT NULL,
  `default_view_id` text NOT NULL,
  `lock_level` text NOT NULL DEFAULT 'open',
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `db_auto_counters` (
  `database_id` text PRIMARY KEY NOT NULL,
  `last_value` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`database_id`) REFERENCES `databases`(`id`)
);
CREATE TABLE `db_property_conversions` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `database_id` text NOT NULL,
  `property_id` text NOT NULL,
  `from_type` text NOT NULL,
  `to_type` text NOT NULL,
  `undo` text NOT NULL,
  `at` integer NOT NULL,
  `undone_at` integer
);
CREATE TABLE `deck_change_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `deck_id` integer NOT NULL,
  `kind` text NOT NULL,
  `summary` text NOT NULL,
  `count` integer NOT NULL DEFAULT 0,
  `actor_id` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON DELETE cascade
);
CREATE TABLE `deck_presets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `preset_key` text,
  `name` text NOT NULL,
  `is_default` integer NOT NULL DEFAULT false,
  `max_reviews_per_day` integer,
  `new_cards_ignore_review_cap` integer NOT NULL DEFAULT false,
  `max_interval_days` integer,
  `new_card_order` text NOT NULL DEFAULT 'added',
  `sibling_hold_days` integer NOT NULL DEFAULT 1,
  `easy_weekdays` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
INSERT INTO deck_presets VALUES(1,'default','Default',1,NULL,0,NULL,'added',1,0,'2026-12-05T06:15:57.067Z','2026-12-05T06:15:57.067Z');
CREATE TABLE `deck_settings_undos` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `deck_id` integer NOT NULL,
  `previous` text NOT NULL,
  `preset_id_before` integer,
  `created_at` text NOT NULL,
  FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON DELETE cascade
);
CREATE TABLE `decks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `description` text,
  `emoji` text DEFAULT '📚',
  `exportable` integer NOT NULL DEFAULT true,
  `desired_retention` real,
  `delayed_feedback` integer NOT NULL DEFAULT false,
  `preset_id` integer,
  `fsrs_weights` text,
  `max_reviews_per_day` integer,
  `new_cards_ignore_review_cap` integer DEFAULT false,
  `max_interval_days` integer,
  `new_card_order` text DEFAULT 'added',
  `sibling_hold_days` integer DEFAULT 1,
  `easy_weekdays` integer DEFAULT 0,
  `paused_until` text,
  `daily_goal` integer,
  `weekly_pattern` text,
  `color` text,
  `created_at` text NOT NULL
);
CREATE TABLE `deletion_log` (
  `id` text PRIMARY KEY NOT NULL,
  `item_type` text NOT NULL,
  `item_id` text NOT NULL,
  `title` text NOT NULL,
  `deleted_at` integer NOT NULL,
  `trash_entry_id` text,
  `permanent` integer NOT NULL DEFAULT false
);
CREATE TABLE `design_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `design_id` text NOT NULL,
  `version` integer NOT NULL,
  `doc` text NOT NULL,
  `saved_at` text NOT NULL
);
CREATE TABLE `designer_layouts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `layout_id` text NOT NULL,
  `name` text NOT NULL,
  `surface` text NOT NULL,
  `doc` text NOT NULL,
  `position` integer NOT NULL DEFAULT 0,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `designs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `design_id` text NOT NULL,
  `name` text NOT NULL,
  `author` text NOT NULL DEFAULT '',
  `license` text NOT NULL DEFAULT 'all-rights',
  `doc` text NOT NULL,
  `is_active` integer NOT NULL DEFAULT 0,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `dialectic_arena_debates` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `topic` text NOT NULL,
  `thesis_agent_role` text NOT NULL,
  `antithesis_agent_role` text NOT NULL,
  `transcript` text NOT NULL DEFAULT '[]',
  `learner_verdict` text,
  `learner_score` integer,
  `created_at` text NOT NULL
);
CREATE TABLE `digest_deliveries` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `event_key` text NOT NULL,
  `run_id` text NOT NULL,
  `delivered_at` integer NOT NULL
);
CREATE TABLE `digest_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `period_start` integer NOT NULL,
  `period_end` integer NOT NULL,
  `event_count` integer NOT NULL,
  `sent_at` integer NOT NULL
);
CREATE TABLE `digest_settings` (
  `user_id` text PRIMARY KEY NOT NULL,
  `frequency` text,
  `local_hour` integer NOT NULL DEFAULT 8,
  `email_enabled` integer NOT NULL DEFAULT 0,
  `quiet_start` integer,
  `quiet_end` integer,
  `updated_at` integer NOT NULL
);
CREATE TABLE `discovered_peers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `instance_name` text NOT NULL,
  `service_type` text NOT NULL,
  `transport` text NOT NULL,
  `host` text,
  `port` integer,
  `txt` text NOT NULL DEFAULT '{}',
  `first_seen` integer NOT NULL,
  `last_seen` integer NOT NULL,
  `state` text NOT NULL DEFAULT 'found'
);
CREATE TABLE `discussion_appeals` (
  `id` text PRIMARY KEY NOT NULL,
  `removal_id` text NOT NULL,
  `course_id` integer NOT NULL,
  `appellant_id` text NOT NULL,
  `asked_at` integer NOT NULL,
  `state` text NOT NULL DEFAULT 'asked',
  `decided_at` integer,
  `decided_by` text,
  FOREIGN KEY (`removal_id`) REFERENCES `discussion_removals`(`id`) ON DELETE cascade,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `discussion_removals` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `item_kind` text NOT NULL,
  `course_id` integer NOT NULL,
  `reason` text NOT NULL,
  `actor_id` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `discussion_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `item_kind` text NOT NULL,
  `course_id` integer NOT NULL,
  `reporter_id` text NOT NULL,
  `reason` text,
  `created_at` integer NOT NULL,
  `resolved_at` integer,
  `resolved_by` text,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `distraction_apps` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'app',
  `created_at` text NOT NULL
);
CREATE TABLE `dual_coding_sketches` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_id` integer,
  `concept` text NOT NULL,
  `elements` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `ei_attempts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `fact_id` integer NOT NULL,
  `style` text NOT NULL,
  `answer` text NOT NULL,
  `score` real NOT NULL,
  `band` text NOT NULL,
  `predicted` real,
  `fsrs_rating` integer NOT NULL,
  `rubric` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL,
  FOREIGN KEY (`fact_id`) REFERENCES `ei_facts`(`id`) ON DELETE cascade
);
CREATE TABLE `ei_fact_states` (
  `fact_id` integer PRIMARY KEY NOT NULL,
  `level` integer NOT NULL DEFAULT 1,
  `attempts` integer NOT NULL DEFAULT 0,
  `best_score` real NOT NULL DEFAULT 0,
  `last_score` real NOT NULL DEFAULT 0,
  `streak` integer NOT NULL DEFAULT 0,
  `interval_days` real NOT NULL DEFAULT 0,
  `due_day` integer NOT NULL DEFAULT 0,
  `styles_seen` text NOT NULL DEFAULT '[]',
  `updated_at` text NOT NULL,
  FOREIGN KEY (`fact_id`) REFERENCES `ei_facts`(`id`) ON DELETE cascade
);
CREATE TABLE `ei_facts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `statement` text NOT NULL,
  `key_terms` text NOT NULL DEFAULT '[]',
  `prior_knowledge` real NOT NULL DEFAULT 0.5,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `elo_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `skill_id` integer,
  `rating_before` real NOT NULL,
  `rating_after` real NOT NULL,
  `item_difficulty` real,
  `outcome` real NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `embeddings` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `ref_id` integer NOT NULL,
  `dim` integer NOT NULL,
  `vector` text NOT NULL,
  `model` text NOT NULL DEFAULT 'all-MiniLM-L6-v2',
  `updated_at` text NOT NULL
);
CREATE TABLE `enforcement_actions` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `target` text NOT NULL,
  `kind` text NOT NULL,
  `reason` text NOT NULL,
  `applied_by` text NOT NULL,
  `expires_at` integer,
  `appeal_state` text NOT NULL DEFAULT 'none',
  `appeal_body` text,
  `appeal_decided_by` text,
  `appeal_decision` text,
  `lifted_at` integer,
  `lifted_by` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `enrollments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `state` text NOT NULL,
  `enrolled_at` integer,
  `requested_at` integer,
  `left_at` integer,
  `last_activity_at` integer,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `event_results` (
  `event_id` text PRIMARY KEY NOT NULL,
  `total` integer NOT NULL,
  `goal` integer NOT NULL,
  `met` integer NOT NULL,
  `members_joined` integer NOT NULL,
  `milestone_level` integer,
  `bonus_percent` integer NOT NULL,
  `computed_at` text NOT NULL
);
CREATE TABLE `exam_attempt_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `event` text NOT NULL,
  `detail` text NOT NULL DEFAULT '',
  `at` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_attempts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `profile_id` integer NOT NULL,
  `profile_version` integer NOT NULL,
  `config_snapshot` text NOT NULL,
  `paper` text NOT NULL,
  `answers` text NOT NULL DEFAULT '[]',
  `status` text NOT NULL DEFAULT 'running',
  `started_at` text NOT NULL,
  `ends_at` text NOT NULL,
  `submitted_at` text,
  `grading_state` text NOT NULL DEFAULT 'submitted',
  `graded_at` text,
  `grading_error` text,
  `diacritics_policy` text,
  `score` text,
  `passed` integer,
  `band_name_en` text,
  `band_name_ar` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`profile_id`) REFERENCES `exam_profiles`(`id`)
);
CREATE TABLE `exam_blueprints` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name_en` text NOT NULL,
  `name_ar` text NOT NULL,
  `config` text NOT NULL,
  `provenance` text,
  `author_credit` text NOT NULL DEFAULT '',
  `workspace_id` text NOT NULL DEFAULT 'local',
  `retired_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `exam_certificates` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `code` text NOT NULL,
  `exam_name_en` text NOT NULL,
  `exam_name_ar` text NOT NULL,
  `issuer_name` text NOT NULL,
  `points` real NOT NULL,
  `max_points` real NOT NULL,
  `fraction` real NOT NULL,
  `rule` text NOT NULL,
  `result_version` integer,
  `issued_at` text NOT NULL,
  `issued_by` text NOT NULL,
  `state` text NOT NULL DEFAULT 'issued',
  `revoked_at` text,
  `revocation_class` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_date_reminder_settings` (
  `exam_date_id` integer PRIMARY KEY NOT NULL,
  `milestones` text NOT NULL,
  `morning_of` integer NOT NULL DEFAULT true,
  `morning_time` text NOT NULL DEFAULT '08:00',
  `updated_at` text NOT NULL
);
CREATE TABLE `exam_date_reminders` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `exam_date_id` integer NOT NULL,
  `reminder_key` text NOT NULL,
  `kind` text NOT NULL,
  `days_before` integer NOT NULL,
  `due_at` text NOT NULL,
  `days_left` integer NOT NULL,
  `exam_time` text,
  `state` text NOT NULL DEFAULT 'pending',
  `decision` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `exam_dates` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer,
  `title` text NOT NULL,
  `date` text NOT NULL,
  `time` text,
  `zone_id` text,
  `profile_id` integer,
  `workspace_id` text,
  `notes` text NOT NULL DEFAULT '',
  `weight` integer NOT NULL DEFAULT 1,
  `archived_at` text,
  `created_at` text NOT NULL
);
CREATE TABLE `exam_dispute_decisions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `dispute_id` integer NOT NULL,
  `outcome` text NOT NULL,
  `credit` real NOT NULL,
  `credit_before` real NOT NULL,
  `reason` text NOT NULL,
  `decided_by` text NOT NULL,
  `role` text NOT NULL,
  `decided_at` text NOT NULL,
  `result_version_before` integer,
  `result_version_after` integer,
  FOREIGN KEY (`dispute_id`) REFERENCES `exam_disputes`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_disputes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `card_id` integer NOT NULL,
  `stable_id` text,
  `state` text NOT NULL DEFAULT 'open',
  `reason` text NOT NULL DEFAULT '',
  `evidence` text NOT NULL DEFAULT '[]',
  `credit_before` real NOT NULL DEFAULT 0,
  `opened_by` text NOT NULL,
  `opened_at` text NOT NULL,
  `appeal_of` integer,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_integrity_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `kind` text NOT NULL,
  `at` text NOT NULL,
  `duration_ms` integer,
  `granted` integer,
  `disclosure_version` text,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_oral_answers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `card_id` integer NOT NULL,
  `section_id` text NOT NULL,
  `kind` text NOT NULL,
  `transcript` text NOT NULL DEFAULT '',
  `media_ref` text,
  `duration_ms` integer,
  `retention` text NOT NULL,
  `recorded_at` text NOT NULL,
  `rubric` text,
  `mark` text,
  `grader_id` text,
  `graded_at` text,
  `comment` text NOT NULL DEFAULT '',
  `practice` integer NOT NULL DEFAULT false,
  `media_deleted_at` text,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_packs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `profile_id` integer NOT NULL,
  `profile_version` integer NOT NULL,
  `seed` integer NOT NULL,
  `paper` text,
  `config_snapshot` text NOT NULL,
  `downloaded_at` text NOT NULL,
  `expires_at` text NOT NULL,
  `state` text NOT NULL DEFAULT 'downloaded',
  `size_bytes` integer NOT NULL DEFAULT 0,
  `clock_skew_ms` integer NOT NULL DEFAULT 0,
  `started_at` text,
  `synced_at` text,
  FOREIGN KEY (`profile_id`) REFERENCES `exam_profiles`(`id`)
);
CREATE TABLE `exam_passages` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `profile_id` integer NOT NULL,
  `stable_id` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `language` text NOT NULL,
  `direction` text NOT NULL DEFAULT 'auto',
  `footnotes` text NOT NULL DEFAULT '[]',
  `word_count` integer NOT NULL DEFAULT 0,
  `words_per_minute` integer,
  `retired_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`profile_id`) REFERENCES `exam_profiles`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_plan_accepts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `exam_id` integer NOT NULL,
  `exam_title` text NOT NULL,
  `accepted_at` text NOT NULL,
  `block_count` integer NOT NULL,
  `total_minutes` integer NOT NULL,
  `planned_reviews` integer NOT NULL
);
CREATE TABLE `exam_profile_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `profile_id` integer NOT NULL,
  `version` integer NOT NULL,
  `config` text NOT NULL,
  `hash` text NOT NULL,
  `questions` text NOT NULL DEFAULT '[]',
  `passages` text NOT NULL DEFAULT '[]',
  `changelog` text NOT NULL DEFAULT '',
  `created_at` text NOT NULL,
  FOREIGN KEY (`profile_id`) REFERENCES `exam_profiles`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_profiles` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `name_en` text NOT NULL,
  `name_ar` text NOT NULL,
  `region_tag` text NOT NULL DEFAULT 'any',
  `language` text NOT NULL DEFAULT 'ar',
  `source_note` text NOT NULL DEFAULT '',
  `config` text NOT NULL,
  `version` integer NOT NULL DEFAULT 1,
  `origin` text NOT NULL DEFAULT 'user',
  `preset_id` text,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `exam_question_flags` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `card_id` integer NOT NULL,
  `kind` text NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `created_at` text NOT NULL,
  `created_by` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_question_revisions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `question_id` integer NOT NULL,
  `revision` integer NOT NULL,
  `prompt` text NOT NULL,
  `prompt_direction` text NOT NULL DEFAULT 'auto',
  `payload` text NOT NULL,
  `explanation` text NOT NULL DEFAULT '',
  `key_hash` text NOT NULL,
  `key_change` integer NOT NULL DEFAULT false,
  `changelog` text NOT NULL DEFAULT '',
  `created_at` text NOT NULL,
  FOREIGN KEY (`question_id`) REFERENCES `exam_questions`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_questions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `profile_id` integer NOT NULL,
  `stable_id` text NOT NULL,
  `type` text NOT NULL,
  `level` text NOT NULL,
  `prompt` text NOT NULL,
  `prompt_direction` text NOT NULL DEFAULT 'auto',
  `payload` text NOT NULL,
  `passage_stable_id` text,
  `provenance_source` text NOT NULL DEFAULT 'unknown',
  `provenance_ref` text,
  `license_note` text NOT NULL DEFAULT '',
  `explanation` text NOT NULL DEFAULT '',
  `revision` integer NOT NULL DEFAULT 1,
  `retired_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`profile_id`) REFERENCES `exam_profiles`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_result_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `version` integer NOT NULL,
  `reason` text NOT NULL,
  `score` text NOT NULL,
  `questions` text NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `created_at` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `exam_score_overrides` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `attempt_id` integer NOT NULL,
  `result_version` integer NOT NULL,
  `stable_id` text NOT NULL,
  `credit` text NOT NULL,
  `reason` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`attempt_id`) REFERENCES `exam_attempts`(`id`) ON DELETE cascade
);
CREATE TABLE `export_bundles` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `created_by` text NOT NULL,
  `kind` text NOT NULL,
  `created_at` integer NOT NULL,
  `expires_at` integer NOT NULL,
  `expired_at` integer,
  `pinned` integer NOT NULL DEFAULT false,
  `size_bytes` integer NOT NULL,
  `manifest` text NOT NULL,
  `bytes_b64` text
);
CREATE TABLE `export_schedule_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `slot_at` integer NOT NULL,
  `ran_at` integer NOT NULL,
  `status` text NOT NULL,
  `attempts` integer NOT NULL,
  `bundle_id` text,
  `reason_class` text
);
CREATE TABLE `export_schedules` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `cadence` text NOT NULL,
  `weekday` integer,
  `day_of_month` integer,
  `hour` integer NOT NULL,
  `time_zone` text NOT NULL,
  `enabled` integer NOT NULL,
  `armed_at` integer NOT NULL,
  `last_slot_at` integer,
  `consecutive_failed_runs` integer NOT NULL DEFAULT 0,
  `paused_reason` text,
  `created_by` text NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `exposure_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `token` text NOT NULL,
  `normalized` text NOT NULL,
  `source_type` text NOT NULL DEFAULT 'reading',
  `source_id` integer,
  `context_snippet` text,
  `created_at` text NOT NULL
);
INSERT INTO exposure_events VALUES(1,'spacing','spacing','reading',1,'The spacing effect','2026-12-05T06:00:00.000Z');
INSERT INTO exposure_events VALUES(2,'ebbinghaus','ebbinghaus','reading',NULL,NULL,'2026-12-05T06:00:00.000Z');
CREATE TABLE `extensions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `assignment_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `new_due_at` integer NOT NULL,
  `granted_by` text NOT NULL,
  `created_at` integer NOT NULL,
  `reason_code` text,
  `note` text NOT NULL DEFAULT '',
  `withdrawn_at` integer,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `external_link_checks` (
  `workspace_id` text NOT NULL,
  `url` text NOT NULL,
  `host` text NOT NULL,
  `state` text NOT NULL,
  `final_url` text,
  `checked_at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `url`)
);
CREATE TABLE `feature_flags` (
  `name` text PRIMARY KEY NOT NULL,
  `gates` text NOT NULL DEFAULT '',
  `owner_id` text NOT NULL,
  `created_at` text NOT NULL,
  `surfaces` text NOT NULL DEFAULT '',
  `rollout_percent` integer NOT NULL DEFAULT 0
);
CREATE TABLE `feedback` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `picks` text NOT NULL DEFAULT '[]',
  `notes` text NOT NULL DEFAULT '[]',
  `overall_note` text NOT NULL DEFAULT '',
  `total` integer,
  `released_at` integer,
  `released_by` text,
  `read_at` integer,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `file_scan_states` (
  `file_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text,
  `state` text NOT NULL,
  `queued_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `transitions` text NOT NULL,
  `reason` text
);
CREATE TABLE `focus_allowlists` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `domains` text NOT NULL,
  `apps` text NOT NULL,
  `is_default` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
INSERT INTO focus_allowlists VALUES(1,'Default Learning & Video','["youtube.com","youtu.be","ytimg.com","googlevideo.com"]','[]',1,'2026-12-05T06:15:56.974Z','2026-12-05T06:15:56.974Z');
CREATE TABLE `focus_blocklist` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `pattern` text NOT NULL,
  `scope` text NOT NULL DEFAULT 'suffix',
  `note` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `focus_blocklist_hits` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `host` text NOT NULL,
  `pattern` text,
  `hits` integer NOT NULL DEFAULT 0,
  `first_hit_at` text NOT NULL,
  `last_hit_at` text NOT NULL
);
CREATE TABLE `focus_bridge` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `pairing_token` text NOT NULL,
  `extension_id` text,
  `last_heartbeat_at` text,
  `updated_at` text NOT NULL
);
CREATE TABLE `focus_navigation_decisions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `host` text NOT NULL,
  `outcome` text NOT NULL,
  `reason` text NOT NULL,
  `pattern` text,
  `source` text NOT NULL DEFAULT 'web',
  `decided_at` text NOT NULL
);
CREATE TABLE `focus_session_notes` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text,
  `kind` text NOT NULL DEFAULT 'note',
  `body` text NOT NULL,
  `offset_seconds` integer NOT NULL DEFAULT 0,
  `in_break` integer NOT NULL DEFAULT false,
  `subject_kind` text,
  `subject_id` text,
  `subject_label` text,
  `created_at` text NOT NULL,
  `edited_at` text,
  `deleted_at` text
);
CREATE TABLE `focus_session_records` (
  `id` text PRIMARY KEY NOT NULL,
  `started_at` text NOT NULL,
  `ended_at` text NOT NULL,
  `local_date` text NOT NULL,
  `planned_minutes` integer NOT NULL,
  `focused_seconds` integer NOT NULL,
  `breaks` integer NOT NULL DEFAULT 0,
  `task_id` text,
  `task_label` text,
  `course_id` text,
  `rating` integer,
  `room_id` text,
  `note_id` text,
  `corrected_at` text,
  `interruption_count` integer,
  `total_away_seconds` integer,
  `longest_away_seconds` integer,
  `restored` integer NOT NULL DEFAULT false,
  `interruptions_untracked` integer NOT NULL DEFAULT false,
  `away_seconds` integer,
  `scene_name` text,
  `habit_id` integer,
  `ended_early` integer NOT NULL DEFAULT false,
  `block_id` text,
  `deleted_at` text,
  `created_at` text NOT NULL
);
CREATE TABLE `focus_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `started_at` text NOT NULL,
  `ended_at` text,
  `planned_minutes` integer NOT NULL,
  `actual_minutes` real,
  `type` text NOT NULL DEFAULT 'pomodoro',
  `task` text,
  `leaks` integer NOT NULL DEFAULT 0,
  `completed` integer NOT NULL DEFAULT false,
  `mood` integer,
  `notes` text,
  `mode` text NOT NULL DEFAULT 'standard',
  `locked_until` text,
  `allowlist_id` integer,
  `allow_snapshot` text,
  `exit_requested_at` text,
  `ended_early` integer NOT NULL DEFAULT false,
  `state` text,
  `tier` text,
  `exit_reason` text,
  `hard_cap_at` text,
  `exit_pin_failures` integer NOT NULL DEFAULT 0,
  `exit_pin_window_start` text
);
CREATE TABLE `forest_plots` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text NOT NULL DEFAULT 'default',
  `tree_type` text NOT NULL DEFAULT 'tree_oak',
  `growth_stage` text NOT NULL DEFAULT 'mature',
  `pos_x` real NOT NULL DEFAULT 0,
  `pos_y` real NOT NULL DEFAULT 0,
  `pos_z` real NOT NULL DEFAULT 0,
  `focus_session_id` text,
  `duration_minutes` integer NOT NULL DEFAULT 25,
  `created_at` text NOT NULL
);
CREATE TABLE `form_abuse_events` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `kind` text NOT NULL,
  `day` text NOT NULL,
  `count` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_attempts` (
  `token_hash` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `started_at` text NOT NULL,
  `minutes` integer NOT NULL,
  `extension_minutes` integer NOT NULL DEFAULT 0,
  `submitted_at` text,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_audit_log` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `detail` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `form_deletion_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `submission_id` text NOT NULL,
  `status` text NOT NULL DEFAULT 'open',
  `created_at` text NOT NULL,
  `resolved_at` text,
  `resolved_by` text
);
CREATE TABLE `form_drafts` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `answers` text NOT NULL,
  `created_at` text NOT NULL,
  `expires_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_embeds` (
  `form_id` text PRIMARY KEY NOT NULL,
  `mode` text NOT NULL DEFAULT 'restricted',
  `allowed_origins` text NOT NULL,
  `single_question_full_link` integer NOT NULL DEFAULT 1,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_fields` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `property_id` text NOT NULL,
  `property_type` text NOT NULL,
  `label` text NOT NULL,
  `help` text NOT NULL DEFAULT '',
  `required` integer NOT NULL DEFAULT false,
  `read_only` integer NOT NULL DEFAULT false,
  `position` integer NOT NULL,
  `section_id` text,
  `default_value` text,
  `rules` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_response_identities` (
  `form_id` text NOT NULL,
  `identity_key` text NOT NULL,
  `response_id` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `form_submission_keys` (
  `form_id` text NOT NULL,
  `key_hash` text NOT NULL,
  `row_id` text NOT NULL,
  `form_version_id` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_submission_tokens` (
  `token_hash` text PRIMARY KEY NOT NULL,
  `row_id` text NOT NULL,
  `form_id` text NOT NULL,
  `expires_at` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_submissions` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `form_version_id` text,
  `database_id` text NOT NULL,
  `title` text NOT NULL DEFAULT '',
  `values` text NOT NULL,
  `status` text NOT NULL DEFAULT 'new',
  `submitter_account_id` text,
  `partial` integer NOT NULL DEFAULT 0,
  `edited_at` text,
  `edit_previous` text,
  `started_at` text,
  `submitted_by` text,
  `extension_minutes` integer,
  `prefill` text,
  `created_at` text NOT NULL
);
CREATE TABLE `form_upload_blobs` (
  `hash` text PRIMARY KEY NOT NULL,
  `mime` text NOT NULL,
  `bytes` integer NOT NULL,
  `data_base64` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `form_uploads` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `submission_id` text,
  `hash` text NOT NULL,
  `filename` text NOT NULL,
  `mime` text NOT NULL,
  `bytes` integer NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `form_versions` (
  `id` text PRIMARY KEY NOT NULL,
  `form_id` text NOT NULL,
  `definition` text NOT NULL,
  `consent_text` text NOT NULL DEFAULT '',
  `published_by` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`form_id`) REFERENCES `forms`(`id`)
);
CREATE TABLE `forms` (
  `id` text PRIMARY KEY NOT NULL,
  `database_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `title` text NOT NULL,
  `description` text NOT NULL DEFAULT '',
  `state` text NOT NULL DEFAULT 'draft',
  `public_id` text,
  `public_id_rotated_at` text,
  `opens_at` text,
  `opens_at_tz` text,
  `closes_at` text,
  `time_limit_minutes` integer,
  `max_responses` integer,
  `closed_reason` text,
  `one_response_per` text NOT NULL DEFAULT 'off',
  `settings` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `friction_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `trigger` text NOT NULL,
  `delay_sec` integer NOT NULL DEFAULT 10,
  `reflection` text,
  `proceeded` integer NOT NULL DEFAULT false,
  `session_id` integer,
  `created_at` text NOT NULL
);
CREATE TABLE `friends` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `alias` text NOT NULL,
  `gist_url` text NOT NULL,
  `last_synced_at` text,
  `last_data_json` text,
  `created_at` text NOT NULL
);
CREATE TABLE `goals` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `wish` text NOT NULL,
  `outcome` text,
  `obstacle` text,
  `if_then_plan` text,
  `if_condition` text,
  `then_action` text,
  `status` text NOT NULL DEFAULT 'active',
  `progress_pct` real NOT NULL DEFAULT 0,
  `quote_id` integer,
  `due_date` text,
  `created_at` text NOT NULL
);
CREATE TABLE `goals_quotes` (
  `goal_id` integer NOT NULL,
  `quote_id` integer NOT NULL
);
CREATE TABLE `grade_categories` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `label` text NOT NULL,
  `weight` real NOT NULL DEFAULT 0,
  `sort_order` integer NOT NULL DEFAULT 0
);
CREATE TABLE `grade_changes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `previous_total` integer NOT NULL,
  `new_total` integer NOT NULL,
  `reason` text NOT NULL,
  `actor_id` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `grade_history` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `action` text NOT NULL,
  `detail` text NOT NULL DEFAULT '',
  `actor_id` text NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `grade_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `assignment_id` integer,
  `category_id` text,
  `period_id` text,
  `excluded` integer NOT NULL DEFAULT false,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `grade_periods` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `label` text NOT NULL,
  `from_at` integer NOT NULL,
  `to_at` integer NOT NULL
);
CREATE TABLE `gradebook_exports` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `actor_id` text NOT NULL,
  `row_count` integer NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `gradebook_settings` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `missing_rule` text NOT NULL DEFAULT 'skip'
);
CREATE TABLE `graph_filters` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `name` text NOT NULL,
  `filter_json` text NOT NULL,
  `scope` text NOT NULL DEFAULT 'personal',
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `graph_presets` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `name` text NOT NULL,
  `filter_json` text NOT NULL,
  `groups_json` text NOT NULL,
  `depth` integer NOT NULL DEFAULT 2,
  `direction` text NOT NULL DEFAULT 'both',
  `display_json` text NOT NULL,
  `layout_seed` text,
  `scope` text NOT NULL DEFAULT 'personal',
  `is_default_graph` integer NOT NULL DEFAULT false,
  `is_default_local` integer NOT NULL DEFAULT false,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `group_link_previews` (
  `message_id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `url` text NOT NULL,
  `host` text,
  `title` text,
  `description` text,
  `state` text NOT NULL,
  `refusal` text,
  `filtered` integer NOT NULL DEFAULT 0,
  `fetched_at` text
);
CREATE TABLE `group_messages` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `author` text NOT NULL,
  `body` text NOT NULL,
  `parent_id` text,
  `created_at` integer NOT NULL,
  `edited_at` integer,
  `deleted_at` integer
);
CREATE TABLE `group_read_positions` (
  `guild_id` integer NOT NULL,
  `reader` text NOT NULL,
  `last_read_message_id` text,
  `last_read_at` integer NOT NULL
);
CREATE TABLE `guardian_links` (
  `id` text PRIMARY KEY NOT NULL,
  `learner` text NOT NULL,
  `scope` text NOT NULL DEFAULT 'dates_and_durations',
  `created_at` integer NOT NULL,
  `revoked_at` integer
);
CREATE TABLE `guest_page_access` (
  `guest_id` text NOT NULL,
  `page_id` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`guest_id`, `page_id`),
  FOREIGN KEY (`guest_id`) REFERENCES `page_guests`(`id`) ON DELETE cascade,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `guild_closures` (
  `guild_id` integer PRIMARY KEY NOT NULL,
  `closed_at` integer NOT NULL,
  `notice_sent_at` integer,
  `member_count` integer NOT NULL DEFAULT 0
);
CREATE TABLE `guild_invites` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `code_digest` text NOT NULL,
  `role` text NOT NULL,
  `max_uses` integer NOT NULL,
  `used_count` integer NOT NULL DEFAULT 0,
  `expires_at` integer NOT NULL,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  `revoked_at` integer,
  `revoked_by` text,
  `last_used_at` integer,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_join_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `alias` text NOT NULL,
  `invite_id` text NOT NULL,
  `role` text NOT NULL,
  `state` text NOT NULL DEFAULT 'pending',
  `requested_at` integer NOT NULL,
  `decided_at` integer,
  `decided_by` text,
  `reason` text,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_members` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `guild_id` integer NOT NULL,
  `alias` text NOT NULL,
  `role` text NOT NULL DEFAULT 'member',
  `xp_contributed` integer NOT NULL DEFAULT 0,
  `joined_at` text NOT NULL,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_mod_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `guild_id` integer NOT NULL,
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `target` text,
  `period` text,
  `at` integer NOT NULL,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_mutes` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `alias` text NOT NULL,
  `muted_by` text NOT NULL,
  `period` text NOT NULL,
  `starts_at` integer NOT NULL,
  `ends_at` integer NOT NULL,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `reporter` text NOT NULL,
  `item_key` text NOT NULL,
  `reason` text NOT NULL,
  `snapshot` text NOT NULL,
  `created_at` integer NOT NULL,
  `reviewer` text,
  `resolution` text,
  `resolution_note` text,
  `decided_at` integer,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guild_waitlist` (
  `guild_id` integer NOT NULL,
  `alias` text NOT NULL,
  `joined_at` integer NOT NULL,
  `offered_at` integer,
  PRIMARY KEY (`guild_id`, `alias`),
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `guilds` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text UNIQUE NOT NULL,
  `tag` text NOT NULL,
  `description` text,
  `total_xp` integer NOT NULL DEFAULT 0,
  `level` integer NOT NULL DEFAULT 1,
  `avatar_emoji` text NOT NULL DEFAULT '🛡️',
  `member_limit` integer,
  `join_approval` integer NOT NULL DEFAULT false,
  `closed_at` integer,
  `created_at` text NOT NULL
);
CREATE TABLE `habit_entries` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `habit_id` integer NOT NULL,
  `local_date` text NOT NULL,
  `state` text NOT NULL DEFAULT 'done',
  `value` real,
  `source` text NOT NULL DEFAULT 'app',
  `created_at` text NOT NULL,
  FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`)
);
CREATE TABLE `habit_logs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `habit_id` integer NOT NULL,
  `date` text NOT NULL,
  `note` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`)
);
CREATE TABLE `habit_plans` (
  `habit_id` integer PRIMARY KEY NOT NULL,
  `schedule` text NOT NULL DEFAULT '{"type":"daily"}',
  `target` text,
  `paused_from` text,
  `paused_to` text,
  `reminder_minutes` integer,
  `stack_after` text,
  `week_start` integer NOT NULL DEFAULT 1,
  `late_night` integer NOT NULL DEFAULT false,
  `created_on` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`)
);
CREATE TABLE `habits` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `cue` text,
  `cue_type` text,
  `craving` text,
  `response` text,
  `reward` text,
  `anchor` text,
  `order` integer NOT NULL DEFAULT 0,
  `archived` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL
);
CREATE TABLE `highlight_trash` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `row_json` text NOT NULL,
  `deleted_at` text NOT NULL,
  `expires_at` text NOT NULL
);
INSERT INTO highlight_trash VALUES(1,1,'{"id":99,"sourceId":1,"text":"a highlight the reader deleted"}','2026-12-05T06:00:00.000Z','2027-01-04T06:00:00.000Z');
CREATE TABLE `highlights` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `text` text NOT NULL,
  `note` text,
  `triaged` integer NOT NULL DEFAULT 0,
  `card_id` integer,
  `strength` real NOT NULL DEFAULT 0.5,
  `last_reviewed_at` text,
  `last_shown_on` text,
  `snoozed_until` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO highlights VALUES(1,1,'distributed practice produces better retention than massed practice','the claim the chapter is built on',1,NULL,0.71999999999999997335,'2026-12-05T06:00:00.000Z','2026-12-04',NULL,'2026-12-05T06:00:00.000Z');
INSERT INTO highlights VALUES(2,1,'Ebbinghaus reported the first systematic measurement in 1885',NULL,0,NULL,0.5,NULL,NULL,'2026-12-12','2026-12-05T06:00:00.000Z');
INSERT INTO highlights VALUES(3,2,'التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ','مُلاحَظة',0,NULL,0.4000000000000000222,NULL,NULL,NULL,'2026-12-05T06:00:00.000Z');
CREATE TABLE `history_purges` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text,
  `removed_count` integer NOT NULL,
  `bytes_freed` integer NOT NULL,
  `cause` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `history_restores` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `from_version` integer NOT NULL,
  `to_version` integer NOT NULL,
  `scope_json` text NOT NULL,
  `actor_id` text NOT NULL DEFAULT 'local',
  `created_at` integer NOT NULL
);
CREATE TABLE `home_prefs` (
  `workspace_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `layout` text NOT NULL DEFAULT '[]',
  `landing` text NOT NULL DEFAULT '{}',
  `dismissed_note_ids` text NOT NULL DEFAULT '[]',
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `actor_id`)
);
CREATE TABLE `hub_events` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `type` text NOT NULL,
  `data` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `idea_links` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `from_idea_id` integer NOT NULL,
  `to_idea_id` integer NOT NULL,
  `type` text NOT NULL DEFAULT 'related',
  `context` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`from_idea_id`) REFERENCES `ideas`(`id`) ON DELETE cascade,
  FOREIGN KEY (`to_idea_id`) REFERENCES `ideas`(`id`) ON DELETE cascade
);
CREATE TABLE `ideas` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `content` text NOT NULL DEFAULT '',
  `stage` text NOT NULL DEFAULT 'seed',
  `project_id` integer,
  `tags` text NOT NULL DEFAULT '[]',
  `resurface_every_days` integer NOT NULL DEFAULT 14,
  `last_resurfaced_at` text,
  `decay_score` real NOT NULL DEFAULT 1,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `ifthen_plans` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `condition` text NOT NULL,
  `action` text NOT NULL,
  `context` text NOT NULL DEFAULT 'focus',
  `linked_id` integer,
  `active` integer NOT NULL DEFAULT true,
  `created_at` text NOT NULL
);
CREATE TABLE `images` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `filename` text NOT NULL,
  `mime` text NOT NULL,
  `data` text,
  `created_at` text NOT NULL
);
CREATE TABLE `import_batches` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL,
  `row_count` integer NOT NULL,
  `created_ids_json` text NOT NULL DEFAULT '[]',
  `filled_ids_json` text NOT NULL DEFAULT '[]',
  `created_at` integer NOT NULL,
  `undone_at` integer
);
CREATE TABLE `import_jobs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source` text NOT NULL,
  `status` text NOT NULL DEFAULT 'dry_run',
  `fingerprint` text NOT NULL,
  `file_name` text,
  `report` text,
  `mapping` text,
  `payload` text,
  `counts` text,
  `requested_by` text NOT NULL DEFAULT 'local',
  `created_at` text NOT NULL,
  `confirmed_at` text,
  `completed_at` text,
  `rolled_back_at` text,
  `failed_reason` text
);
CREATE TABLE `import_manifests` (
  `batch_id` text PRIMARY KEY NOT NULL,
  `manifest` text NOT NULL,
  `started_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `finished_at` text
);
CREATE TABLE `import_mappings` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `source_kind` text NOT NULL,
  `source_shape` text NOT NULL,
  `mapping` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `imported_objects` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `job_id` integer NOT NULL,
  `object_type` text NOT NULL,
  `object_id` integer NOT NULL,
  `source_kind` text NOT NULL,
  `source_key` text NOT NULL,
  `imported_at` text NOT NULL
);
CREATE TABLE `inbound_calls` (
  `endpoint_id` text NOT NULL,
  `idem_key` text NOT NULL,
  `event_id` text NOT NULL,
  `called_at` integer NOT NULL,
  `status` text NOT NULL,
  PRIMARY KEY (`endpoint_id`, `idem_key`)
);
CREATE TABLE `inbound_endpoints` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `label` text NOT NULL,
  `scheme` text NOT NULL DEFAULT 'path',
  `path_token_hash` text NOT NULL,
  `secret_enc` text,
  `enabled` integer NOT NULL,
  `last_called_at` integer,
  `last_status` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `ink_pages` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_key` text NOT NULL,
  `owner_type` text NOT NULL,
  `owner_id` text NOT NULL,
  `page_no` integer NOT NULL DEFAULT 0,
  `width` real NOT NULL,
  `height` real NOT NULL,
  `background` text NOT NULL DEFAULT 'blank',
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `ink_presets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `preset_key` text NOT NULL,
  `user_id` text NOT NULL,
  `name` text NOT NULL,
  `tool` text NOT NULL DEFAULT 'pen',
  `pattern` text NOT NULL DEFAULT 'solid',
  `width` real NOT NULL,
  `color_slots` text NOT NULL,
  `pressure_enabled` integer NOT NULL DEFAULT false,
  `pressure_floor` real NOT NULL DEFAULT 0.4,
  `sort` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `ink_recognized_pages` (
  `page_key` text PRIMARY KEY NOT NULL,
  `owner_type` text NOT NULL,
  `owner_id` text NOT NULL,
  `page_no` integer NOT NULL DEFAULT 0,
  `text` text NOT NULL,
  `confidence` real NOT NULL,
  `model_version` text NOT NULL,
  `recognized_at` text NOT NULL
);
CREATE TABLE `ink_regions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_key` text NOT NULL,
  `region_key` text NOT NULL,
  `label` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'text',
  `x` real NOT NULL,
  `y` real NOT NULL,
  `w` real NOT NULL,
  `h` real NOT NULL,
  `text` text NOT NULL DEFAULT '',
  `note_ids_json` text NOT NULL DEFAULT '[]',
  `author_id` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `ink_search_optin` (
  `owner_type` text NOT NULL,
  `owner_id` text NOT NULL,
  `opted_in_at` text NOT NULL
);
CREATE TABLE `ink_strokes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_key` text NOT NULL,
  `stroke_key` text NOT NULL,
  `seq` integer NOT NULL,
  `payload_json` text NOT NULL,
  `author_id` text NOT NULL,
  `created_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `install_secrets` (
  `name` text PRIMARY KEY NOT NULL,
  `value` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `interference_drills` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_a_id` integer NOT NULL,
  `card_b_id` integer NOT NULL,
  `day` text NOT NULL,
  `correct` integer NOT NULL DEFAULT 0,
  `total` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`card_a_id`) REFERENCES `cards`(`id`) ON DELETE cascade,
  FOREIGN KEY (`card_b_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `interference_pairs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_a_id` integer NOT NULL,
  `card_b_id` integer NOT NULL,
  `status` text NOT NULL,
  `note` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`card_a_id`) REFERENCES `cards`(`id`) ON DELETE cascade,
  FOREIGN KEY (`card_b_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `invite_mail_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL,
  `invite_id` text NOT NULL,
  `address` text NOT NULL,
  `state` text NOT NULL,
  `bounce_kind` text,
  `actor_id` text,
  `source` text NOT NULL,
  `at` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `invite_rate_counters` (
  `scope` text NOT NULL,
  `scope_id` text NOT NULL,
  `window_start` text NOT NULL,
  `count` integer NOT NULL DEFAULT 0
);
CREATE TABLE `invoice_lines` (
  `invoice_id` text NOT NULL,
  `position` integer NOT NULL,
  `description` text NOT NULL,
  `quantity` integer NOT NULL DEFAULT 1,
  `unit_minor` integer NOT NULL DEFAULT 0,
  `amount_minor` integer NOT NULL DEFAULT 0,
  PRIMARY KEY (`invoice_id`, `position`),
  FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`)
);
CREATE TABLE `invoice_settlements` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `invoice_id` text NOT NULL,
  `kind` text NOT NULL,
  `method` text NOT NULL,
  `settled_on` text NOT NULL,
  `reference_note` text,
  `actor_id` text NOT NULL,
  `recorded_at` text NOT NULL,
  FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`)
);
CREATE TABLE `invoices` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `number` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'invoice',
  `period_start` text NOT NULL,
  `period_end` text NOT NULL,
  `currency` text NOT NULL,
  `net_minor` integer NOT NULL DEFAULT 0,
  `tax_minor` integer NOT NULL DEFAULT 0,
  `total_minor` integer NOT NULL DEFAULT 0,
  `status` text NOT NULL DEFAULT 'open',
  `issued_at` text NOT NULL,
  `due_at` text,
  `paid_at` text,
  `buyer_reference` text,
  `dispute_open` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL
);
CREATE TABLE `item_corrections` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `item_id` text NOT NULL,
  `correct` text NOT NULL,
  `at` integer NOT NULL,
  `from_report_id` text NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `item_reports` (
  `id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `item_id` text NOT NULL,
  `bank_version` integer NOT NULL,
  `learner_id` text NOT NULL,
  `answer` text NOT NULL,
  `state` text NOT NULL DEFAULT 'sent',
  `at` integer NOT NULL,
  `bank_owner_id` text,
  `outcome_seen_at` integer,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `journal_ai_consent` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `journal_text` integer NOT NULL DEFAULT false,
  `updated_at` text NOT NULL
);
CREATE TABLE `journal_entries` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `date` text NOT NULL,
  `mood` integer,
  `small_wins` text,
  `gratitude` text,
  `worry_dump` text,
  `ai_insight` text,
  `created_at` text NOT NULL
);
CREATE TABLE `journal_privacy` (
  `id` integer PRIMARY KEY NOT NULL,
  `search_enabled` integer NOT NULL DEFAULT false,
  `notice_seen` integer NOT NULL DEFAULT false,
  `updated_at` text NOT NULL
);
CREATE TABLE `journal_reflections` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `week_start` text NOT NULL,
  `prompt_index` integer NOT NULL,
  `prompt_text` text NOT NULL,
  `answer` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `league_achievements` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `handle` text NOT NULL,
  `achievement_id` text NOT NULL,
  `earned_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_activity_cursors` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `revlog_cursor` integer NOT NULL DEFAULT 0,
  `focus_cursor` integer NOT NULL DEFAULT 0,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_duels` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `slug` text UNIQUE NOT NULL,
  `league_id` integer,
  `player_a` text NOT NULL,
  `player_b` text NOT NULL,
  `prompts` text NOT NULL,
  `answers_a` text NOT NULL DEFAULT '[]',
  `answers_b` text NOT NULL DEFAULT '[]',
  `status` text NOT NULL DEFAULT 'open',
  `winner` text,
  `created_at` text NOT NULL,
  `completed_at` text,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_elo_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `duel_id` integer NOT NULL,
  `handle` text NOT NULL,
  `opponent` text NOT NULL,
  `result` text NOT NULL,
  `elo_before` integer NOT NULL,
  `elo_after` integer NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`),
  FOREIGN KEY (`duel_id`) REFERENCES `league_duels`(`id`)
);
CREATE TABLE `league_players` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `handle` text NOT NULL,
  `tier` text NOT NULL DEFAULT 'bronze',
  `points` integer NOT NULL DEFAULT 0,
  `season_points` integer NOT NULL DEFAULT 0,
  `rounds_won` integer NOT NULL DEFAULT 0,
  `duels_won` integer NOT NULL DEFAULT 0,
  `duels_lost` integer NOT NULL DEFAULT 0,
  `elo` integer NOT NULL DEFAULT 1000,
  `joined_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_remote_links` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `remote_league_id` text NOT NULL,
  `server_url` text NOT NULL,
  `next_seq` integer NOT NULL DEFAULT 1,
  `last_status` text,
  `last_synced_at` text,
  `created_at` text NOT NULL
);
CREATE TABLE `league_remote_queues` (
  `link_id` integer PRIMARY KEY NOT NULL,
  `queue_json` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`link_id`) REFERENCES `league_remote_links`(`id`) ON DELETE cascade
);
CREATE TABLE `league_rounds` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `round` integer NOT NULL,
  `promotions` text NOT NULL DEFAULT '[]',
  `relegations` text NOT NULL DEFAULT '[]',
  `winners` text NOT NULL DEFAULT '[]',
  `closed_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_seasons` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `league_id` integer NOT NULL,
  `season` integer NOT NULL,
  `champion` text,
  `final_standings` text NOT NULL,
  `closed_at` text NOT NULL,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `league_tournaments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `slug` text UNIQUE NOT NULL,
  `league_id` integer,
  `title` text NOT NULL,
  `seeds` text NOT NULL,
  `matches` text NOT NULL,
  `status` text NOT NULL DEFAULT 'open',
  `champion` text,
  `created_at` text NOT NULL,
  `completed_at` text,
  FOREIGN KEY (`league_id`) REFERENCES `leagues`(`id`)
);
CREATE TABLE `leagues` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `slug` text UNIQUE NOT NULL,
  `title` text NOT NULL,
  `mode` text NOT NULL DEFAULT 'practice',
  `season_start` text NOT NULL,
  `round_length_days` integer NOT NULL DEFAULT 7,
  `current_round` integer NOT NULL DEFAULT 0,
  `season` integer NOT NULL DEFAULT 1,
  `season_length_rounds` integer NOT NULL DEFAULT 10,
  `promotion_slots` integer NOT NULL DEFAULT 3,
  `relegation_slots` integer NOT NULL DEFAULT 3,
  `scoring` text NOT NULL DEFAULT '{"review":1,"focusMinute":1,"duelWin":25,"duelDraw":10}',
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `learner_record_notices` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `access_ended_at` integer NOT NULL,
  `warned_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `learner_study_state` (
  `actor_id` text NOT NULL,
  `surface` text NOT NULL,
  `state_json` text NOT NULL,
  `revision` integer NOT NULL,
  `updated_at` text NOT NULL,
  PRIMARY KEY (`actor_id`, `surface`)
);
CREATE TABLE `lesson_progress` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text,
  `lesson_id` integer NOT NULL,
  `status` text NOT NULL DEFAULT 'in_progress',
  `started_at` text NOT NULL,
  `completed_at` text,
  `time_spent_sec` integer NOT NULL DEFAULT 0,
  `attempts` integer NOT NULL DEFAULT 0,
  `correct` integer NOT NULL DEFAULT 0,
  `reflections` text,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON DELETE cascade
);
CREATE TABLE `lessons` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `unit_id` integer NOT NULL,
  `title` text NOT NULL,
  `type` text NOT NULL DEFAULT 'concept',
  `objective` text,
  `bloom_verb` text,
  `content` text,
  `skill_id` integer,
  `order` integer NOT NULL DEFAULT 0,
  `completed_at` text,
  `slug` text,
  `est_minutes` integer,
  `created_at` text NOT NULL,
  FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE cascade
);
CREATE TABLE `library_actions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `action_id` text NOT NULL,
  `item_id` text NOT NULL,
  `action` text NOT NULL,
  `reason` text,
  `note` text,
  `reviewer` text NOT NULL,
  `appeal_of` text,
  `created_at` text NOT NULL
);
CREATE TABLE `library_licences` (
  `item_id` text PRIMARY KEY NOT NULL,
  `author` text NOT NULL,
  `rights_confirmed` integer NOT NULL,
  `licence` text,
  `at` integer NOT NULL
);
CREATE TABLE `library_reports` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `report_id` text NOT NULL,
  `item_id` text NOT NULL,
  `reporter_key` text NOT NULL,
  `reason` text NOT NULL,
  `note` text,
  `engaged` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `library_takedowns` (
  `id` text PRIMARY KEY NOT NULL,
  `item_id` text NOT NULL,
  `guild_id` integer NOT NULL,
  `reporter` text NOT NULL,
  `original_work` text NOT NULL,
  `relationship` text NOT NULL,
  `body` text,
  `state` text NOT NULL,
  `author_response` text,
  `decided_by` text,
  `created_at` integer NOT NULL,
  `decided_at` integer
);
CREATE TABLE `limit_changes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `table_version` integer NOT NULL,
  `limit_key` text NOT NULL,
  `field` text NOT NULL,
  `old_value` text NOT NULL,
  `new_value` text NOT NULL,
  `reason` text NOT NULL,
  `author` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `limit_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `limit_key` text NOT NULL,
  `value` text NOT NULL,
  `unit` text NOT NULL,
  `effective_from` text NOT NULL,
  `note` text NOT NULL,
  `author` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `limit_warning_ledger` (
  `workspace_id` text NOT NULL,
  `limit_key` text NOT NULL,
  `last_notified_state` text NOT NULL,
  `dismissed_for_approach` integer NOT NULL DEFAULT false,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `limit_warnings` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `limit_key` text NOT NULL,
  `share` real NOT NULL,
  `cycle` text NOT NULL,
  `usage` integer NOT NULL,
  `limit_value` integer NOT NULL,
  `fired_at` text NOT NULL
);
CREATE TABLE `link_events` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `source_id` text NOT NULL,
  `target_id` text,
  `kind` text NOT NULL,
  `actor_id` text NOT NULL,
  `created_at` integer NOT NULL,
  `backfilled` integer NOT NULL DEFAULT false,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `link_index_quarantine` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `row_key` text NOT NULL,
  `page_id` text,
  `reason` text NOT NULL,
  `payload` text NOT NULL,
  `quarantined_at` integer NOT NULL
);
CREATE TABLE `link_index_rows` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `target_kind` text NOT NULL,
  `target_id` text NOT NULL,
  `link_type` text NOT NULL,
  `context` text NOT NULL,
  `display_text` text NOT NULL,
  `line` integer NOT NULL,
  `content_hash` text NOT NULL,
  `resolved_kind` text,
  `typed_target` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `link_index_state` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `built_at` integer,
  `last_run_at` integer,
  `index_version` integer,
  `content_hashes` text NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `link_stats_cache` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `payload` text NOT NULL,
  `index_built_at` integer,
  `computed_at` integer NOT NULL
);
CREATE TABLE `mark_adjudications` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `adjudicator_id` text NOT NULL,
  `value` real NOT NULL,
  `reason` text NOT NULL,
  `at` integer NOT NULL,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `mark_corrections` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `old_value` real NOT NULL,
  `new_value` real NOT NULL,
  `old_released_at` integer NOT NULL,
  `reason` text NOT NULL,
  `note` text NOT NULL,
  `actor_id` text NOT NULL,
  `at` integer NOT NULL,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `mark_reviews` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `marker_id` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'first',
  `value` real NOT NULL,
  `comments` text NOT NULL DEFAULT '',
  `at` integer NOT NULL,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `market_items` (
  `id` text PRIMARY KEY NOT NULL,
  `category` text NOT NULL,
  `name` text NOT NULL,
  `description` text NOT NULL,
  `price_coins` integer NOT NULL,
  `rarity` text NOT NULL DEFAULT 'common',
  `preview_props` text,
  `is_default` integer NOT NULL DEFAULT false
);
INSERT INTO market_items VALUES('char_apprentice','character','Scholar Apprentice','A devoted student beginning their quest for deep mastery.',0,'common','{"robeColor":"#4f46e5","accentColor":"#e0e7ff","hairColor":"#78350f"}',1);
INSERT INTO market_items VALUES('char_ranger','character','Forest Ranger','At home among the tall pines and wilderness paths.',300,'rare','{"robeColor":"#15803d","accentColor":"#bbf7d0","hairColor":"#451a03"}',0);
INSERT INTO market_items VALUES('char_alchemist','character','Potion Alchemist','Brews clarity potions and distills focused concentration.',450,'rare','{"robeColor":"#7c3aed","accentColor":"#f3e8ff","hairColor":"#1e293b"}',0);
INSERT INTO market_items VALUES('char_monk','character','Zen Monk','A peaceful practitioner of calm, unbroken mindfulness.',600,'epic','{"robeColor":"#ea580c","accentColor":"#ffedd5","hairColor":"#0f172a"}',0);
INSERT INTO market_items VALUES('char_mage','character','Astral Mage','Channels the celestial orbits to compress years into hours.',800,'epic','{"robeColor":"#0284c7","accentColor":"#e0f2fe","hairColor":"#e2e8f0"}',0);
INSERT INTO market_items VALUES('char_sage','character','Woodland Sage','An ancient guardian whose knowledge mirrors the great forest roots.',1200,'legendary','{"robeColor":"#047857","accentColor":"#fef08a","hairColor":"#ffffff"}',0);
INSERT INTO market_items VALUES('head_straw_hat','accessory','Straw Field Hat','Lightweight woven sun hat for breezy open-air study.',100,'common','{"slot":"head","color":"#eab308"}',0);
INSERT INTO market_items VALUES('head_glasses','accessory','Scholar Spectacles','Fine round brass frames that sharpen the mind.',150,'common','{"slot":"head","color":"#fbbf24"}',0);
INSERT INTO market_items VALUES('head_mage_hood','accessory','Starfall Hood','Deep velvet cowl shielding eyes from distracting lights.',250,'rare','{"slot":"head","color":"#4338ca"}',0);
INSERT INTO market_items VALUES('head_crown','accessory','Laurels of Mastery','Golden olive wreath awarded to tireless scholars.',900,'legendary','{"slot":"head","color":"#f59e0b"}',0);
INSERT INTO market_items VALUES('hand_quill','accessory','Feathered Quill','Enchanted pen that inscribes active recall notes.',80,'common','{"slot":"hand","color":"#f8fafc"}',0);
INSERT INTO market_items VALUES('hand_book','accessory','Ancient Grimoire','Thick leatherbound tome full of spaced repetition formulas.',200,'rare','{"slot":"hand","color":"#991b1b"}',0);
INSERT INTO market_items VALUES('hand_lantern','accessory','Spirit Lantern','Flickers softly during late-night study sessions.',400,'epic','{"slot":"hand","color":"#fde047"}',0);
INSERT INTO market_items VALUES('hand_staff','accessory','Oak Focus Staff','Carved from heartwood to anchor the wandering attention.',500,'epic','{"slot":"hand","color":"#78350f"}',0);
INSERT INTO market_items VALUES('head_headphones','accessory','Focus Headphones','Noise-cancelling cushions that seal the world outside your study bubble.',220,'rare','{"slot":"head","color":"#1e293b"}',0);
INSERT INTO market_items VALUES('hand_mug','accessory','Cocoa Mug','Steaming warmth for cold-morning deep work sprints.',140,'common','{"slot":"hand","color":"#b45309"}',0);
INSERT INTO market_items VALUES('tree_oak','tree','Majestic Oak','Broad canopy providing cool shade for quiet thinking.',0,'common','{"foliageColor":"#16a34a","trunkColor":"#78350f","foliageShape":"rounded"}',1);
INSERT INTO market_items VALUES('tree_pine','tree','Evergreen Pine','Resilient needle tree that stays green all winter.',0,'common','{"foliageColor":"#15803d","trunkColor":"#522e11","foliageShape":"conical"}',1);
INSERT INTO market_items VALUES('tree_birch','tree','Silver Birch','Slender white bark with shimmering golden-green leaves.',120,'common','{"foliageColor":"#65a30d","trunkColor":"#e2e8f0","foliageShape":"rounded"}',0);
INSERT INTO market_items VALUES('tree_sakura','tree','Sakura Blossom','Pink cherry blossoms that drift peacefully in the spring breeze.',350,'rare','{"foliageColor":"#f472b6","trunkColor":"#582f0e","foliageShape":"cloud"}',0);
INSERT INTO market_items VALUES('tree_golden_maple','tree','Golden Maple','Warm autumn hues of crimson and gold.',400,'rare','{"foliageColor":"#ea580c","trunkColor":"#451a03","foliageShape":"rounded"}',0);
INSERT INTO market_items VALUES('tree_willow','tree','Weeping Willow','Cascading tendrils brushing the surface of quiet waters.',650,'epic','{"foliageColor":"#10b981","trunkColor":"#3b2110","foliageShape":"drooping"}',0);
INSERT INTO market_items VALUES('tree_crystal','tree','Crystal Pine','Glistening prism needles that refract dawn sunlight.',1000,'legendary','{"foliageColor":"#38bdf8","trunkColor":"#94a3b8","foliageShape":"faceted"}',0);
INSERT INTO market_items VALUES('tree_biomushroom','tree','Bioluminescent Shroom','Giant glowing night forest mushroom that pulses with calm light.',1200,'legendary','{"foliageColor":"#a855f7","trunkColor":"#f3e8ff","foliageShape":"cap"}',0);
INSERT INTO market_items VALUES('timer_tree','timer_theme','Growing Low-Poly Tree','Sprouts from a seedling and blossoms into full foliage as you focus.',0,'common',NULL,1);
INSERT INTO market_items VALUES('timer_hourglass','timer_theme','Sand Hourglass','Particles of glowing sand cascading smoothly through glass.',0,'common',NULL,1);
INSERT INTO market_items VALUES('timer_campfire','timer_theme','Cozy Campfire','Crackling low-poly hearth with warm embers and smoke.',0,'common',NULL,1);
INSERT INTO market_items VALUES('timer_clockwork','timer_theme','Clockwork Chronometer','Steampunk brass gears and sweeping pendulum keeping steady cadence.',0,'common',NULL,1);
INSERT INTO market_items VALUES('timer_crystal','timer_theme','Mystic Crystal Obelisk','Floating gem that absorbs radiant energy as time passes.',0,'common',NULL,1);
INSERT INTO market_items VALUES('comp_turtle','companion','Patient Turtle','Never rushes, never stops. Slow mastery compounds.',150,'common','{"bodyColor":"#65a30d","bellyColor":"#d9f99d","style":"walk"}',0);
INSERT INTO market_items VALUES('comp_cat','companion','Library Cat','A quiet companion who has napped through a thousand study sessions.',180,'common','{"bodyColor":"#8d6e63","bellyColor":"#efebe9","style":"walk"}',0);
INSERT INTO market_items VALUES('comp_fox','companion','Ember Fox','Curious and quick — darts between the pines in flashes of orange.',320,'rare','{"bodyColor":"#f97316","bellyColor":"#fed7aa","style":"walk"}',0);
INSERT INTO market_items VALUES('comp_bunny','companion','Moon Bunny','Pale as starlight, hops in gentle arcs around your pedestal.',380,'rare','{"bodyColor":"#e2e8f0","bellyColor":"#f8fafc","style":"hop"}',0);
INSERT INTO market_items VALUES('comp_owl','companion','Sage Owl','Silent wings and ancient eyes. Hoots once when a session completes.',420,'rare','{"bodyColor":"#a16207","bellyColor":"#fef3c7","style":"fly"}',0);
INSERT INTO market_items VALUES('comp_axolotl','companion','Dream Axolotl','Drifts lazily through the air as if it were still pond water.',800,'epic','{"bodyColor":"#f9a8d4","bellyColor":"#fce7f3","style":"swim","emissive":"#f472b6"}',0);
INSERT INTO market_items VALUES('comp_deer','companion','Grove Spirit','A softly glowing guardian spirit of the old forest paths.',900,'epic','{"bodyColor":"#e7e5e4","bellyColor":"#fafaf9","style":"walk","emissive":"#86efac"}',0);
INSERT INTO market_items VALUES('comp_dragonling','companion','Ember Dragonling','A pocket-sized dragon that warms your focus with smoldering wings.',1500,'legendary','{"bodyColor":"#dc2626","bellyColor":"#fbbf24","style":"fly","emissive":"#f97316"}',0);
INSERT INTO market_items VALUES('decor_lantern_post','decor','Path Lantern','A warm lantern post that guides late-evening study walks.',120,'common','{"color":"#475569","glow":"#fbbf24"}',0);
INSERT INTO market_items VALUES('decor_bench','decor','Reading Bench','A quiet wooden bench facing the water — best with a grimoire.',200,'common','{"color":"#7b4b27"}',0);
INSERT INTO market_items VALUES('decor_well','decor','Wishing Well','Toss in a coin of focus; wish for a distraction-free hour.',350,'rare','{"color":"#94a3b8"}',0);
INSERT INTO market_items VALUES('decor_tent','decor','Study Tent','A canvas shelter for campout cram sessions under the stars.',400,'rare','{"color":"#f59e0b"}',0);
INSERT INTO market_items VALUES('decor_windmill','decor','Old Windmill','Turning sails that keep the island breeze — and your cadence — steady.',650,'rare','{"color":"#a8a29e","accentColor":"#7b4b27"}',0);
INSERT INTO market_items VALUES('decor_pavilion','decor','Zen Pavilion','An open-air retreat for mindful breaks between deep work blocks.',900,'epic','{"color":"#b91c1c","accentColor":"#7b4b27"}',0);
INSERT INTO market_items VALUES('decor_monument','decor','Monument of Focus','A carved stone obelisk etched with every streak you have protected.',1100,'epic','{"color":"#64748b","glow":"#38bdf8"}',0);
INSERT INTO market_items VALUES('decor_archway','decor','Scholar''s Archway','A floating rune gate humming with the promise of deeper worlds.',1600,'legendary','{"color":"#4c1d95","glow":"#a78bfa"}',0);
CREATE TABLE `marketplace_installs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `listing_id` text NOT NULL,
  `design_id` text NOT NULL,
  `version` integer NOT NULL,
  `major` integer NOT NULL DEFAULT 1,
  `fingerprint` text NOT NULL,
  `installs` integer NOT NULL DEFAULT 1,
  `removed_at` text,
  `installed_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `marketplace_listings` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `listing_id` text NOT NULL,
  `version` integer NOT NULL DEFAULT 1,
  `major` integer NOT NULL DEFAULT 1,
  `source` text NOT NULL DEFAULT 'own',
  `doc` text NOT NULL,
  `published_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `withdrawn_at` text
);
CREATE TABLE `marketplace_moderators` (
  `user_key` text PRIMARY KEY NOT NULL,
  `granted_at` text NOT NULL,
  `note` text
);
CREATE TABLE `mastery` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `skill_id` integer NOT NULL,
  `p_known` real NOT NULL DEFAULT 0.1,
  `attempts` integer NOT NULL DEFAULT 0,
  `correct` integer NOT NULL DEFAULT 0,
  `elo` real NOT NULL DEFAULT 1000,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE cascade
);
CREATE TABLE `mention_ignores` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `source_page_id` text NOT NULL,
  `target_page_id` text NOT NULL,
  `scope` text NOT NULL,
  `match_text` text NOT NULL DEFAULT '',
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `message_mentions` (
  `id` text PRIMARY KEY NOT NULL,
  `message_id` text NOT NULL,
  `guild_id` integer NOT NULL,
  `mentioned` text NOT NULL,
  `resolved` integer NOT NULL DEFAULT 1,
  `created_at` integer NOT NULL
);
CREATE TABLE `metric_days` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `day` text UNIQUE NOT NULL,
  `metrics` text NOT NULL DEFAULT '{}',
  `impact` integer,
  `energy` integer,
  `reflection` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `mindmaps` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `nodes_json` text NOT NULL,
  `edges_json` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `mixer_presets` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `channels` text NOT NULL,
  `scene_id` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `mnemonic_tables` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `code` text NOT NULL,
  `person` text,
  `action` text,
  `object` text,
  `word` text,
  `image` text
);
CREATE TABLE `moderation_log` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `actor_id` text NOT NULL,
  `actor_role` text NOT NULL,
  `target_kind` text NOT NULL,
  `target_id` text NOT NULL,
  `kind` text NOT NULL,
  `reason` text NOT NULL,
  `before` text,
  `after` text,
  `corrects_id` text,
  `at` integer NOT NULL
);
CREATE TABLE `nav_pins` (
  `workspace_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `page_id` text NOT NULL,
  `position` integer NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `actor_id`, `page_id`)
);
CREATE TABLE `note_bullets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `note_id` integer NOT NULL,
  `content` text NOT NULL,
  `position` integer NOT NULL DEFAULT 0,
  `card_id` integer,
  `updated_at` text NOT NULL
);
CREATE TABLE `note_links` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `from_note_id` integer NOT NULL,
  `to_note_id` integer NOT NULL,
  `type` text NOT NULL DEFAULT 'related',
  `context` text,
  `created_at` text NOT NULL
);
CREATE TABLE `note_property_defs` (
  `workspace_id` text NOT NULL,
  `name_key` text NOT NULL,
  `name` text NOT NULL,
  `type` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `name_key`),
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `note_system_settings` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `week_start` text NOT NULL DEFAULT 'monday',
  `tags_indexed_at` integer,
  `updated_at` integer NOT NULL,
  `default_parent_id` text,
  `title_template` text,
  `default_template_id` text,
  `autofocus_title` integer,
  `auto_cards` integer,
  `history_retention_days` integer,
  `history_max_versions` integer,
  `history_cap_bytes` integer,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `note_tag_index` (
  `page_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `tag` text NOT NULL,
  `label` text NOT NULL,
  `uses` integer NOT NULL DEFAULT 1,
  `source` text NOT NULL,
  PRIMARY KEY (`page_id`, `tag`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `notes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `content` text NOT NULL DEFAULT '',
  `supertag` text,
  `fields` text,
  `status` text NOT NULL DEFAULT 'inbox',
  `deck_id` integer,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `notice_dismissals` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `admin_id` text NOT NULL DEFAULT 'local',
  `change_key` text NOT NULL,
  `dismissed_at` text NOT NULL
);
CREATE TABLE `notice_sends` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL,
  `change_key` text NOT NULL,
  `limit_key` text NOT NULL,
  `old_value` text NOT NULL,
  `new_value` text NOT NULL,
  `effective_date` text NOT NULL,
  `cause` text NOT NULL,
  `sent_at` text NOT NULL
);
CREATE TABLE `notification_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `channel` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL DEFAULT '',
  `action_url` text,
  `decision` text NOT NULL,
  `event_class` text,
  `target_kind` text,
  `target_id` text,
  `reason` text,
  `created_at` text NOT NULL
);
CREATE TABLE `notification_routes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `owner_id` text NOT NULL,
  `content_kind` text NOT NULL,
  `content_key` text NOT NULL,
  `channel` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `notification_snoozes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `channel` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL DEFAULT '',
  `action_url` text,
  `until` text NOT NULL,
  `redelivered_at` text,
  `created_at` text NOT NULL,
  `cancelled_at` text
);
CREATE TABLE `onboarding_tips` (
  `owner_id` text NOT NULL,
  `tip_id` text NOT NULL,
  `seen_count` integer NOT NULL DEFAULT 0,
  `last_seen_at` text,
  `silenced_at` text,
  `updated_at` text NOT NULL,
  PRIMARY KEY (`owner_id`, `tip_id`)
);
CREATE TABLE `one_time_secrets` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `title` text,
  `read_limit` text NOT NULL,
  `read_count` integer NOT NULL DEFAULT 0,
  `ciphertext` text NOT NULL,
  `expires_at` integer NOT NULL,
  `created_at` integer NOT NULL,
  `revoked_at` integer,
  `used_at` integer,
  `last_read_at` integer
);
CREATE TABLE `online_identity` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `mode` text NOT NULL DEFAULT 'offline',
  `user_id` text NOT NULL,
  `alias` text NOT NULL DEFAULT 'Learner',
  `pub_key` text,
  `priv_key` text,
  `registered_at` text
);
CREATE TABLE `online_inbox` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `sender_alias` text NOT NULL,
  `content` text NOT NULL,
  `meta` text,
  `read` integer NOT NULL DEFAULT false,
  `received_at` text NOT NULL
);
CREATE TABLE `online_prefs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `show_on_leaderboard` integer NOT NULL DEFAULT true,
  `allow_buddy_requests` integer NOT NULL DEFAULT true,
  `share_presence` integer NOT NULL DEFAULT true,
  `active_room_code` text
);
CREATE TABLE `online_servers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `url` text NOT NULL,
  `is_default` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL
);
CREATE TABLE `online_themes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `theme_id` text NOT NULL,
  `name` text NOT NULL,
  `version` text NOT NULL,
  `author` text NOT NULL DEFAULT '',
  `license` text NOT NULL DEFAULT '',
  `manifest` text NOT NULL,
  `tokens` text NOT NULL,
  `rtl` integer NOT NULL DEFAULT 0,
  `previous_version` text,
  `previous_manifest` text,
  `previous_tokens` text,
  `installed_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `operator_actions` (
  `id` text PRIMARY KEY NOT NULL,
  `actor` text NOT NULL,
  `target` text NOT NULL,
  `action` text NOT NULL,
  `reason` text NOT NULL,
  `allowed` integer NOT NULL,
  `params` text NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `over_limit_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `kind` text NOT NULL,
  `usage_json` text NOT NULL,
  `at` text NOT NULL
);
CREATE TABLE `owner_identity` (
  `id` text PRIMARY KEY NOT NULL,
  `singleton` integer NOT NULL DEFAULT 1,
  `actor_id` text NOT NULL,
  `owner_mode` text NOT NULL,
  `pairing_id` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `owner_pairing_failures` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `owner_pairings` (
  `id` text PRIMARY KEY NOT NULL,
  `code_hash` text NOT NULL,
  `created_at` text NOT NULL,
  `expires_at` text NOT NULL,
  `consumed_at` text,
  `owner_mode` text NOT NULL,
  `adopt_actor_id` text,
  `issued_via` text NOT NULL
);
CREATE TABLE `page_approval_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `requested_by` text NOT NULL,
  `due_date` text,
  `note` text,
  `state` text NOT NULL,
  `page_updated_at` integer NOT NULL,
  `requested_at` integer NOT NULL,
  `closed_at` integer,
  `overdue_notified_at` integer
);
CREATE TABLE `page_audit_log` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `actor_id` text NOT NULL DEFAULT 'local',
  `action` text NOT NULL,
  `detail` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `page_block_edits` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `block_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `page_change_dismissals` (
  `page_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `dismissed_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`page_id`, `principal_id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `page_freshness` (
  `page_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `interval_days` integer,
  `last_reviewed_at` integer,
  `last_reviewed_by` text,
  `verified_by` text,
  `verified_at` integer,
  `verified_until` integer
);
CREATE TABLE `page_grant_changes` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `kind` text NOT NULL,
  `old_end` integer,
  `new_end` integer,
  `at` integer NOT NULL
);
CREATE TABLE `page_guests` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `email` text NOT NULL,
  `level` text NOT NULL,
  `language` text NOT NULL,
  `invited_by` text NOT NULL,
  `invited_at` integer NOT NULL,
  `expires_at` integer NOT NULL,
  `accepted_at` integer,
  `removed_at` integer,
  `user_id` text
);
CREATE TABLE `page_learning_plan_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `plan_id` text NOT NULL,
  `concept_id` text NOT NULL,
  `position` integer NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`plan_id`) REFERENCES `page_learning_plans`(`id`) ON DELETE cascade
);
CREATE TABLE `page_learning_plans` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `target_page_id` text NOT NULL,
  `locked` integer NOT NULL DEFAULT false,
  `lock_reason` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `page_link_annotations` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `source_block_id` text NOT NULL,
  `occurrence` integer NOT NULL,
  `target_page_id` text,
  `type` text NOT NULL DEFAULT 'related',
  `context` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `page_permission_settings` (
  `page_id` text PRIMARY KEY NOT NULL,
  `inherit_permissions` integer NOT NULL DEFAULT true,
  `link_state` text NOT NULL DEFAULT 'off',
  `link_level` text NOT NULL DEFAULT 'view',
  `link_address` text,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `page_relation_edges` (
  `workspace_id` text NOT NULL,
  `source_id` text NOT NULL,
  `target_id` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'relation',
  `property_name` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`source_id`, `target_id`, `kind`, `property_name`)
);
CREATE TABLE `page_relations` (
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `other_id` text NOT NULL,
  `one_way` integer NOT NULL DEFAULT false,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`page_id`, `other_id`)
);
CREATE TABLE `page_reports` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `reason` text NOT NULL,
  `detail` text,
  `reporter_key` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `page_search_index` (
  `page_id` text NOT NULL,
  `block_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `kind` text NOT NULL,
  `text` text NOT NULL,
  `updated_at` integer NOT NULL,
  `visibility_scope` text NOT NULL DEFAULT 'shared',
  `trashed` integer NOT NULL DEFAULT false,
  PRIMARY KEY (`page_id`, `block_id`, `kind`)
);
CREATE TABLE `page_seen_state` (
  `page_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `seen_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`page_id`, `principal_id`)
);
CREATE TABLE `page_share_grants` (
  `page_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `level` text NOT NULL DEFAULT 'view',
  `role` text,
  `scope` text NOT NULL DEFAULT 'page',
  `effect` text NOT NULL DEFAULT 'allow',
  `principal_kind` text NOT NULL DEFAULT 'user',
  `expires_at` integer,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`page_id`, `principal_id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`) ON DELETE cascade
);
CREATE TABLE `page_slugs` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `slug` text NOT NULL,
  `created_at` integer NOT NULL,
  `retired_at` integer
);
CREATE TABLE `page_snapshots` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `version` integer NOT NULL,
  `parent_version` integer,
  `kind` text NOT NULL,
  `blocks_json` text NOT NULL,
  `removed_ids_json` text NOT NULL DEFAULT '[]',
  `props_json` text NOT NULL,
  `content_hash` text NOT NULL,
  `checksum` text NOT NULL,
  `bytes` integer NOT NULL,
  `author_id` text NOT NULL DEFAULT 'local',
  `reason` text NOT NULL,
  `schema_version` integer NOT NULL DEFAULT 1,
  `pinned` integer NOT NULL DEFAULT 0,
  `name` text,
  `created_at` integer NOT NULL,
  `change_counts_json` text,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `page_status` (
  `page_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `status_key` text NOT NULL,
  `changed_by` text NOT NULL,
  `changed_at` integer NOT NULL
);
CREATE TABLE `page_suggestions` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_id` text NOT NULL,
  `block_id` text NOT NULL,
  `kind` text NOT NULL,
  `payload` text NOT NULL,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `state` text NOT NULL,
  `decided_by` text,
  `decided_at` integer,
  `base_revision` integer NOT NULL,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `page_template_applications` (
  `page_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `template_id` text NOT NULL,
  `template_version` integer NOT NULL,
  `mode` text NOT NULL,
  `applied_at` integer NOT NULL
);
CREATE TABLE `page_template_versions` (
  `template_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `version` integer NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `variables` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`template_id`, `version`)
);
CREATE TABLE `page_templates` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `title` text NOT NULL,
  `category` text NOT NULL DEFAULT 'general',
  `body` text NOT NULL,
  `variables` text NOT NULL,
  `version` integer NOT NULL DEFAULT 1,
  `built_in` integer NOT NULL DEFAULT false,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `page_text_layers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_id` text NOT NULL,
  `kind` text NOT NULL,
  `text` text NOT NULL,
  `boxes_json` text NOT NULL,
  `revision` integer NOT NULL DEFAULT 0,
  `stale_at_ms` integer,
  `model_version` text,
  `confidence` real,
  `rtl` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
INSERT INTO page_text_layers VALUES(1,'1:1','native','The spacing effect','"[]"',0,NULL,NULL,1.0,0,'2026-12-05T06:00:00.000Z');
CREATE TABLE `page_turn_ins` (
  `id` text PRIMARY KEY NOT NULL,
  `assignment_id` text NOT NULL,
  `page_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `submitted_by` text NOT NULL,
  `member_ids` text NOT NULL DEFAULT '[]',
  `teacher_ids` text NOT NULL DEFAULT '[]',
  `frozen` text NOT NULL,
  `version_id` text NOT NULL,
  `state` text NOT NULL DEFAULT 'turned_in',
  `attempt_no` integer NOT NULL DEFAULT 1,
  `due_at` integer,
  `closes_at` integer,
  `zone` text,
  `late` integer NOT NULL DEFAULT false,
  `credit` text,
  `submitted_at` integer NOT NULL,
  `opened_at` integer,
  `withdrawn_at` integer,
  `reopened_at` integer
);
CREATE TABLE `page_workspace_members` (
  `workspace_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `role` text NOT NULL,
  `state` text NOT NULL DEFAULT 'active',
  `added_at` integer NOT NULL,
  `added_by` text,
  PRIMARY KEY (`workspace_id`, `principal_id`),
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`) ON DELETE cascade
);
CREATE TABLE `page_workspace_presence` (
  `workspace_id` text NOT NULL,
  `member_id` text NOT NULL,
  `display_name` text,
  `color_index` integer,
  `young` integer NOT NULL DEFAULT false,
  `joined_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `removed_at` integer,
  PRIMARY KEY (`workspace_id`, `member_id`)
);
CREATE TABLE `page_workspaces` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `region` text NOT NULL DEFAULT 'us',
  `icon` text,
  `created_at` integer NOT NULL,
  `deleted_at` integer,
  `guest_sessions_enabled` integer NOT NULL DEFAULT true
);
CREATE TABLE `paired_devices` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `device_id` text NOT NULL,
  `name` text NOT NULL,
  `platform` text NOT NULL,
  `app_version` text NOT NULL,
  `fingerprint` text NOT NULL,
  `paired_at` text NOT NULL,
  `last_seen_at` text,
  `revoked_at` text
);
CREATE TABLE `palace_3d_scenes` (
  `palace_id` integer PRIMARY KEY NOT NULL,
  `environment_archetype` text NOT NULL DEFAULT 'roman_villa',
  `camera_start_pos` text,
  `walk_path` text,
  `spatial_loci` text NOT NULL DEFAULT '[]',
  `audio_panning_enabled` integer NOT NULL DEFAULT true,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`palace_id`) REFERENCES `palaces`(`id`) ON DELETE cascade
);
CREATE TABLE `palace_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `palace_id` integer NOT NULL,
  `loci_index` integer NOT NULL,
  `name` text NOT NULL,
  `vivid_image` text,
  `card_id` integer,
  FOREIGN KEY (`palace_id`) REFERENCES `palaces`(`id`) ON DELETE cascade
);
CREATE TABLE `palaces` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `description` text,
  `layout` text,
  `created_at` text NOT NULL
);
CREATE TABLE `party_raids` (
  `id` text PRIMARY KEY NOT NULL,
  `event_id` text,
  `state_json` text NOT NULL,
  `target` integer NOT NULL,
  `ends_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `pdf_outline` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `document_id` integer NOT NULL,
  `nodes_json` text NOT NULL DEFAULT '[]',
  `page_count` integer,
  `extracted_at` text NOT NULL
);
INSERT INTO pdf_outline VALUES(1,1,'[{"title":"The spacing effect","page":1,"children":[]}]',2,'2026-12-05T06:00:00.000Z');
CREATE TABLE `pdf_pages` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `document_id` integer NOT NULL,
  `page` integer NOT NULL,
  `text` text NOT NULL DEFAULT '',
  `boxes_json` text,
  `has_text` integer NOT NULL DEFAULT 1,
  `confidence` real NOT NULL DEFAULT 1,
  `state` text NOT NULL DEFAULT 'text',
  `updated_at` text NOT NULL
);
INSERT INTO pdf_pages VALUES(1,1,1,'The spacing effect','[]',1,1.0,'text','2026-12-05T06:00:00.000Z');
INSERT INTO pdf_pages VALUES(2,1,2,'Massed versus distributed practice','[]',1,1.0,'text','2026-12-05T06:00:00.000Z');
CREATE TABLE `pdf_reading_order` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `document_id` text NOT NULL,
  `page` integer NOT NULL,
  `version` integer NOT NULL,
  `block_ids` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'correct',
  `created_at` text NOT NULL
);
CREATE TABLE `peer_identity` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `device_id` text NOT NULL,
  `display_name` text NOT NULL,
  `name_conflict_suffix` integer NOT NULL DEFAULT 0,
  `updated_at` text NOT NULL
);
CREATE TABLE `peer_review_rounds` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `workspace_id` text NOT NULL,
  `author_id` text NOT NULL,
  `mode` text NOT NULL DEFAULT 'named',
  `due_at` integer,
  `rubric` text NOT NULL,
  `reviewers` text NOT NULL DEFAULT '[]',
  `cancelled_at` integer,
  `created_at` integer NOT NULL
);
CREATE TABLE `peer_review_scores` (
  `id` text PRIMARY KEY NOT NULL,
  `round_id` text NOT NULL,
  `reviewer_id` text NOT NULL,
  `status` text NOT NULL DEFAULT 'draft',
  `scores` text NOT NULL,
  `version_id` text,
  `submitted_at` integer,
  `opened_at` integer,
  `withdrawn_at` integer,
  `updated_at` integer NOT NULL
);
CREATE TABLE `physio_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `date` text NOT NULL,
  `sleep_hours` real,
  `sleep_quality` integer,
  `exercise_minutes` integer,
  `exercise_hours_after_learning` real,
  `caffeine_cutoff_hour` integer,
  `arousal` integer,
  `notes` text
);
CREATE TABLE `placement_results` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text NOT NULL,
  `course_id` integer NOT NULL,
  `correct_count` integer NOT NULL,
  `item_count` integer NOT NULL,
  `placed_unit_id` integer,
  `per_unit` text NOT NULL,
  `bank_version` integer,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `plan_change_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `member_id` text NOT NULL,
  `limit_key` text NOT NULL,
  `reason` text NOT NULL,
  `plan_to` text NOT NULL,
  `state` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `expires_at` text NOT NULL,
  `decided_by` text,
  `decided_at` text,
  `decision_note` text,
  `decision_facts` text
);
CREATE TABLE `plan_copies` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `title` text NOT NULL,
  `course_name` text,
  `blocks` text NOT NULL,
  `exam_date` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `plan_history` (
  `seq` integer PRIMARY KEY NOT NULL,
  `day` text NOT NULL,
  `kind` text NOT NULL,
  `summary` text NOT NULL,
  `counts` text NOT NULL,
  `link_day` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `plan_share_invites` (
  `id` text PRIMARY KEY NOT NULL,
  `share_id` text NOT NULL,
  `recipient_handle` text NOT NULL,
  `state` text NOT NULL,
  `created_at` integer NOT NULL,
  `expires_at` integer NOT NULL,
  `accepted_at` integer,
  `accepted_by` text,
  `mode_override` text,
  FOREIGN KEY (`share_id`) REFERENCES `plan_shares`(`id`) ON DELETE cascade
);
CREATE TABLE `plan_shares` (
  `id` text PRIMARY KEY NOT NULL,
  `plan_id` integer NOT NULL,
  `owner_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `visibility` text NOT NULL,
  `group_id` text,
  `mode` text NOT NULL,
  `include_exam_date` integer NOT NULL DEFAULT false,
  `include_targets` integer NOT NULL DEFAULT false,
  `allow_copy` integer NOT NULL DEFAULT false,
  `copy_count` integer NOT NULL DEFAULT 0,
  `scope_changes` text NOT NULL,
  `created_at` integer NOT NULL,
  `revoked_at` integer,
  `revoked_reason` text
);
CREATE TABLE `planned_blocks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `date` text NOT NULL,
  `planning_zone` text,
  `device_offset_minutes` integer,
  `start_minute` integer NOT NULL,
  `end_minute` integer NOT NULL,
  `minutes` integer NOT NULL,
  `course_id` integer,
  `exam_id` integer,
  `label` text NOT NULL,
  `source` text NOT NULL DEFAULT 'study-plan',
  `status` text,
  `partial_seconds` integer,
  `actual_seconds` integer,
  `created_at` text NOT NULL
);
CREATE TABLE `planner_day_store` (
  `key` text PRIMARY KEY NOT NULL,
  `value` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `platform_intake_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `at` text NOT NULL,
  `kind` text NOT NULL,
  `outcome` text NOT NULL,
  `reason` text NOT NULL,
  `platform` text NOT NULL DEFAULT 'web',
  `count` integer NOT NULL DEFAULT 1
);
CREATE TABLE `practice_studio_attempts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `session_id` text NOT NULL,
  `owner_id` text NOT NULL,
  `seq` integer NOT NULL,
  `item_key` text NOT NULL,
  `score` real NOT NULL,
  `hints_used` integer NOT NULL DEFAULT 0,
  `latency_ms` integer NOT NULL,
  `confidence` real,
  `created_at` text NOT NULL,
  FOREIGN KEY (`session_id`) REFERENCES `practice_studio_sessions`(`id`) ON DELETE cascade
);
CREATE TABLE `practice_studio_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `studio` text NOT NULL,
  `topic` text NOT NULL,
  `controls_json` text NOT NULL,
  `status` text NOT NULL DEFAULT 'active',
  `started_at` text NOT NULL,
  `completed_at` text,
  `evaluation_json` text
);
CREATE TABLE `prep_plan_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `exam_id` integer NOT NULL,
  `created_at` text NOT NULL,
  `mode` text NOT NULL,
  `inputs_hash` text NOT NULL,
  `inputs_json` text NOT NULL,
  `plan_json` text NOT NULL
);
CREATE TABLE `presence_beats` (
  `guild_id` integer NOT NULL,
  `alias` text NOT NULL,
  `last_seen_at` integer NOT NULL,
  `hidden` integer NOT NULL DEFAULT 0
);
CREATE TABLE `presence_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `page_id` text NOT NULL,
  `user_id` text NOT NULL,
  `device_id` text NOT NULL,
  `tab_id` text NOT NULL,
  `state` text NOT NULL,
  `cursor_json` text,
  `last_seen_at` integer NOT NULL,
  `joined_at` integer NOT NULL
);
CREATE TABLE `projects` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `idea_id` integer,
  `track_id` integer,
  `status` text NOT NULL DEFAULT 'active',
  `due_date` text,
  `milestones` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL
);
CREATE TABLE `prototype_exemplar_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `set_id` text NOT NULL,
  `phase` text NOT NULL DEFAULT 'complete',
  `trials_json` text NOT NULL DEFAULT '[]',
  `metrics_json` text NOT NULL DEFAULT '{}',
  `accuracy` real NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `published_page_tokens` (
  `token_hash` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `retired_at` integer NOT NULL
);
CREATE TABLE `published_pages` (
  `page_id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `include_children` integer NOT NULL DEFAULT false,
  `search_index` integer NOT NULL DEFAULT false,
  `visible_properties` text NOT NULL DEFAULT '[]',
  `parent_publication` text,
  `published_by` text NOT NULL,
  `published_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `expires_at` integer,
  `revoked_at` integer,
  `revoked_by` text,
  `revoked_reason` text,
  `reminder_sent_at` integer
);
CREATE TABLE `push_subscriptions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `endpoint` text UNIQUE NOT NULL,
  `keys_json` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `question_bank_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `bank_id` integer NOT NULL,
  `item_key` text NOT NULL,
  `exercise` text NOT NULL,
  `position` integer NOT NULL DEFAULT 0,
  `version` integer NOT NULL DEFAULT 1,
  `archived_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE cascade
);
CREATE TABLE `question_bank_versions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `bank_id` integer NOT NULL,
  `version` integer NOT NULL,
  `snapshot` text NOT NULL,
  `note` text,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`bank_id`) REFERENCES `question_banks`(`id`) ON DELETE cascade
);
CREATE TABLE `question_banks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `owner_id` text NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `version` integer NOT NULL DEFAULT 1,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `quests` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `date` text NOT NULL,
  `items` text NOT NULL,
  `completed` integer NOT NULL DEFAULT false,
  `xp_reward` integer NOT NULL DEFAULT 50
);
CREATE TABLE `quick_captures` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `text` text NOT NULL,
  `source_url` text,
  `source_title` text,
  `tags` text,
  `processed` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `triage_state` integer DEFAULT 0,
  `deferred_until` text,
  `accepted_at` text,
  `accepted_ref` text,
  `discarded_at` text,
  `pinned` integer DEFAULT false,
  `course` text,
  `folder` text,
  `archived_at` text,
  `client_id` text,
  `auto_tags` text,
  `removed_tags` text,
  `conversion_loss` text,
  `conversion_state` text,
  `source_chars` integer,
  `text_chars` integer,
  `private_context` integer DEFAULT false,
  `surface` text,
  `source_app` text,
  `sender_address` text,
  `captured_at` text
);
CREATE TABLE `quote_of_day` (
  `day_key` text PRIMARY KEY NOT NULL,
  `quote_id` integer NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `quotes` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `text` text NOT NULL,
  `author` text NOT NULL,
  `context` text,
  `tags` text NOT NULL DEFAULT '[]',
  `is_user_added` integer NOT NULL DEFAULT false,
  `favorite` integer NOT NULL DEFAULT false,
  `language` text NOT NULL DEFAULT 'en',
  `hidden` integer NOT NULL DEFAULT false,
  `source` text,
  `rotation` text NOT NULL DEFAULT 'daily',
  `created_at` text NOT NULL
);
CREATE TABLE `reader_highlights` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `highlight_key` text NOT NULL,
  `source_id` integer NOT NULL,
  `block_path` text NOT NULL,
  `block_hash` text NOT NULL,
  `quote` text NOT NULL,
  `anchor_json` text NOT NULL,
  `color` text NOT NULL DEFAULT 'yellow',
  `note` text,
  `page` integer,
  `rects_json` text,
  `status` text NOT NULL DEFAULT 'ok',
  `author_id` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text,
  `merged_into` text
);
INSERT INTO reader_highlights VALUES(1,'rh-2353-1',1,'p1.b0','hash-2353-1','distributed practice','{"page":1,"rects":[]}','yellow',NULL,1,'[]','ok','local','2026-12-05T06:00:00.000Z','2026-12-05T06:00:00.000Z',NULL,NULL);
CREATE TABLE `reading_book_chapters` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `ordinal` integer NOT NULL,
  `spine_id` text NOT NULL,
  `title` text NOT NULL,
  `markdown` text NOT NULL,
  `sections` text,
  `depth` integer,
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO reading_book_chapters VALUES(1,2,0,'ch1','المُقَدِّمَة',replace('# المُقَدِّمَة\n\nالتَّكرارُ المُتَباعِد.','\n',char(10)),NULL,0);
CREATE TABLE `reading_book_pages` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `ordinal` integer NOT NULL,
  `href` text NOT NULL,
  `media_type` text NOT NULL,
  `byte_length` integer NOT NULL,
  `data_base64` text NOT NULL,
  `text_layer` text,
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO reading_book_pages VALUES(1,2,0,'page-1.png','image/png',68,'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','التَّكرارُ المُتَباعِد');
CREATE TABLE `reading_bookmarks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `bookmark_key` text NOT NULL,
  `document_id` integer NOT NULL,
  `page` integer NOT NULL,
  `fraction` real NOT NULL DEFAULT 0,
  `label` text,
  `author_id` text NOT NULL,
  `created_at` text NOT NULL,
  `deleted_at` text
);
INSERT INTO reading_bookmarks VALUES(1,'bm-2353-1',1,2,0.34999999999999997779,'where the comparison starts','local','2026-12-05T06:00:00.000Z',NULL);
CREATE TABLE `reading_books` (
  `source_id` integer PRIMARY KEY NOT NULL,
  `direction` text,
  `imported_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO reading_books VALUES(2,NULL,'2026-12-05T06:00:00.000Z','2026-12-05T06:00:00.000Z');
CREATE TABLE `reading_positions` (
  `source_id` integer PRIMARY KEY NOT NULL,
  `ordinal` integer NOT NULL DEFAULT 0,
  `char_offset` integer NOT NULL DEFAULT 0,
  `percent` real NOT NULL DEFAULT 0,
  `device` text,
  `updated_at` text NOT NULL, "document_id" INTEGER, "actor_id" TEXT, "page" INTEGER, "fraction" REAL DEFAULT 0, "page_count" INTEGER, "mode" TEXT DEFAULT 'scroll',
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO reading_positions VALUES(1,1,1180,41.999999999999999998,'fixture','2026-12-05T06:00:00.000Z',NULL,NULL,NULL,0.0,NULL,'scroll');
CREATE TABLE `reading_doc_positions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `document_id` integer NOT NULL,
  `actor_id` text NOT NULL,
  `page` integer NOT NULL,
  `fraction` real NOT NULL DEFAULT 0,
  `page_count` integer,
  `mode` text NOT NULL DEFAULT 'scroll',
  `updated_at` text NOT NULL
);
INSERT INTO reading_doc_positions VALUES(1,1,'local',2,0.34999999999999997779,2,'scroll','2026-12-05T06:00:00.000Z');
CREATE TABLE `reading_prefs` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `settings` text NOT NULL DEFAULT '{}',
  `updated_at` text NOT NULL
);
CREATE TABLE `recertification_runs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer,
  `started_by` text NOT NULL,
  `started_at` integer NOT NULL,
  `finished_at` integer,
  `counts_json` text NOT NULL,
  `state` text NOT NULL DEFAULT 'running',
  `cursor_certificate_id` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `regrade_requests` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `submission_id` integer NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `state` text NOT NULL DEFAULT 'open',
  `created_at` integer NOT NULL,
  FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE cascade
);
CREATE TABLE `related_hidden` (
  `workspace_id` text NOT NULL,
  `user_id` text NOT NULL,
  `page_id` text NOT NULL,
  `other_id` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`user_id`, `page_id`, `other_id`)
);
CREATE TABLE `reminder_catchup_acks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `reminder_key` text NOT NULL,
  `due_at` text NOT NULL,
  `acknowledged_at` text NOT NULL
);
CREATE TABLE `reminder_clicks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `reminder_log_id` integer,
  `kind` text,
  `action_url` text,
  `clicked_at` text NOT NULL,
  FOREIGN KEY (`reminder_log_id`) REFERENCES `reminder_log`(`id`)
);
CREATE TABLE `reminder_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `action_url` text,
  `sent_at` text NOT NULL
);
CREATE TABLE `review_approvals` (
  `id` text PRIMARY KEY NOT NULL,
  `rule_id` text NOT NULL,
  `page_id` text NOT NULL,
  `version_hash` text NOT NULL,
  `reviewer_id` text NOT NULL,
  `decision` text NOT NULL,
  `comment` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`rule_id`) REFERENCES `review_rules`(`id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `review_duels` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `player1_alias` text NOT NULL,
  `player2_alias` text NOT NULL,
  `winner_alias` text,
  `player1_score` integer NOT NULL DEFAULT 0,
  `player2_score` integer NOT NULL DEFAULT 0,
  `completed_at` text NOT NULL
);
CREATE TABLE `review_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `target_kind` text NOT NULL,
  `target_id` text NOT NULL,
  `page_id` text NOT NULL,
  `assignee_id` text NOT NULL,
  `assigner_id` text NOT NULL,
  `due_at` integer,
  `state` text NOT NULL,
  `decline_reason` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `review_rules` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `required_approvals` integer NOT NULL,
  `reviewer_ids` text NOT NULL,
  `self_approval` integer NOT NULL DEFAULT 0,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `review_votes` (
  `review_id` text NOT NULL,
  `user_id` text NOT NULL,
  `vote` text NOT NULL,
  `comment` text,
  `voted_at` integer,
  `snoozed_until` integer,
  PRIMARY KEY (`review_id`, `user_id`)
);
CREATE TABLE `revlog` (
  `id` integer PRIMARY KEY NOT NULL,
  `card_id` integer NOT NULL,
  `rating` integer NOT NULL,
  `state` integer NOT NULL,
  `elapsed_days` integer NOT NULL,
  `scheduled_days` integer NOT NULL,
  `time_ms` integer NOT NULL,
  `confidence` integer NOT NULL DEFAULT 1,
  `retrievability` real,
  `reviewed_at` text NOT NULL,
  `zone_offset_minutes` integer
);
CREATE TABLE `revlog_undos` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `revlog_id` integer NOT NULL,
  `card_id` integer NOT NULL,
  `undone_at` text NOT NULL
);
CREATE TABLE `rif_audits` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `deck_id` integer,
  `window_days` integer NOT NULL,
  `scanned` integer NOT NULL,
  `clustered` integer NOT NULL,
  `at_risk` integer NOT NULL,
  `watch` integer NOT NULL,
  `mean_risk` real NOT NULL,
  `top` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL
);
CREATE TABLE `rif_dismissals` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `card_id` integer NOT NULL,
  `reason` text,
  `active` integer NOT NULL DEFAULT true,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `room_code_attempts` (
  `id` text PRIMARY KEY NOT NULL,
  `actor` text NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `room_codes` (
  `code` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `created_at` integer NOT NULL,
  `released_at` integer
);
CREATE TABLE `routine_steps` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `routine_id` integer NOT NULL,
  `name` text NOT NULL,
  `minutes` integer NOT NULL DEFAULT 5,
  `order` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON DELETE cascade
);
CREATE TABLE `routines` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `rubrics` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `assignment_id` integer NOT NULL,
  `criteria` text NOT NULL DEFAULT '[]',
  `total_points` integer NOT NULL DEFAULT 0,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `safeguarding_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `reporter` text NOT NULL,
  `accounts` text NOT NULL DEFAULT '[]',
  `include_text` integer NOT NULL DEFAULT false,
  `filed_at` integer NOT NULL,
  `reviewer` text,
  `retention_until` integer NOT NULL,
  `resolved_at` integer,
  `resolution` text
);
CREATE TABLE `saved_exam_plans` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `exam_id` integer NOT NULL,
  `computed_at` text NOT NULL,
  `assumptions_json` text NOT NULL,
  `accepted_at` text
);
CREATE TABLE `saved_searches` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `name_key` text NOT NULL,
  `query` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text,
  `scope` text NOT NULL DEFAULT 'all'
);
CREATE TABLE `saved_selections` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `query` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `scene_prefs` (
  `scene_id` text PRIMARY KEY NOT NULL,
  `hidden` integer NOT NULL DEFAULT false,
  `updated_at` text NOT NULL
);
CREATE TABLE `scene_slots` (
  `slot` text PRIMARY KEY NOT NULL,
  `scene_id` text,
  `start_minute` integer NOT NULL DEFAULT 360,
  `updated_at` text NOT NULL
);
CREATE TABLE `scenes` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `document` text NOT NULL,
  `built_in` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text,
  `sort_order` integer NOT NULL DEFAULT 0,
  `last_used_at` text
);
CREATE TABLE `schema_migrations` (
  `id` integer PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `applied_at` text NOT NULL
);
INSERT INTO schema_migrations VALUES(1,'baseline','2026-12-05T06:15:56.967Z');
INSERT INTO schema_migrations VALUES(2,'curriculum-v2','2026-12-05T06:15:56.968Z');
INSERT INTO schema_migrations VALUES(3,'fts-search','2026-12-05T06:15:56.972Z');
INSERT INTO schema_migrations VALUES(4,'fsrs-and-undo','2026-12-05T06:15:56.973Z');
INSERT INTO schema_migrations VALUES(5,'sync-and-onboarding','2026-12-05T06:15:56.973Z');
INSERT INTO schema_migrations VALUES(6,'sq3r-reading','2026-12-05T06:15:56.973Z');
INSERT INTO schema_migrations VALUES(7,'max-focus','2026-12-05T06:15:56.974Z');
INSERT INTO schema_migrations VALUES(8,'reminders','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(9,'visual-learning','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(10,'social','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(11,'online','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(12,'audio-voice','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(13,'power-tools','2026-12-05T06:15:56.975Z');
INSERT INTO schema_migrations VALUES(14,'knowledge-graph','2026-12-05T06:15:56.976Z');
INSERT INTO schema_migrations VALUES(15,'guilds-seasons','2026-12-05T06:15:56.976Z');
INSERT INTO schema_migrations VALUES(16,'forest-world-economy','2026-12-05T06:15:56.977Z');
INSERT INTO schema_migrations VALUES(17,'companion-decor','2026-12-05T06:15:56.978Z');
INSERT INTO schema_migrations VALUES(18,'fts-omni','2026-12-05T06:15:56.985Z');
INSERT INTO schema_migrations VALUES(19,'embeddings-omni','2026-12-05T06:15:56.986Z');
INSERT INTO schema_migrations VALUES(20,'push-subscriptions','2026-12-05T06:15:56.986Z');
INSERT INTO schema_migrations VALUES(21,'sync-devices','2026-12-05T06:15:56.986Z');
INSERT INTO schema_migrations VALUES(22,'goal-if-then','2026-12-05T06:15:56.986Z');
INSERT INTO schema_migrations VALUES(23,'deck-delayed-feedback','2026-12-05T06:15:56.986Z');
INSERT INTO schema_migrations VALUES(24,'ultimate-cognitive-expansion','2026-12-05T06:15:56.987Z');
INSERT INTO schema_migrations VALUES(25,'cognitive-upsert-keys','2026-12-05T06:15:56.987Z');
INSERT INTO schema_migrations VALUES(26,'exposure-events','2026-12-05T06:15:56.987Z');
INSERT INTO schema_migrations VALUES(27,'haptics-setting','2026-12-05T06:15:56.987Z');
INSERT INTO schema_migrations VALUES(28,'notification-center','2026-12-05T06:15:56.988Z');
INSERT INTO schema_migrations VALUES(29,'prototype-exemplar','2026-12-05T06:15:56.988Z');
INSERT INTO schema_migrations VALUES(30,'learner-profile','2026-12-05T06:15:56.988Z');
INSERT INTO schema_migrations VALUES(31,'sp-tasks','2026-12-05T06:15:56.989Z');
INSERT INTO schema_migrations VALUES(32,'sp-views','2026-12-05T06:15:56.989Z');
INSERT INTO schema_migrations VALUES(33,'max-focus-sessions','2026-12-05T06:15:56.990Z');
INSERT INTO schema_migrations VALUES(34,'sp-task-columns','2026-12-05T06:15:56.990Z');
INSERT INTO schema_migrations VALUES(35,'task-fts','2026-12-05T06:15:56.992Z');
INSERT INTO schema_migrations VALUES(36,'arena-session-modifier','2026-12-05T06:15:56.992Z');
INSERT INTO schema_migrations VALUES(37,'arena-session-drill-of','2026-12-05T06:15:56.992Z');
INSERT INTO schema_migrations VALUES(38,'share-channel-invites','2026-12-05T06:15:56.992Z');
INSERT INTO schema_migrations VALUES(39,'share-channel-subscription-invite-token','2026-12-05T06:15:56.992Z');
INSERT INTO schema_migrations VALUES(40,'notes-import','2026-12-05T06:15:56.993Z');
INSERT INTO schema_migrations VALUES(41,'designs','2026-12-05T06:15:56.993Z');
INSERT INTO schema_migrations VALUES(42,'plans-usage','2026-12-05T06:15:56.994Z');
INSERT INTO schema_migrations VALUES(43,'plan-lifecycle','2026-12-05T06:15:56.995Z');
INSERT INTO schema_migrations VALUES(44,'pages-workspaces','2026-12-05T06:15:56.995Z');
INSERT INTO schema_migrations VALUES(45,'scenes','2026-12-05T06:15:56.995Z');
INSERT INTO schema_migrations VALUES(46,'focus-sessions','2026-12-05T06:15:56.996Z');
INSERT INTO schema_migrations VALUES(47,'databases','2026-12-05T06:15:56.996Z');
INSERT INTO schema_migrations VALUES(48,'workspace-admin','2026-12-05T06:15:56.997Z');
INSERT INTO schema_migrations VALUES(49,'forms','2026-12-05T06:15:56.998Z');
INSERT INTO schema_migrations VALUES(50,'forms-owner-tools','2026-12-05T06:15:56.998Z');
INSERT INTO schema_migrations VALUES(51,'forms-upload-blobs','2026-12-05T06:15:56.998Z');
INSERT INTO schema_migrations VALUES(52,'session-notes','2026-12-05T06:15:56.999Z');
INSERT INTO schema_migrations VALUES(53,'session-history','2026-12-05T06:15:56.999Z');
INSERT INTO schema_migrations VALUES(54,'habit-plans','2026-12-05T06:15:56.999Z');
INSERT INTO schema_migrations VALUES(55,'database-import-audit','2026-12-05T06:15:57.000Z');
INSERT INTO schema_migrations VALUES(56,'blocks','2026-12-05T06:15:57.000Z');
INSERT INTO schema_migrations VALUES(57,'capture-triage','2026-12-05T06:15:57.000Z');
INSERT INTO schema_migrations VALUES(58,'habit-session-link','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(59,'database-import-mappings','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(60,'page-history','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(61,'link-fragments','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(62,'note-system','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(63,'vault-files-canvases','2026-12-05T06:15:57.001Z');
INSERT INTO schema_migrations VALUES(70,'comments','2026-12-05T06:15:57.002Z');
INSERT INTO schema_migrations VALUES(71,'page-suggestions','2026-12-05T06:15:57.002Z');
INSERT INTO schema_migrations VALUES(72,'access-requests','2026-12-05T06:15:57.002Z');
INSERT INTO schema_migrations VALUES(73,'page-guests','2026-12-05T06:15:57.002Z');
INSERT INTO schema_migrations VALUES(74,'link-index','2026-12-05T06:15:57.002Z');
INSERT INTO schema_migrations VALUES(75,'page-permission-settings','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(76,'review-target','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(77,'calm-sky','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(78,'tree-tint','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(79,'notification-snoozes','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(80,'streak-pauses','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(81,'calendar-feeds','2026-12-05T06:15:57.003Z');
INSERT INTO schema_migrations VALUES(82,'sync-merge-reports','2026-12-05T06:15:57.004Z');
INSERT INTO schema_migrations VALUES(83,'sync-merge-conflicts','2026-12-05T06:15:57.006Z');
INSERT INTO schema_migrations VALUES(84,'page-learning-plans','2026-12-05T06:15:57.006Z');
INSERT INTO schema_migrations VALUES(85,'page-learning-plan-items','2026-12-05T06:15:57.006Z');
INSERT INTO schema_migrations VALUES(86,'page-slugs','2026-12-05T06:15:57.006Z');
INSERT INTO schema_migrations VALUES(87,'page-audit-log','2026-12-05T06:15:57.007Z');
INSERT INTO schema_migrations VALUES(88,'user-sessions','2026-12-05T06:15:57.007Z');
INSERT INTO schema_migrations VALUES(89,'file-scan-states','2026-12-05T06:15:57.007Z');
INSERT INTO schema_migrations VALUES(90,'step-up','2026-12-05T06:15:57.007Z');
INSERT INTO schema_migrations VALUES(91,'session-workspace','2026-12-05T06:15:57.008Z');
INSERT INTO schema_migrations VALUES(92,'session-regions','2026-12-05T06:15:57.008Z');
INSERT INTO schema_migrations VALUES(93,'vault-health-marks','2026-12-05T06:15:57.008Z');
INSERT INTO schema_migrations VALUES(94,'deck-options','2026-12-05T06:15:57.008Z');
INSERT INTO schema_migrations VALUES(95,'workspace-region','2026-12-05T06:15:57.008Z');
INSERT INTO schema_migrations VALUES(96,'page-workspace-region','2026-12-05T06:15:57.009Z');
INSERT INTO schema_migrations VALUES(98,'page-link-annotations','2026-12-05T06:15:57.009Z');
INSERT INTO schema_migrations VALUES(99,'backup-schedules','2026-12-05T06:15:57.009Z');
INSERT INTO schema_migrations VALUES(100,'automations','2026-12-05T06:15:57.009Z');
INSERT INTO schema_migrations VALUES(101,'webhooks','2026-12-05T06:15:57.010Z');
INSERT INTO schema_migrations VALUES(102,'api-keys','2026-12-05T06:15:57.010Z');
INSERT INTO schema_migrations VALUES(103,'automation-health','2026-12-05T06:15:57.010Z');
INSERT INTO schema_migrations VALUES(104,'automation-date-fires','2026-12-05T06:15:57.010Z');
INSERT INTO schema_migrations VALUES(105,'automation-messages','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(106,'export-bundles','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(107,'export-schedules','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(108,'export-schedule-runs','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(109,'page-width','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(112,'course-dependencies','2026-12-05T06:15:57.011Z');
INSERT INTO schema_migrations VALUES(113,'guild-invites','2026-12-05T06:15:57.012Z');
INSERT INTO schema_migrations VALUES(114,'study-buddies','2026-12-05T06:15:57.012Z');
INSERT INTO schema_migrations VALUES(115,'guild-mutes','2026-12-05T06:15:57.012Z');
INSERT INTO schema_migrations VALUES(116,'shared-decks','2026-12-05T06:15:57.012Z');
INSERT INTO schema_migrations VALUES(117,'tutor-availability','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(118,'quote-language-hidden','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(119,'agenda-skips','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(124,'focus-pin-attempts','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(130,'spatial-attempts','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(131,'dual-coding-sketches','2026-12-05T06:15:57.013Z');
INSERT INTO schema_migrations VALUES(136,'template-builder','2026-12-05T06:15:57.014Z');
INSERT INTO schema_migrations VALUES(142,'safeguarding','2026-12-05T06:15:57.014Z');
INSERT INTO schema_migrations VALUES(143,'tutor-sessions','2026-12-05T06:15:57.014Z');
INSERT INTO schema_migrations VALUES(144,'group-reports','2026-12-05T06:15:57.014Z');
INSERT INTO schema_migrations VALUES(145,'tutor-requests','2026-12-05T06:15:57.015Z');
INSERT INTO schema_migrations VALUES(146,'moderation-log','2026-12-05T06:15:57.015Z');
INSERT INTO schema_migrations VALUES(147,'enforcement','2026-12-05T06:15:57.015Z');
INSERT INTO schema_migrations VALUES(148,'social-limits','2026-12-05T06:15:57.015Z');
INSERT INTO schema_migrations VALUES(149,'copyright','2026-12-05T06:15:57.016Z');
INSERT INTO schema_migrations VALUES(150,'community-items','2026-12-05T06:15:57.016Z');
INSERT INTO schema_migrations VALUES(151,'community-copies','2026-12-05T06:15:57.016Z');
INSERT INTO schema_migrations VALUES(152,'community-reports','2026-12-05T06:15:57.016Z');
INSERT INTO schema_migrations VALUES(153,'group-messages','2026-12-05T06:15:57.016Z');
INSERT INTO schema_migrations VALUES(154,'presence-and-room-codes','2026-12-05T06:15:57.017Z');
INSERT INTO schema_migrations VALUES(155,'subject-reports','2026-12-05T06:15:57.017Z');
INSERT INTO schema_migrations VALUES(156,'guild-leaving','2026-12-05T06:15:57.017Z');
INSERT INTO schema_migrations VALUES(157,'course-enrolment','2026-12-05T06:15:57.017Z');
INSERT INTO schema_migrations VALUES(158,'index-resolution','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(159,'single-key-shortcuts','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(160,'page-templates','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(161,'new-page-settings','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(162,'synthesis-dismissals','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(163,'index-version','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(164,'index-quarantine','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(166,'course-assignments','2026-12-05T06:15:57.018Z');
INSERT INTO schema_migrations VALUES(167,'course-submissions','2026-12-05T06:15:57.019Z');
INSERT INTO schema_migrations VALUES(168,'course-late-policy-and-versions','2026-12-05T06:15:57.019Z');
INSERT INTO schema_migrations VALUES(169,'course-grading','2026-12-05T06:15:57.019Z');
INSERT INTO schema_migrations VALUES(170,'course-mark-scales','2026-12-05T06:15:57.020Z');
INSERT INTO schema_migrations VALUES(171,'course-moderation','2026-12-05T06:15:57.020Z');
INSERT INTO schema_migrations VALUES(172,'course-pass-threshold','2026-12-05T06:15:57.020Z');
INSERT INTO schema_migrations VALUES(173,'mark-corrections','2026-12-05T06:15:57.020Z');
INSERT INTO schema_migrations VALUES(174,'course-gradebook','2026-12-05T06:15:57.020Z');
INSERT INTO schema_migrations VALUES(175,'assignment-extensions','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(176,'accommodation-reviews','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(177,'course-lifecycle','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(178,'track-course-skips','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(179,'course-access-notices','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(186,'study-days','2026-12-05T06:15:57.021Z');
INSERT INTO schema_migrations VALUES(187,'owner-auth','2026-12-05T06:15:57.022Z');
INSERT INTO schema_migrations VALUES(193,'graph-presets','2026-12-05T06:15:57.022Z');
INSERT INTO schema_migrations VALUES(194,'link-events','2026-12-05T06:15:57.023Z');
INSERT INTO schema_migrations VALUES(195,'canvas-views','2026-12-05T06:15:57.023Z');
INSERT INTO schema_migrations VALUES(196,'tags-registry','2026-12-05T06:15:57.024Z');
INSERT INTO schema_migrations VALUES(197,'bookmarks','2026-12-05T06:15:57.024Z');
INSERT INTO schema_migrations VALUES(198,'collections','2026-12-05T06:15:57.024Z');
INSERT INTO schema_migrations VALUES(199,'exam-profiles','2026-12-05T06:15:57.025Z');
INSERT INTO schema_migrations VALUES(200,'exam-dates','2026-12-05T06:15:57.025Z');
INSERT INTO schema_migrations VALUES(201,'academic-calendars','2026-12-05T06:15:57.026Z');
INSERT INTO schema_migrations VALUES(202,'exam-packs','2026-12-05T06:15:57.026Z');
INSERT INTO schema_migrations VALUES(203,'page-relations','2026-12-05T06:15:57.026Z');
INSERT INTO schema_migrations VALUES(204,'page-workflow','2026-12-05T06:15:57.026Z');
INSERT INTO schema_migrations VALUES(205,'design-marketplace','2026-12-05T06:15:57.026Z');
INSERT INTO schema_migrations VALUES(207,'page-designer-layout','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(211,'course-announcements','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(212,'completion-audits','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(213,'learner-record-notices','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(214,'course-exam-settings','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(215,'certificate-lifecycle','2026-12-05T06:15:57.027Z');
INSERT INTO schema_migrations VALUES(216,'recertification-runs','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(217,'sync-status','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(218,'deletion-log','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(219,'trusted-peers','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(223,'automation-rule-template','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(224,'automation-run-kind','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(229,'saved-searches','2026-12-05T06:15:57.028Z');
INSERT INTO schema_migrations VALUES(230,'capture-rules','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(241,'paired-devices','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(259,'journal-reflections','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(260,'journal-ai-consent','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(261,'quote-source-rotation','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(265,'analogy-apprenticeship-progress','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(271,'exam-grading-lifecycle','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(272,'srl-sessions','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(277,'database-auto-number','2026-12-05T06:15:57.029Z');
INSERT INTO schema_migrations VALUES(283,'page-template-versions','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(284,'nav-pins','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(285,'page-template-applications','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(289,'mention-ignores','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(290,'link-stats-cache','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(295,'widget-presets','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(296,'library-reports','2026-12-05T06:15:57.030Z');
INSERT INTO schema_migrations VALUES(297,'library-actions','2026-12-05T06:15:57.031Z');
INSERT INTO schema_migrations VALUES(298,'template-packs','2026-12-05T06:15:57.031Z');
INSERT INTO schema_migrations VALUES(301,'focus-blocklist','2026-12-05T06:15:57.031Z');
INSERT INTO schema_migrations VALUES(302,'focus-blocklist-hits','2026-12-05T06:15:57.031Z');
INSERT INTO schema_migrations VALUES(303,'scene-order','2026-12-05T06:15:57.031Z');
INSERT INTO schema_migrations VALUES(304,'scene-slots','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(305,'mixer-presets','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(306,'focus-navigation-decisions','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(307,'history-retention','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(313,'vault-key-records','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(314,'vault-security-settings','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(315,'vault-shred-log','2026-12-05T06:15:57.032Z');
INSERT INTO schema_migrations VALUES(319,'plan-change-requests','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(320,'member-deactivation','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(325,'study-sessions','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(326,'study-session-edits','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(327,'capture-auto-tag-patterns','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(328,'quick-captures-auto-tags','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(329,'one-time-secrets','2026-12-05T06:15:57.033Z');
INSERT INTO schema_migrations VALUES(330,'scene-slot-boundaries','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(332,'journal-privacy','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(333,'tutor-practice-sessions','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(334,'weakness-snapshots','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(337,'practice-studio-sessions','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(338,'practice-studio-attempts','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(343,'tutor-attendance','2026-12-05T06:15:57.034Z');
INSERT INTO schema_migrations VALUES(344,'tutor-request-counters','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(345,'tutor-weekly-caps','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(346,'tutor-lifecycle','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(347,'tutor-blocks','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(349,'course-imports','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(350,'planned-blocks','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(351,'exam-plan-accepts','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(352,'saved-exam-plans','2026-12-05T06:15:57.035Z');
INSERT INTO schema_migrations VALUES(353,'study-capacity','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(354,'prep-plan-versions','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(355,'scene-prefs','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(361,'idea-link-integrity','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(362,'ideas-project-index','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(363,'quote-of-day','2026-12-05T06:15:57.036Z');
INSERT INTO schema_migrations VALUES(367,'exam-corpus','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(368,'exam-profile-version-corpus','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(369,'exam-passages','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(370,'exam-profile-version-passages','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(371,'exam-blueprints','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(372,'exam-attribution','2026-12-05T06:15:57.037Z');
INSERT INTO schema_migrations VALUES(379,'capture-client-id','2026-12-05T06:15:57.038Z');
INSERT INTO schema_migrations VALUES(385,'ink-pages','2026-12-05T06:15:57.038Z');
INSERT INTO schema_migrations VALUES(386,'ink-presets','2026-12-05T06:15:57.038Z');
INSERT INTO schema_migrations VALUES(387,'reader-highlights','2026-12-05T06:15:57.038Z');
INSERT INTO schema_migrations VALUES(388,'reading-positions','2026-12-05T06:15:57.058Z');
INSERT INTO schema_migrations VALUES(389,'reading-bookmarks','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(390,'pdf-pages','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(391,'presence-sessions','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(392,'collab-ops','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(393,'collab-seeds','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(394,'collab-flags','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(395,'comment-inbox','2026-12-05T06:15:57.059Z');
INSERT INTO schema_migrations VALUES(396,'comment-moderation','2026-12-05T06:15:57.060Z');
INSERT INTO schema_migrations VALUES(397,'sites','2026-12-05T06:15:57.060Z');
INSERT INTO schema_migrations VALUES(398,'site-databases','2026-12-05T06:15:57.060Z');
INSERT INTO schema_migrations VALUES(399,'site-assets','2026-12-05T06:15:57.060Z');
INSERT INTO schema_migrations VALUES(400,'inbound-endpoints','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(409,'platform-intake-log','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(410,'import-manifests','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(411,'pdf-outline','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(412,'pdf-reading-order','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(421,'discovered-peers','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(422,'peer-identity','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(423,'sync-sessions','2026-12-05T06:15:57.061Z');
INSERT INTO schema_migrations VALUES(424,'sync-events','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(425,'sync-listener-cursors','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(426,'sync-conflicts','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(427,'publish-to-web','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(428,'calendar-feed-tokens','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(429,'deck-pause','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(430,'vacation-mode','2026-12-05T06:15:57.062Z');
INSERT INTO schema_migrations VALUES(431,'workspace-member-actor','2026-12-05T06:15:57.063Z');
INSERT INTO schema_migrations VALUES(433,'invite-states-and-counters','2026-12-05T06:15:57.063Z');
INSERT INTO schema_migrations VALUES(434,'principal-states-and-limits','2026-12-05T06:15:57.064Z');
INSERT INTO schema_migrations VALUES(435,'page-ownership','2026-12-05T06:15:57.064Z');
INSERT INTO schema_migrations VALUES(441,'course-pass-marks','2026-12-05T06:15:57.064Z');
INSERT INTO schema_migrations VALUES(442,'course-teachers','2026-12-05T06:15:57.064Z');
INSERT INTO schema_migrations VALUES(443,'question-bank-versions','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(444,'authoring-log','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(449,'card-note','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(450,'card-replace-undo','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(451,'deck-daily-goal','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(452,'card-content-versions','2026-12-05T06:15:57.065Z');
INSERT INTO schema_migrations VALUES(453,'saved-selections','2026-12-05T06:15:57.066Z');
INSERT INTO schema_migrations VALUES(454,'deck-color','2026-12-05T06:15:57.066Z');
INSERT INTO schema_migrations VALUES(455,'tutor-stop-notices','2026-12-05T06:15:57.067Z');
INSERT INTO schema_migrations VALUES(456,'deck-presets','2026-12-05T06:15:57.067Z');
INSERT INTO schema_migrations VALUES(457,'tutor-session-ratings','2026-12-05T06:15:57.067Z');
INSERT INTO schema_migrations VALUES(465,'form-opening-schedule','2026-12-05T06:15:57.067Z');
INSERT INTO schema_migrations VALUES(466,'site-page-languages','2026-12-05T06:15:57.068Z');
INSERT INTO schema_migrations VALUES(467,'site-languages','2026-12-05T06:15:57.068Z');
INSERT INTO schema_migrations VALUES(468,'form-embeds','2026-12-05T06:15:57.068Z');
INSERT INTO schema_migrations VALUES(469,'embed-single-question','2026-12-05T06:15:57.068Z');
INSERT INTO schema_migrations VALUES(473,'review-requests','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(477,'digest-settings','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(478,'grant-expiry','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(479,'page-unread','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(480,'peer-reviews','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(481,'page-turn-ins','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(482,'workspace-presence','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(483,'block-direction','2026-12-05T06:15:57.069Z');
INSERT INTO schema_migrations VALUES(486,'revlog-zone','2026-12-05T06:15:57.070Z');
INSERT INTO schema_migrations VALUES(488,'manifest-update-notes','2026-12-05T06:15:57.070Z');
INSERT INTO schema_migrations VALUES(490,'peer-sync-mode','2026-12-05T06:15:57.070Z');
INSERT INTO schema_migrations VALUES(491,'audit-chain','2026-12-05T06:15:57.071Z');
INSERT INTO schema_migrations VALUES(492,'access-grants','2026-12-05T06:15:57.072Z');
INSERT INTO schema_migrations VALUES(493,'one-response-per','2026-12-05T06:15:57.072Z');
INSERT INTO schema_migrations VALUES(494,'form-attempts','2026-12-05T06:15:57.072Z');
INSERT INTO schema_migrations VALUES(495,'access-revision','2026-12-05T06:15:57.072Z');
INSERT INTO schema_migrations VALUES(501,'card-reports','2026-12-05T06:15:57.073Z');
INSERT INTO schema_migrations VALUES(503,'lesson-progress-learner','2026-12-05T06:15:57.073Z');
INSERT INTO schema_migrations VALUES(504,'marketplace-moderators','2026-12-05T06:15:57.073Z');
INSERT INTO schema_migrations VALUES(506,'search-index','2026-12-05T06:15:57.073Z');
INSERT INTO schema_migrations VALUES(507,'saved-search-scope','2026-12-05T06:15:57.074Z');
INSERT INTO schema_migrations VALUES(508,'pages-no-copy','2026-12-05T06:15:57.074Z');
INSERT INTO schema_migrations VALUES(509,'vault-shred-log-vault','2026-12-05T06:15:57.074Z');
INSERT INTO schema_migrations VALUES(510,'search-index-scope','2026-12-05T06:15:57.074Z');
INSERT INTO schema_migrations VALUES(511,'annotation-log','2026-12-05T06:15:57.074Z');
INSERT INTO schema_migrations VALUES(512,'highlight-trash','2026-12-05T06:15:57.075Z');
INSERT INTO schema_migrations VALUES(513,'highlight-shown-snooze','2026-12-05T06:15:57.076Z');
INSERT INTO schema_migrations VALUES(514,'source-position-word','2026-12-05T06:15:57.077Z');
INSERT INTO schema_migrations VALUES(515,'page-grants-and-members','2026-12-05T06:15:57.077Z');
INSERT INTO schema_migrations VALUES(516,'planned-block-zone','2026-12-05T06:15:57.078Z');
INSERT INTO schema_migrations VALUES(517,'share-links','2026-12-05T06:15:57.078Z');
INSERT INTO schema_migrations VALUES(518,'deck-exportable','2026-12-05T06:15:57.078Z');
INSERT INTO schema_migrations VALUES(519,'site-nav-redirects','2026-12-05T06:15:57.078Z');
INSERT INTO schema_migrations VALUES(520,'site-search-not-found','2026-12-05T06:15:57.078Z');
INSERT INTO schema_migrations VALUES(523,'collab-sessions-and-routing','2026-12-05T06:15:57.079Z');
INSERT INTO schema_migrations VALUES(524,'capture-organize','2026-12-05T06:15:57.079Z');
INSERT INTO schema_migrations VALUES(525,'planner-day-store','2026-12-05T06:15:57.079Z');
INSERT INTO schema_migrations VALUES(526,'digest-runs','2026-12-05T06:15:57.079Z');
INSERT INTO schema_migrations VALUES(527,'review-approvals','2026-12-05T06:15:57.080Z');
INSERT INTO schema_migrations VALUES(528,'exam-attempt-diacritics-policy','2026-12-05T06:15:57.080Z');
INSERT INTO schema_migrations VALUES(529,'digest-deliveries','2026-12-05T06:15:57.080Z');
INSERT INTO schema_migrations VALUES(530,'reading-doc-positions','2026-12-05T06:15:57.080Z');
INSERT INTO schema_migrations VALUES(531,'deck-settings-undos','2026-12-05T06:15:57.081Z');
INSERT INTO schema_migrations VALUES(532,'reading-book-pages','2026-12-05T06:15:57.081Z');
INSERT INTO schema_migrations VALUES(533,'deck-preset-identity','2026-12-05T06:15:57.081Z');
INSERT INTO schema_migrations VALUES(534,'page-footer-header-date','2026-12-05T06:15:57.081Z');
INSERT INTO schema_migrations VALUES(535,'feature-flags','2026-12-05T06:15:57.081Z');
INSERT INTO schema_migrations VALUES(542,'certificate-learner-key','2026-12-05T06:15:57.082Z');
INSERT INTO schema_migrations VALUES(543,'session-notes-followups','2026-12-05T06:15:57.082Z');
INSERT INTO schema_migrations VALUES(544,'form-prefill','2026-12-05T06:15:57.082Z');
INSERT INTO schema_migrations VALUES(545,'member-end-date','2026-12-05T06:15:57.082Z');
INSERT INTO schema_migrations VALUES(547,'deck-weekly-pattern','2026-12-05T06:15:57.082Z');
INSERT INTO schema_migrations VALUES(548,'channel-close','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(549,'channel-source-deck','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(550,'channel-audience','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(551,'deck-change-log','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(552,'subscription-end','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(553,'plan-history','2026-12-05T06:15:57.083Z');
INSERT INTO schema_migrations VALUES(554,'terms','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(555,'invoices','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(561,'party-raids','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(562,'event-results','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(563,'group-link-previews','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(564,'course-share-links','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(565,'theme-collections','2026-12-05T06:15:57.084Z');
INSERT INTO schema_migrations VALUES(566,'reminder-catchup','2026-12-05T06:15:57.085Z');
INSERT INTO schema_migrations VALUES(606,'page-workspace-guest-sessions','2026-12-05T06:15:57.085Z');
INSERT INTO schema_migrations VALUES(607,'learner-study-state','2026-12-05T06:15:57.085Z');
INSERT INTO schema_migrations VALUES(608,'exam-workspace-scope','2026-12-05T06:15:57.085Z');
INSERT INTO schema_migrations VALUES(609,'invoice-settlements','2026-12-05T06:15:57.086Z');
INSERT INTO schema_migrations VALUES(610,'online-themes','2026-12-05T06:15:57.086Z');
INSERT INTO schema_migrations VALUES(611,'community-item-title-version','2026-12-05T06:15:57.086Z');
INSERT INTO schema_migrations VALUES(612,'marketplace-major-version','2026-12-05T06:15:57.087Z');
INSERT INTO schema_migrations VALUES(613,'collab-ops-actor','2026-12-05T06:15:57.087Z');
INSERT INTO schema_migrations VALUES(614,'capture-inputs-and-merge-log','2026-12-05T06:15:57.087Z');
INSERT INTO schema_migrations VALUES(615,'vault-shred-proof-chain','2026-12-05T06:15:57.087Z');
INSERT INTO schema_migrations VALUES(616,'workspace-vault-epoch','2026-12-05T06:15:57.088Z');
INSERT INTO schema_migrations VALUES(617,'session-away-seconds','2026-12-05T06:15:57.088Z');
INSERT INTO schema_migrations VALUES(618,'tax-exemption-claims','2026-12-05T06:15:57.088Z');
INSERT INTO schema_migrations VALUES(619,'capture-mail','2026-12-05T06:15:57.088Z');
INSERT INTO schema_migrations VALUES(620,'capture-conversion','2026-12-05T06:15:57.089Z');
INSERT INTO schema_migrations VALUES(621,'automation-run-drops','2026-12-05T06:15:57.089Z');
INSERT INTO schema_migrations VALUES(622,'vault-content-epoch','2026-12-05T06:15:57.090Z');
INSERT INTO schema_migrations VALUES(623,'exam-template-workspace','2026-12-05T06:15:57.091Z');
INSERT INTO schema_migrations VALUES(624,'exam-date-reminders','2026-12-05T06:15:57.091Z');
INSERT INTO schema_migrations VALUES(625,'exam-integrity-events','2026-12-05T06:15:57.092Z');
INSERT INTO schema_migrations VALUES(626,'exam-disputes','2026-12-05T06:15:57.092Z');
INSERT INTO schema_migrations VALUES(627,'exam-certificates','2026-12-05T06:15:57.093Z');
INSERT INTO schema_migrations VALUES(628,'focus-block-link','2026-12-05T06:15:57.093Z');
INSERT INTO schema_migrations VALUES(629,'capture-queue','2026-12-05T06:15:57.093Z');
INSERT INTO schema_migrations VALUES(631,'capture-mail-notified','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(632,'capture-attachments','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(640,'capture-private-context','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(641,'capture-provenance','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(642,'drop-api-tokens','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(661,'s6d-page-shell','2026-12-05T06:15:57.094Z');
INSERT INTO schema_migrations VALUES(662,'workspace-rules','2026-12-05T06:15:57.095Z');
INSERT INTO schema_migrations VALUES(663,'limit-warning-ledger','2026-12-05T06:15:57.095Z');
INSERT INTO schema_migrations VALUES(664,'invite-mail-events','2026-12-05T06:15:57.095Z');
INSERT INTO schema_migrations VALUES(665,'ink-search','2026-12-05T06:15:57.095Z');
INSERT INTO schema_migrations VALUES(666,'database-structure-lock','2026-12-05T06:15:57.095Z');
INSERT INTO schema_migrations VALUES(667,'course-authoring','2026-12-05T06:15:57.096Z');
INSERT INTO schema_migrations VALUES(668,'item-reports','2026-12-05T06:15:57.097Z');
INSERT INTO schema_migrations VALUES(669,'plan-shares','2026-12-05T06:15:57.097Z');
INSERT INTO schema_migrations VALUES(670,'onboarding-state','2026-12-05T06:15:57.098Z');
INSERT INTO schema_migrations VALUES(671,'database-property-conversions','2026-12-05T06:15:57.098Z');
INSERT INTO schema_migrations VALUES(672,'workspace-subscriptions','2026-12-05T06:15:57.098Z');
INSERT INTO schema_migrations VALUES(673,'ink-regions','2026-12-05T06:15:57.098Z');
INSERT INTO schema_migrations VALUES(674,'operator-actions','2026-12-05T06:15:57.098Z');
INSERT INTO schema_migrations VALUES(676,'capture-snapshot','2026-12-05T06:15:57.099Z');
INSERT INTO schema_migrations VALUES(683,'source-trash','2026-12-05T06:15:57.099Z');
INSERT INTO schema_migrations VALUES(684,'audio-pack-marketplace','2026-12-05T06:15:57.099Z');
INSERT INTO schema_migrations VALUES(685,'vault-at-rest-log','2026-12-05T06:15:57.099Z');
INSERT INTO schema_migrations VALUES(686,'plan-copies','2026-12-05T06:15:57.099Z');
INSERT INTO schema_migrations VALUES(687,'placement-results','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(689,'history-cap','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(690,'relation-edges','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(691,'external-link-checks','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(692,'home-prefs','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(693,'workspace-home-notes','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(694,'workspace-human-ids','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(696,'settings-sync-writes','2026-12-05T06:15:57.100Z');
INSERT INTO schema_migrations VALUES(701,'page-text-layers','2026-12-05T06:15:57.101Z');
INSERT INTO schema_migrations VALUES(702,'reading-chapter-sections','2026-12-05T06:15:57.101Z');
INSERT INTO schema_migrations VALUES(703,'reading-chapter-depth','2026-12-05T06:15:57.101Z');
INSERT INTO schema_migrations VALUES(705,'import-batches','2026-12-05T06:15:57.101Z');
INSERT INTO schema_migrations VALUES(710,'course-discussion','2026-12-05T06:15:57.105Z');
INSERT INTO schema_migrations VALUES(711,'page-aliases','2026-12-05T06:15:57.105Z');
INSERT INTO schema_migrations VALUES(712,'link-card-targets','2026-12-05T06:15:57.106Z');
INSERT INTO schema_migrations VALUES(713,'skill-subject-graph','2026-12-05T06:15:57.106Z');
CREATE TABLE `search_index_state` (
  `id` text PRIMARY KEY NOT NULL,
  `index_version` integer NOT NULL DEFAULT 1,
  `last_indexed_at` integer,
  `last_content_change_at` integer,
  `last_error` text
);
CREATE TABLE `seasonal_progress` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `season_id` text NOT NULL DEFAULT 'season-1',
  `season_xp` integer NOT NULL DEFAULT 0,
  `tier` integer NOT NULL DEFAULT 0,
  `claimed_rewards` text DEFAULT '[]',
  `updated_at` text NOT NULL
);
CREATE TABLE `seat_count_snapshots` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `count` integer NOT NULL,
  `breakdown` text NOT NULL DEFAULT '[]',
  `taken_at` text NOT NULL
);
CREATE TABLE `session_followups` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `tutor` text NOT NULL,
  `learner` text NOT NULL,
  `title` text NOT NULL,
  `due_at` integer,
  `link` text,
  `state` text NOT NULL DEFAULT 'proposed',
  `task_id` integer,
  `created_at` integer NOT NULL,
  `decided_at` integer
);
CREATE TABLE `session_notes` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `author` text NOT NULL,
  `body` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `session_region_challenges` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `reason` text NOT NULL,
  `from_region` text,
  `to_region` text NOT NULL,
  `state` text NOT NULL,
  `created_at` text NOT NULL,
  `resolved_at` text
);
CREATE TABLE `session_regions` (
  `session_id` text PRIMARY KEY NOT NULL,
  `region` text NOT NULL,
  `lat` real NOT NULL,
  `lon` real NOT NULL,
  `seen_at` text NOT NULL,
  `confirmed_at` text
);
CREATE TABLE `settings_sync_writes` (
  `account_id` text NOT NULL,
  `key` text NOT NULL,
  `value` text NOT NULL,
  `device` text NOT NULL,
  `at` integer NOT NULL,
  PRIMARY KEY (`account_id`, `key`)
);
CREATE TABLE `share_channel_host_subscribers` (
  `channel_id` text NOT NULL,
  `subscriber_id` text NOT NULL,
  `first_seen_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  PRIMARY KEY (`channel_id`, `subscriber_id`)
);
CREATE TABLE `share_channel_invites` (
  `channel_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `label` text NOT NULL DEFAULT '',
  `created_at` text NOT NULL,
  `revoked_at` text,
  PRIMARY KEY (`channel_id`, `token_hash`)
);
CREATE TABLE `share_channel_items` (
  `channel_id` text NOT NULL,
  `item_key` text NOT NULL,
  `channel_content` text,
  `channel_revision` integer,
  `local_content` text NOT NULL DEFAULT '{}',
  `learner_state` text NOT NULL DEFAULT '{}',
  PRIMARY KEY (`channel_id`, `item_key`)
);
CREATE TABLE `share_channel_manifests` (
  `channel_id` text PRIMARY KEY NOT NULL,
  `manifest_json` text NOT NULL,
  `manifest_version` integer NOT NULL DEFAULT 1,
  `hosted_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `closed_at` text,
  `source_deck_id` integer
);
CREATE TABLE `share_channel_subscriptions` (
  `channel_id` text PRIMARY KEY NOT NULL,
  `local_version` integer NOT NULL DEFAULT 0,
  `subscribed_at` text NOT NULL,
  `last_sync_at` text,
  `title` text NOT NULL DEFAULT '',
  `author_handle` text NOT NULL DEFAULT '',
  `content_type` text NOT NULL DEFAULT 'deck',
  `visibility` text NOT NULL DEFAULT 'link',
  `seen_version` integer NOT NULL DEFAULT 0,
  `host_base_url` text,
  `invite_token` text,
  `subscriber_id` text,
  `closed_at` text,
  `ended_at` text,
  `end_outcome` text,
  `removed_cards` text
);
CREATE TABLE `share_channel_sync_records` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `channel_id` text NOT NULL,
  `at` text NOT NULL,
  `from_version` integer NOT NULL,
  `to_version` integer NOT NULL,
  `outcome` text NOT NULL,
  `merge` text,
  `applied_versions` text,
  `error_code` text,
  `error_message` text
);
CREATE TABLE `share_links` (
  `id` text PRIMARY KEY NOT NULL,
  `page_id` text NOT NULL,
  `token_hash` text NOT NULL,
  `role` text NOT NULL,
  `expires_at` integer,
  `created_by` text NOT NULL,
  `created_at` integer NOT NULL,
  `revoked_at` integer,
  `last_used_at` integer
);
CREATE TABLE `shared_deck_copies` (
  `share_id` text NOT NULL,
  `alias` text NOT NULL,
  `copy_deck_id` integer NOT NULL,
  `version` integer NOT NULL,
  `copied_at` integer NOT NULL,
  PRIMARY KEY (`share_id`, `alias`),
  FOREIGN KEY (`share_id`) REFERENCES `shared_decks`(`id`) ON DELETE cascade
);
CREATE TABLE `shared_deck_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `share_id` text NOT NULL,
  `guild_id` integer NOT NULL,
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `added` integer,
  `changed` integer,
  `removed` integer,
  `at` integer NOT NULL
);
CREATE TABLE `shared_decks` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `source_deck_id` integer,
  `owner_alias` text NOT NULL,
  `title` text NOT NULL,
  `version` integer NOT NULL DEFAULT 1,
  `snapshot` text NOT NULL,
  `comments_enabled` integer NOT NULL DEFAULT false,
  `shared_at` integer NOT NULL,
  `removed_at` integer,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE cascade
);
CREATE TABLE `simple_counter_logs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `counter_id` integer NOT NULL,
  `day` text NOT NULL,
  `count` integer NOT NULL DEFAULT 1,
  `created_at` text NOT NULL
);
CREATE TABLE `simple_counters` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `label` text NOT NULL,
  `color` text,
  `archived` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `site_asset_blobs` (
  `hash` text PRIMARY KEY NOT NULL,
  `mime` text NOT NULL,
  `bytes` integer NOT NULL,
  `data_base64` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `site_assets` (
  `site_id` text NOT NULL,
  `asset_id` text NOT NULL,
  `kind` text NOT NULL,
  `path` text NOT NULL,
  `filename` text NOT NULL,
  `mime` text NOT NULL,
  `bytes` integer NOT NULL,
  `hash` text NOT NULL,
  `licence` text,
  `source` text,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`site_id`, `asset_id`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_databases` (
  `site_id` text NOT NULL,
  `database_id` text NOT NULL,
  `view_id` text NOT NULL,
  `columns` text NOT NULL,
  `max_rows` integer NOT NULL DEFAULT 5000,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`site_id`, `database_id`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_editors` (
  `site_id` text NOT NULL,
  `principal_id` text NOT NULL,
  `added_at` integer NOT NULL,
  PRIMARY KEY (`site_id`, `principal_id`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_nav_items` (
  `id` text PRIMARY KEY NOT NULL,
  `site_id` text NOT NULL,
  `parent_id` text,
  `kind` text NOT NULL,
  `target` text,
  `label` text NOT NULL,
  `position` integer NOT NULL,
  `language` text NOT NULL DEFAULT 'en',
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_not_found_pages` (
  `site_id` text PRIMARY KEY NOT NULL,
  `body` text NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_pages` (
  `site_id` text NOT NULL,
  `page_id` text NOT NULL,
  `position` integer NOT NULL,
  `include_children` integer NOT NULL DEFAULT false,
  `review_state` text NOT NULL DEFAULT 'unverified',
  `verified_at` integer,
  `verified_by` text,
  `review_interval_days` integer NOT NULL DEFAULT 180,
  `language` text NOT NULL DEFAULT '',
  `counterpart_page_id` text,
  `no_translation_needed` integer NOT NULL DEFAULT false,
  PRIMARY KEY (`site_id`, `page_id`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_redirects` (
  `site_id` text NOT NULL,
  `from_path` text NOT NULL,
  `to_path` text NOT NULL,
  `created_at` integer NOT NULL,
  `reason` text NOT NULL DEFAULT 'rename',
  PRIMARY KEY (`site_id`, `from_path`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `site_search_docs` (
  `site_id` text NOT NULL,
  `slug` text NOT NULL,
  `title` text NOT NULL,
  `body` text NOT NULL,
  `access_rule` text,
  `updated_at` integer NOT NULL,
  PRIMARY KEY (`site_id`, `slug`),
  FOREIGN KEY (`site_id`) REFERENCES `sites`(`id`)
);
CREATE TABLE `sites` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `root_page_id` text NOT NULL,
  `title` text NOT NULL,
  `description` text NOT NULL DEFAULT '',
  `mode` text NOT NULL DEFAULT 'view',
  `indexable` integer NOT NULL DEFAULT false,
  `wiki` integer NOT NULL DEFAULT false,
  `theme` text,
  `embed_domains` text,
  `languages` text NOT NULL DEFAULT '[]',
  `primary_language` text NOT NULL DEFAULT '',
  `public_id` text,
  `published_at` integer,
  `unpublished_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer
);
CREATE TABLE `skill_edges` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `from_skill_id` integer NOT NULL,
  `to_skill_id` integer NOT NULL,
  FOREIGN KEY (`from_skill_id`) REFERENCES `skills`(`id`) ON DELETE cascade,
  FOREIGN KEY (`to_skill_id`) REFERENCES `skills`(`id`) ON DELETE cascade
);
CREATE TABLE `skill_graph_edges` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `subject_id` text NOT NULL,
  `from_node_id` text NOT NULL,
  `to_node_id` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`subject_id`) REFERENCES `skill_subjects`(`id`) ON DELETE cascade,
  FOREIGN KEY (`from_node_id`) REFERENCES `skill_graph_nodes`(`id`) ON DELETE cascade,
  FOREIGN KEY (`to_node_id`) REFERENCES `skill_graph_nodes`(`id`) ON DELETE cascade
);
CREATE TABLE `skill_graph_nodes` (
  `id` text PRIMARY KEY NOT NULL,
  `subject_id` text NOT NULL,
  `title` text NOT NULL,
  `normalized_title` text NOT NULL,
  `description` text,
  `teaches_json` text NOT NULL DEFAULT '[]',
  `tests_json` text NOT NULL DEFAULT '[]',
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`subject_id`) REFERENCES `skill_subjects`(`id`) ON DELETE cascade
);
CREATE TABLE `skill_subjects` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `name` text NOT NULL,
  `normalized_name` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `skills` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `description` text,
  `track_id` integer,
  `created_at` text NOT NULL
);
CREATE TABLE `social_counters` (
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `window_start` integer NOT NULL,
  `used` integer NOT NULL DEFAULT 0,
  PRIMARY KEY (`actor`, `action`, `window_start`)
);
CREATE TABLE `social_limit_lifts` (
  `id` text PRIMARY KEY NOT NULL,
  `guild_id` integer NOT NULL,
  `target` text NOT NULL,
  `reason` text NOT NULL,
  `granted_by` text NOT NULL,
  `until` integer NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `source_trash` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `title` text NOT NULL,
  `kind` text NOT NULL,
  `snapshot_json` text NOT NULL,
  `highlight_count` integer NOT NULL DEFAULT 0,
  `deleted_at` text NOT NULL,
  `expires_at` text NOT NULL
);
INSERT INTO source_trash VALUES(1,3,'Scratch notes to be deleted','markdown','{"version":1,"source":{"id":3,"kind":"markdown","title":"Scratch notes to be deleted","url":null,"content":"Notes that will be moved to the source trash by deleteSource().","priority":10,"position":100,"position_word":null,"status":"done","added_at":"2026-12-05T06:00:00.000Z","last_read_at":"2026-12-05T06:00:00.000Z"},"children":{"reading_books":[],"reading_book_chapters":[],"reading_book_pages":[],"highlights":[],"sq3r_sessions":[],"reading_positions":[],"annotation_log":[],"reader_highlights":[],"doc:reading_doc_positions":[],"doc:reading_bookmarks":[],"doc:pdf_pages":[],"doc:pdf_outline":[],"doc:pdf_reading_order":[]},"cardLinks":[]}',0,'2026-12-05T06:00:00.000Z','2027-01-04T06:00:00.000Z');
CREATE TABLE `sources` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `title` text NOT NULL,
  `url` text,
  `content` text NOT NULL,
  `priority` real NOT NULL DEFAULT 50,
  `position` integer NOT NULL DEFAULT 0,
  `position_word` integer,
  `status` text NOT NULL DEFAULT 'queued',
  `added_at` text NOT NULL,
  `last_read_at` text
);
INSERT INTO sources VALUES(1,'pdf','Spacing effect, chapter 2','https://example.org/spacing.pdf','The spacing effect: distributed practice produces better retention than massed practice. Ebbinghaus reported the first systematic measurement in 1885.',80.0,42,1180,'reading','2026-12-05T06:00:00.000Z','2026-12-05T06:00:00.000Z');
INSERT INTO sources VALUES(2,'article','أَثَرُ التَّكرارِ المُتَباعِد',NULL,'التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ على المدى الطويل، وَقَد وَصَفَ ابنُ خَلدونَ أَثَرَ التَّكرارِ في المُقَدِّمَة.',55.0,0,NULL,'queued','2026-12-05T06:00:00.000Z',NULL);
CREATE TABLE `spatial_attempts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `trial_id` text NOT NULL,
  `user_response_congruent` integer NOT NULL,
  `is_correct` integer NOT NULL,
  `reaction_time_ms` integer NOT NULL,
  `angular_disparity_deg` integer NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `sq3r_sessions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source_id` integer NOT NULL,
  `survey_headings` text NOT NULL DEFAULT '[]',
  `questions` text NOT NULL DEFAULT '[]',
  `recite_notes` text NOT NULL DEFAULT '',
  `completed_steps` text NOT NULL DEFAULT '[]',
  `updated_at` text NOT NULL,
  FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade
);
INSERT INTO sq3r_sessions VALUES(1,1,'["The spacing effect","Massed versus distributed"]','[{"id":"q1","question":"What is the spacing effect?","answer":"Better retention from distributed practice."}]','Say the definition out loud, then the Ebbinghaus date.','["survey","question"]','2026-12-05T06:00:00.000Z');
CREATE TABLE `srl_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `challenge_id` text NOT NULL,
  `goal_orientation` text NOT NULL,
  `goal_statement` text NOT NULL,
  `copes_json` text NOT NULL,
  `checkpoint_ids_json` text NOT NULL,
  `attribution_id` text,
  `self_evaluation` real NOT NULL DEFAULT 0.5,
  `adaptive_plan` text NOT NULL DEFAULT '',
  `status` text NOT NULL DEFAULT 'active',
  `started_at` text NOT NULL,
  `completed_at` text,
  `metrics_json` text
);
CREATE TABLE `step_up_failures` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `action` text NOT NULL,
  `at` text NOT NULL
);
CREATE TABLE `step_up_proofs` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `action` text NOT NULL,
  `method` text NOT NULL,
  `at` text NOT NULL
);
CREATE TABLE `streak_pauses` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `habit_id` integer,
  `start_date` text NOT NULL,
  `end_date` text NOT NULL,
  `created_date` text NOT NULL,
  `created_at` integer NOT NULL,
  `deleted_at` integer
);
CREATE TABLE `streaks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `current` integer NOT NULL DEFAULT 0,
  `best` integer NOT NULL DEFAULT 0,
  `last_active_date` text,
  `freezes` integer NOT NULL DEFAULT 2,
  `weekend_amulet` integer NOT NULL DEFAULT false,
  `updated_at` text NOT NULL
);
CREATE TABLE `study_coin_ledger` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text NOT NULL DEFAULT 'default',
  `amount` integer NOT NULL,
  `balance_after` integer NOT NULL,
  `reason` text NOT NULL,
  `reference_id` text,
  `signature` text NOT NULL,
  `created_at` text NOT NULL
);
INSERT INTO study_coin_ledger VALUES(1,'default',50,50,'welcome_bonus','welcome','e60f1d73d1df804a8759ca7e1a09acc283f17d0ae471617a239341ed81700bd4','2026-12-05T06:15:56.977Z');
CREATE TABLE `study_days` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `day` text NOT NULL,
  `planned_minutes` integer NOT NULL DEFAULT 0,
  `done_minutes` integer NOT NULL DEFAULT 0,
  `reviews_done` integer NOT NULL DEFAULT 0,
  `close_status` text,
  `close_prompt` text,
  `close_answer` text,
  `closed_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `study_plans` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `weekly_minutes` integer NOT NULL,
  `rest_day` integer,
  `plan` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `study_session_edits` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `session_id` text NOT NULL,
  `before_json` text NOT NULL,
  `after_json` text NOT NULL,
  `reason` text NOT NULL,
  `note` text NOT NULL DEFAULT '',
  `at` text NOT NULL
);
CREATE TABLE `study_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `block_id` text,
  `course_id` integer,
  `deck_id` integer,
  `started_at` text NOT NULL,
  `ended_at` text,
  `planned_minutes` integer NOT NULL DEFAULT 0,
  `minutes` integer NOT NULL DEFAULT 0,
  `cards_done` integer NOT NULL DEFAULT 0,
  `interval_count` integer NOT NULL DEFAULT 0,
  `corrected` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `subject_report_reads` (
  `id` text PRIMARY KEY NOT NULL,
  `report_id` text NOT NULL,
  `reader` text NOT NULL,
  `read_at` integer NOT NULL
);
CREATE TABLE `subject_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `reporter` text NOT NULL,
  `subject_kind` text NOT NULL,
  `subject_id` text NOT NULL,
  `category` text NOT NULL,
  `note` text,
  `attachments` text NOT NULL,
  `routing` text NOT NULL,
  `state` text NOT NULL,
  `closing_reason` text,
  `created_at` integer NOT NULL,
  `closed_at` integer
);
CREATE TABLE `submission_reopens` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `assignment_id` integer NOT NULL,
  `reopened_by` text NOT NULL,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `submissions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `assignment_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'text',
  `text` text,
  `files` text NOT NULL DEFAULT '[]',
  `checksum` text NOT NULL,
  `reference` text NOT NULL,
  `submitted_at` integer NOT NULL,
  `version_no` integer NOT NULL DEFAULT 1,
  `graded` integer NOT NULL DEFAULT false,
  `late` integer NOT NULL DEFAULT false,
  `deleted_at` integer,
  FOREIGN KEY (`assignment_id`) REFERENCES `assignments`(`id`) ON DELETE cascade
);
CREATE TABLE `sync_configs` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `provider` text NOT NULL DEFAULT 'none',
  `config_json` text NOT NULL DEFAULT '{}',
  `encryption_enabled` integer NOT NULL DEFAULT false,
  `passphrase` text,
  `last_synced_at` text,
  `last_sync_revision` text,
  `updated_at` text NOT NULL
);
CREATE TABLE `sync_conflicts` (
  `id` text PRIMARY KEY NOT NULL,
  `session_id` text NOT NULL,
  `peer_id` text NOT NULL,
  `subject_table` text NOT NULL,
  `subject_id` text NOT NULL,
  `field` text NOT NULL,
  `winner` text NOT NULL,
  `local_value` text,
  `remote_value` text,
  `created_at` integer NOT NULL,
  `resolved_at` integer,
  `resolution` text
);
CREATE TABLE `sync_devices` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `device_id` text NOT NULL,
  `name` text NOT NULL,
  `platform` text,
  `last_push_at` text,
  `last_pull_at` text,
  `last_revision` text,
  `created_at` text NOT NULL
);
CREATE TABLE `sync_events` (
  `seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `id` text UNIQUE NOT NULL,
  `kind` text NOT NULL,
  `subject_table` text NOT NULL,
  `subject_id` text NOT NULL,
  `changed` text NOT NULL DEFAULT '[]',
  `peer_id` text,
  `hlc` integer NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `sync_listener_cursors` (
  `listener` text PRIMARY KEY NOT NULL,
  `cursor` text NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `sync_merge_conflicts` (
  `id` text PRIMARY KEY NOT NULL,
  `report_id` text,
  `at` integer NOT NULL,
  `table_name` text NOT NULL,
  `winner` text NOT NULL,
  `columns` text NOT NULL,
  `incoming_at` text NOT NULL,
  `local_at` text NOT NULL
);
CREATE TABLE `sync_merge_reports` (
  `id` text PRIMARY KEY NOT NULL,
  `at` integer NOT NULL,
  `source` text NOT NULL,
  `ok` integer NOT NULL,
  `tables_processed` integer NOT NULL DEFAULT 0,
  `inserted` integer NOT NULL DEFAULT 0,
  `updated` integer NOT NULL DEFAULT 0,
  `tombstoned` integer NOT NULL DEFAULT 0,
  `rescheduled_cards` integer NOT NULL DEFAULT 0,
  `error` text,
  `details` text
);
CREATE TABLE `sync_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `peer_id` text NOT NULL,
  `transport` text NOT NULL,
  `role` text NOT NULL,
  `state` text NOT NULL,
  `started_at` integer NOT NULL,
  `ended_at` integer NOT NULL,
  `bytes_in` integer NOT NULL DEFAULT 0,
  `bytes_out` integer NOT NULL DEFAULT 0,
  `last_acked_chunk` integer,
  `last_error_code` text,
  `last_error_message` text,
  `inserted` integer NOT NULL DEFAULT 0,
  `updated` integer NOT NULL DEFAULT 0,
  `tombstoned` integer NOT NULL DEFAULT 0,
  `cards_to_replay` integer NOT NULL DEFAULT 0
);
CREATE TABLE `sync_status` (
  `id` integer PRIMARY KEY NOT NULL,
  `last_attempt_at` text,
  `last_attempt_action` text,
  `last_success_at` text,
  `last_error_at` text,
  `last_error_code` text,
  `last_error_message` text,
  `key_version` integer,
  `encryption_enabled` integer NOT NULL DEFAULT false,
  `provider` text NOT NULL DEFAULT 'none',
  `recent_errors` text NOT NULL DEFAULT '[]',
  `last_push_at` text,
  `last_push_payload_bytes` integer,
  `last_push_tables` text,
  `updated_at` text NOT NULL DEFAULT ''
);
CREATE TABLE `sync_tombstones` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `table_name` text NOT NULL,
  `record_key` text NOT NULL,
  `deleted_at` text NOT NULL
);
INSERT INTO sync_tombstones VALUES(1,'sources','title:Scratch notes to be deleted:created:2026-12-05T06:00:00.000Z','2026-12-05T06:15:57.137Z');
CREATE TABLE `synthesis_dismissals` (
  `workspace_id` text NOT NULL,
  `from_page_id` text NOT NULL,
  `to_page_id` text NOT NULL,
  `dismissed_at` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `from_page_id`, `to_page_id`)
);
CREATE TABLE `tag_links` (
  `id` text PRIMARY KEY NOT NULL,
  `tag_id` text NOT NULL,
  `target_kind` text NOT NULL,
  `target_id` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `tags` (
  `id` text PRIMARY KEY NOT NULL,
  `name_normalized` text NOT NULL,
  `display_name` text NOT NULL,
  `color` text,
  `description` text,
  `parent_id` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `task_archive_tiers` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `task_id` integer UNIQUE NOT NULL,
  `tier` text NOT NULL DEFAULT 'young',
  `archived_at` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `task_attachments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `task_id` integer NOT NULL,
  `type` text NOT NULL,
  `value` text NOT NULL,
  `title` text,
  `created_at` text NOT NULL
);
CREATE TABLE `task_item_tags` (
  `item_id` integer NOT NULL,
  `tag_id` integer NOT NULL,
  PRIMARY KEY (`item_id`, `tag_id`)
);
CREATE TABLE `task_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `parent_id` integer,
  `project_id` integer,
  `title` text NOT NULL,
  `notes` text,
  `priority` text NOT NULL DEFAULT 'none',
  `estimate_ms` integer,
  `import_batch_id` text,
  `time_spent_on_day` text NOT NULL DEFAULT '{}',
  `due` text,
  `due_with_time` integer NOT NULL DEFAULT false,
  `deadline` text,
  `is_done` integer NOT NULL DEFAULT false,
  `done_at` text,
  `wonthado` integer NOT NULL DEFAULT false,
  `repeat_cfg_id` integer,
  `section_id` integer,
  `order` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `task_projects` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `title` text NOT NULL,
  `notes` text,
  `backlog_flag` integer NOT NULL DEFAULT false,
  `color` text,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `task_reminders` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `task_id` integer NOT NULL,
  `remind_at` text NOT NULL,
  `offset_ms` integer,
  `type` text NOT NULL DEFAULT 'at_time',
  `exact_alarm` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL
);
CREATE TABLE `task_repeat_cfgs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `cycle` text NOT NULL,
  `interval` integer NOT NULL DEFAULT 1,
  `start_date` text,
  `end_date` text,
  `skip_dates` text NOT NULL DEFAULT '[]',
  `re_anchor` text NOT NULL DEFAULT 'completion',
  `title` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `task_sections` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `sort_order` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `task_tags` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text UNIQUE NOT NULL,
  `color` text,
  `created_at` text NOT NULL
);
CREATE TABLE `task_time_logs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `task_id` integer NOT NULL,
  `day` text NOT NULL,
  `session_ms` integer NOT NULL,
  `started_at` text,
  `source` text NOT NULL DEFAULT 'manual',
  `created_at` text NOT NULL
);
CREATE TABLE `task_views` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `name` text NOT NULL,
  `kind` text NOT NULL DEFAULT 'custom',
  `filter` text NOT NULL DEFAULT '{}',
  `sort_by` text,
  `group_by` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `tax_exemption_claims` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `kind` text NOT NULL,
  `authority_id` text NOT NULL,
  `evidence_ref` text NOT NULL,
  `state` text NOT NULL DEFAULT 'pending',
  `verified_at` text,
  `created_at` text NOT NULL
);
CREATE TABLE `template_drafts` (
  `id` text PRIMARY KEY NOT NULL,
  `title` text NOT NULL,
  `doc_json` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer
);
CREATE TABLE `template_install_updates` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `install_id` text NOT NULL,
  `from_version` text NOT NULL,
  `to_version` text NOT NULL,
  `applied_at` integer NOT NULL,
  `conflicts_json` text NOT NULL
);
CREATE TABLE `template_installs` (
  `id` text PRIMARY KEY NOT NULL,
  `template_id` text NOT NULL,
  `version` text NOT NULL,
  `install_json` text NOT NULL,
  `installed_at` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `template_pack_items` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `pack_id` text NOT NULL,
  `item_id` text NOT NULL,
  `local_id` text NOT NULL,
  `kind` text NOT NULL,
  `direction` text NOT NULL DEFAULT 'ltr',
  `installed_version` integer NOT NULL,
  `edited_since_install` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `template_packs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `pack_id` text NOT NULL,
  `version` integer NOT NULL,
  `installed_at` text NOT NULL
);
CREATE TABLE `template_releases` (
  `id` text PRIMARY KEY NOT NULL,
  `template_id` text NOT NULL,
  `version` text NOT NULL,
  `hash` text NOT NULL,
  `doc_json` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `terms` (
  `workspace_id` text NOT NULL,
  `id` text NOT NULL,
  `document_id` text,
  `course_id` text,
  `term` text NOT NULL,
  `definition` text NOT NULL DEFAULT '',
  `tags` text NOT NULL DEFAULT '[]',
  `anchor` text,
  `links` text NOT NULL DEFAULT '[]',
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL,
  PRIMARY KEY (`workspace_id`, `id`)
);
CREATE TABLE `theme_collections` (
  `id` text PRIMARY KEY NOT NULL,
  `title` text NOT NULL,
  `description` text,
  `owner_kind` text NOT NULL,
  `owner_id` text NOT NULL,
  `items_json` text NOT NULL,
  `installs` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `tmr_cues` (
  `card_id` integer PRIMARY KEY NOT NULL,
  `earcon_signature` text NOT NULL,
  `times_cued_awake` integer NOT NULL DEFAULT 0,
  `times_cued_sleep` integer NOT NULL DEFAULT 0,
  `last_sleep_cue_at` text,
  `overnight_gain_score` real,
  `created_at` text NOT NULL,
  FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON DELETE cascade
);
CREATE TABLE `track_course_skips` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `track_id` integer NOT NULL,
  `course_id` integer NOT NULL,
  `user_id` text NOT NULL,
  `skipped_at` integer NOT NULL,
  FOREIGN KEY (`track_id`) REFERENCES `tracks`(`id`) ON DELETE cascade,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `tracks` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `slug` text,
  `title` text NOT NULL,
  `description` text,
  `emoji` text DEFAULT '🎯',
  `created_at` text NOT NULL
);
CREATE TABLE `trusted_peers` (
  `pair_id` text PRIMARY KEY NOT NULL,
  `device_id` text NOT NULL,
  `display_name` text NOT NULL,
  `key_ref` text,
  `alias` text,
  `paired_at` integer NOT NULL,
  `last_sync_at` integer,
  `revoked_at` integer,
  `sync_mode` text NOT NULL DEFAULT 'manual'
);
CREATE TABLE `tutor_blocks` (
  `tutor` text NOT NULL,
  `learner` text NOT NULL,
  `created_at` integer NOT NULL,
  PRIMARY KEY (`tutor`, `learner`)
);
CREATE TABLE `tutor_checks` (
  `alias` text NOT NULL,
  `check_name` text NOT NULL,
  `completed_at` integer NOT NULL,
  `expires_at` integer,
  PRIMARY KEY (`alias`, `check_name`)
);
CREATE TABLE `tutor_declines` (
  `tutor` text NOT NULL,
  `learner` text NOT NULL,
  `count` integer NOT NULL DEFAULT 0,
  PRIMARY KEY (`tutor`, `learner`)
);
CREATE TABLE `tutor_practice_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `card_id` integer,
  `topic_key` text NOT NULL,
  `topic` text NOT NULL,
  `final_rung` integer NOT NULL,
  `revealed_answer` integer NOT NULL DEFAULT false,
  `attempt_count` integer NOT NULL DEFAULT 0,
  `turn_count` integer NOT NULL DEFAULT 0,
  `started_at` text NOT NULL,
  `last_turn_at` text NOT NULL,
  `completed_at` text
);
CREATE TABLE `tutor_profiles` (
  `alias` text PRIMARY KEY NOT NULL,
  `zone` text NOT NULL DEFAULT 'UTC',
  `paused` integer NOT NULL DEFAULT false,
  `courses` text NOT NULL DEFAULT '[]',
  `taught_before` text NOT NULL DEFAULT '[]',
  `updated_at` integer NOT NULL
);
CREATE TABLE `tutor_request_counters` (
  `id` text PRIMARY KEY NOT NULL,
  `request_id` text NOT NULL,
  `side` text NOT NULL,
  `starts_at` integer NOT NULL,
  `minutes` integer NOT NULL,
  `state` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `tutor_requests` (
  `id` text PRIMARY KEY NOT NULL,
  `learner` text NOT NULL,
  `tutor` text NOT NULL,
  `course` text NOT NULL,
  `topic` text,
  `range_start` integer NOT NULL,
  `range_end` integer NOT NULL,
  `mode` text NOT NULL,
  `state` text NOT NULL,
  `decline_reason` text,
  `created_at` integer NOT NULL,
  `answered_at` integer
);
CREATE TABLE `tutor_session_cancellations` (
  `session_id` text PRIMARY KEY NOT NULL,
  `side` text NOT NULL,
  `kind` text NOT NULL,
  `at` integer NOT NULL
);
CREATE TABLE `tutor_session_joins` (
  `session_id` text NOT NULL,
  `side` text NOT NULL,
  `joined_at` integer NOT NULL,
  PRIMARY KEY (`session_id`, `side`)
);
CREATE TABLE `tutor_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `tutor` text NOT NULL,
  `learner` text NOT NULL,
  `course` text NOT NULL,
  `topic` text,
  `starts_at` integer NOT NULL,
  `ends_at` integer NOT NULL,
  `note_tutor` text,
  `note_learner` text,
  `shared_tutor` integer NOT NULL DEFAULT false,
  `shared_learner` integer NOT NULL DEFAULT false,
  `marked_missed_by` text,
  `confirmed_by` text NOT NULL DEFAULT '[]',
  `ended_by` text,
  `ended_for_safeguarding` integer NOT NULL DEFAULT false,
  `cancelled_by` text,
  `cancelled_at` integer,
  `tutor_rating` integer,
  `tutor_rating_comment` text,
  `tutor_rated_at` integer,
  `learner_rating` integer,
  `learner_rating_comment` text,
  `learner_rated_at` integer,
  `created_at` integer NOT NULL
);
CREATE TABLE `tutor_stop_notices` (
  `id` text PRIMARY KEY NOT NULL,
  `stop_id` text NOT NULL,
  `learner` text NOT NULL,
  `session_id` text NOT NULL,
  `sent_at` integer NOT NULL
);
CREATE TABLE `tutor_stops` (
  `id` text PRIMARY KEY NOT NULL,
  `tutor` text NOT NULL,
  `stopped_at` integer NOT NULL,
  `declined_count` integer NOT NULL DEFAULT 0,
  `resumed_at` integer
);
CREATE TABLE `tutor_weekly_caps` (
  `tutor` text PRIMARY KEY NOT NULL,
  `cap` integer NOT NULL,
  `updated_at` integer NOT NULL
);
CREATE TABLE `tutor_windows` (
  `id` text PRIMARY KEY NOT NULL,
  `alias` text NOT NULL,
  `weekday` integer NOT NULL,
  `start_min` integer NOT NULL,
  `end_min` integer NOT NULL,
  FOREIGN KEY (`alias`) REFERENCES `tutor_profiles`(`alias`) ON DELETE cascade
);
CREATE TABLE `units` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `course_id` integer NOT NULL,
  `title` text NOT NULL,
  `order` integer NOT NULL DEFAULT 0,
  `slug` text,
  `description` text,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE cascade
);
CREATE TABLE `usage_corrections` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `limit_key` text NOT NULL,
  `window_start` text,
  `old_value` integer NOT NULL,
  `new_value` integer NOT NULL,
  `reason` text NOT NULL,
  `author` text NOT NULL,
  `source` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `usage_meters` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `limit_key` text NOT NULL,
  `window_start` text NOT NULL,
  `window_end` text,
  `member_id` text NOT NULL DEFAULT '',
  `value` integer NOT NULL DEFAULT 0,
  `unit` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `user_avatars` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `user_id` text UNIQUE NOT NULL DEFAULT 'default',
  `character_id` text NOT NULL DEFAULT 'char_apprentice',
  `equipped_head` text,
  `equipped_hand` text,
  `equipped_companion` text,
  `equipped_skin` text NOT NULL DEFAULT 'default',
  `unlocked_characters` text NOT NULL DEFAULT '["char_apprentice"]',
  `unlocked_items` text NOT NULL DEFAULT '[]',
  `unlocked_trees` text NOT NULL DEFAULT '["tree_oak","tree_pine"]',
  `updated_at` text NOT NULL
);
INSERT INTO user_avatars VALUES(1,'default','char_apprentice',NULL,NULL,NULL,'default','["char_apprentice"]','[]','["tree_oak","tree_pine"]','2026-12-05T06:15:56.977Z');
CREATE TABLE `user_sessions` (
  `id` text PRIMARY KEY NOT NULL,
  `actor_id` text NOT NULL,
  `kind` text NOT NULL,
  `device_label` text NOT NULL,
  `region` text,
  `created_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  `absolute_expires_at` text NOT NULL,
  `revoked_at` text,
  `revoked_reason` text,
  `revoked_note` text,
  `workspace_id` text,
  `persistent` integer NOT NULL DEFAULT false,
  `token_hash` text
);
CREATE TABLE `user_settings` (
  `id` text PRIMARY KEY NOT NULL DEFAULT 'default',
  `ai_provider` text NOT NULL DEFAULT 'none',
  `ai_model` text,
  `ai_base_url` text,
  `ai_api_key` text,
  `ai_headers` text,
  `desired_retention` real NOT NULL DEFAULT 0.9,
  `fsrs_weights` text,
  `session_minutes` integer NOT NULL DEFAULT 25,
  `study_hours` text NOT NULL DEFAULT '[{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260},{"startMinute":540,"endMinute":1260}]',
  `review_ceiling` integer NOT NULL DEFAULT 30,
  `theme` text NOT NULL DEFAULT 'dark',
  `haptics_enabled` integer NOT NULL DEFAULT true,
  `single_key_shortcuts` integer NOT NULL DEFAULT true,
  `detox_wizard` text NOT NULL DEFAULT '{}',
  `learner_profile` text,
  `values_affirmation` text,
  `daily_loop_state` text NOT NULL DEFAULT '{}',
  `onboarding_completed` integer NOT NULL DEFAULT false,
  `notification_prefs` text NOT NULL DEFAULT '{}',
  `reminders_enabled` integer NOT NULL DEFAULT true,
  `reminders_quiet_start` text NOT NULL DEFAULT '22:00',
  `reminders_quiet_end` text NOT NULL DEFAULT '08:00',
  `reminders_daily_cap` integer NOT NULL DEFAULT 3,
  `review_target` integer NOT NULL DEFAULT 20,
  `reminders_kinds` text NOT NULL DEFAULT '["daily_review","streak_saver","break_reminder","curriculum_nudge"]',
  `sidebar_collapsed_groups` text,
  `updated_at` text NOT NULL
);
CREATE TABLE `user_world_settings` (
  `user_id` text PRIMARY KEY NOT NULL,
  `view_mode` text NOT NULL DEFAULT 'hybrid',
  `timer_theme` text NOT NULL DEFAULT 'tree',
  `integration_mode` text NOT NULL DEFAULT 'dedicated',
  `soundscape` text NOT NULL DEFAULT 'none',
  `low_poly_quality` text NOT NULL DEFAULT 'high',
  `calm_sky` integer NOT NULL DEFAULT false,
  `tree_tint` text NOT NULL DEFAULT '',
  `updated_at` text NOT NULL
);
INSERT INTO user_world_settings VALUES('default','hybrid','tree','dedicated','birds','high',0,'','2026-12-05T06:15:56.977Z');
CREATE TABLE `vacations` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `started_at` integer NOT NULL,
  `return_date` text NOT NULL,
  `ended_at` integer
);
CREATE TABLE `vault_at_rest_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `kind` text NOT NULL,
  `started_at` text NOT NULL,
  `finished_at` text,
  `total` integer NOT NULL DEFAULT 0,
  `result` text NOT NULL DEFAULT 'running'
);
CREATE TABLE `vault_health_marks` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `group_key` text NOT NULL,
  `item_ids` text NOT NULL,
  `accepted_at` text NOT NULL
);
CREATE TABLE `vault_import_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `page_ids` text NOT NULL,
  `file_ids` text NOT NULL,
  `canvas_ids` text NOT NULL,
  `overwritten_ids` text NOT NULL,
  `summary` text NOT NULL,
  `stamp` integer NOT NULL,
  `created_at` integer NOT NULL,
  `undone_at` integer,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `vault_key_records` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `vault_id` text NOT NULL,
  `method` text NOT NULL,
  `kdf` text NOT NULL,
  `iterations` integer NOT NULL,
  `cipher` text NOT NULL,
  `salt` text NOT NULL,
  `iv` text NOT NULL,
  `wrapped` text NOT NULL,
  `created_at` text NOT NULL
);
CREATE TABLE `vault_security_settings` (
  `id` integer PRIMARY KEY NOT NULL,
  `at_rest` text NOT NULL DEFAULT 'off',
  `at_rest_params` text,
  `at_rest_job_kind` text,
  `at_rest_job_state` text NOT NULL DEFAULT 'idle',
  `at_rest_job_cursor` integer NOT NULL DEFAULT 0,
  `at_rest_job_total` integer NOT NULL DEFAULT 0,
  `recovery_confirmed` integer NOT NULL DEFAULT 0,
  `upgrade_offered_version` text,
  `updated_at` text NOT NULL
);
CREATE TABLE `vault_shred_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `scope` text NOT NULL,
  `at` text NOT NULL,
  `result` text NOT NULL,
  `failed_step` text,
  `vault_id` text,
  `vault_name` text,
  `steps` text,
  `digest` text,
  `prev_digest` text
);
CREATE TABLE `warning_dismissals` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `member_id` text NOT NULL DEFAULT 'local',
  `limit_key` text NOT NULL,
  `share` real NOT NULL,
  `cycle` text NOT NULL,
  `dismissed_at` text NOT NULL
);
CREATE TABLE `weakness_snapshots` (
  `id` text PRIMARY KEY NOT NULL,
  `owner_id` text NOT NULL,
  `day` text NOT NULL,
  `taken_at` text NOT NULL,
  `total_cards` integer NOT NULL,
  `leech_count` integer NOT NULL,
  `overconfident_cards` integer NOT NULL,
  `leech_threshold` integer NOT NULL
);
CREATE TABLE `webhook_deliveries` (
  `id` text PRIMARY KEY NOT NULL,
  `endpoint_id` text NOT NULL,
  `event_id` text NOT NULL,
  `delivery_key` text NOT NULL,
  `attempt` integer NOT NULL,
  `status` text NOT NULL,
  `response_status` integer,
  `duration_ms` integer,
  `is_test` integer NOT NULL DEFAULT false,
  `next_attempt_at` integer,
  `body` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`endpoint_id`) REFERENCES `webhook_endpoints`(`id`)
);
CREATE TABLE `webhook_endpoints` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `url` text NOT NULL,
  `secret_enc` text NOT NULL,
  `secret_prev_enc` text,
  `secret_prev_expires_at` integer,
  `events` text NOT NULL,
  `enabled` integer NOT NULL,
  `allow_loopback` integer NOT NULL DEFAULT false,
  `failure_count` integer NOT NULL DEFAULT 0,
  `failing_since` integer,
  `failure_threshold` integer,
  `disabled_at` integer,
  `disabled_reason` text,
  `last_delivery_at` integer,
  `last_failure_reason` text,
  `created_at` integer NOT NULL
);
CREATE TABLE `widget_presets` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `preset_id` text NOT NULL,
  `name` text NOT NULL,
  `widget` text NOT NULL,
  `config` text NOT NULL,
  `position` integer NOT NULL DEFAULT 0,
  `archived_at` text,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `workspace_audit_log` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL,
  `actor` text NOT NULL,
  `action` text NOT NULL,
  `target` text NOT NULL,
  `old_value` text,
  `new_value` text,
  `at` text NOT NULL,
  `actor_type` text NOT NULL DEFAULT 'principal',
  `actor_token_id` text,
  `on_behalf_of` text,
  `surface` text NOT NULL DEFAULT 'web',
  `surface_detail` text,
  `target_title` text,
  `capability_id` text,
  `prev_hash` text,
  `client_meta_json` text
);
CREATE TABLE `workspace_blocks` (
  `id` text NOT NULL,
  `page_id` text NOT NULL,
  `parent_id` text,
  `type` text NOT NULL,
  `props` text NOT NULL,
  `text` text NOT NULL,
  `position` text NOT NULL,
  `dir` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer,
  `vault_epoch` integer NOT NULL DEFAULT 1,
  PRIMARY KEY (`page_id`, `id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `workspace_canvases` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `title` text NOT NULL,
  `doc` text NOT NULL,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer,
  `vault_epoch` integer NOT NULL DEFAULT 1,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `workspace_deletions` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `scheduled_at` text NOT NULL,
  `scheduled_for` text NOT NULL,
  `requested_by` text NOT NULL,
  `canceled_at` text,
  `canceled_by` text,
  `confirmed_at` text,
  `completed_at` text,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_domains` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `domain` text NOT NULL,
  `verified_at` text,
  `method` text,
  `verification_ok` integer NOT NULL DEFAULT false,
  `default_role` text,
  `join_enabled` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_entitlements` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `plan_id` text NOT NULL DEFAULT 'free',
  `grants` text NOT NULL DEFAULT '[]',
  `restrictions` text NOT NULL DEFAULT '[]',
  `resolved_at` text NOT NULL,
  `source` text NOT NULL DEFAULT 'local-default',
  `had_trial` integer NOT NULL DEFAULT false,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `workspace_file_blobs` (
  `hash` text PRIMARY KEY NOT NULL,
  `bytes` integer NOT NULL,
  `data_base64` text NOT NULL,
  `created_at` integer NOT NULL
);
CREATE TABLE `workspace_files` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `name` text NOT NULL,
  `mime` text NOT NULL,
  `bytes` integer NOT NULL,
  `hash` text NOT NULL,
  `created_at` integer NOT NULL,
  `deleted_at` integer,
  `vault_epoch` integer NOT NULL DEFAULT 1,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`),
  FOREIGN KEY (`hash`) REFERENCES `workspace_file_blobs`(`hash`)
);
CREATE TABLE `workspace_home_notes` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `id` text NOT NULL,
  `text` text NOT NULL,
  `link` text,
  `author_id` text NOT NULL,
  `created_at` integer NOT NULL,
  `expires_at` integer,
  `show_to_guests` integer NOT NULL DEFAULT false
);
CREATE TABLE `workspace_human_ids` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `format` text,
  `counter` integer NOT NULL DEFAULT 0,
  `updated_at` integer NOT NULL
);
CREATE TABLE `workspace_invites` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `email` text NOT NULL,
  `role` text NOT NULL,
  `token_hash` text NOT NULL,
  `invited_by` text NOT NULL,
  `expires_at` text NOT NULL,
  `accepted_at` text,
  `accepted_by` text,
  `revoked_at` text,
  `resend_count` integer NOT NULL DEFAULT 0,
  `last_sent_at` text,
  `extended_at` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_key_wraps` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `custodian_id` text NOT NULL,
  `device_id` text NOT NULL,
  `epoch` integer NOT NULL,
  `wrapped` text NOT NULL,
  `pending` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL
);
CREATE TABLE `workspace_legal_holds` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `authority_ref` text NOT NULL,
  `ends_at_ms` integer,
  `open_ended` integer NOT NULL DEFAULT false,
  `since_ms` integer NOT NULL,
  `set_by` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_members` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `email` text NOT NULL,
  `display_name` text NOT NULL,
  `role` text NOT NULL,
  `state` text NOT NULL DEFAULT 'active',
  `handle` text,
  `email_verified_at` text,
  `deactivated_at` text,
  `last_activity_date` text,
  `joined_at` text,
  `onboarded_at` text,
  `invited_by` text,
  `removed_at` text,
  `removal_branch` text,
  `deactivated_by` text,
  `deactivation_reason` text,
  `ends_at` text,
  `actor_id` text,
  `updated_at` integer NOT NULL DEFAULT 0,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_page_aliases` (
  `workspace_id` text NOT NULL,
  `alias` text NOT NULL,
  `normalized` text,
  `page_id` text NOT NULL,
  `legacy_note_id` integer,
  PRIMARY KEY (`workspace_id`, `alias`),
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`),
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `workspace_page_bodies` (
  `page_id` text PRIMARY KEY NOT NULL,
  `blocks` text NOT NULL,
  `legacy_content` text,
  `updated_at` integer NOT NULL,
  `blocks_migrated_at` integer,
  `vault_epoch` integer NOT NULL DEFAULT 1,
  FOREIGN KEY (`page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `workspace_page_links` (
  `source_page_id` text NOT NULL,
  `source_block_id` text NOT NULL,
  `occurrence` integer NOT NULL,
  `target_page_id` text,
  `target_block_id` text,
  `kind` text NOT NULL,
  `raw_target` text NOT NULL,
  `target_heading` text,
  `is_embed` integer NOT NULL DEFAULT false,
  PRIMARY KEY (`source_block_id`, `occurrence`),
  FOREIGN KEY (`source_page_id`) REFERENCES `workspace_pages`(`id`)
);
CREATE TABLE `workspace_pages` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `parent_id` text,
  `kind` text NOT NULL,
  `title` text NOT NULL,
  `icon` text,
  `cover` text,
  `properties` text NOT NULL,
  `position` text NOT NULL,
  `locked` integer NOT NULL DEFAULT false,
  `width` integer,
  `footer` text,
  `header_date` text,
  `no_copy` integer NOT NULL DEFAULT false,
  `owner_principal_id` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  `deleted_at` integer,
  `deleted_root_id` text,
  FOREIGN KEY (`workspace_id`) REFERENCES `page_workspaces`(`id`)
);
CREATE TABLE `workspace_roles` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `name` text NOT NULL,
  `base_role` text NOT NULL,
  `capabilities` text NOT NULL,
  `created_by` text NOT NULL,
  `created_at` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_settings` (
  `workspace_id` text NOT NULL,
  `key` text NOT NULL,
  `value` text NOT NULL,
  `updated_at` text NOT NULL,
  `updated_by` text NOT NULL,
  PRIMARY KEY (`workspace_id`, `key`),
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_slug_redirects` (
  `old_slug` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `until` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_statuses` (
  `workspace_id` text NOT NULL,
  `key` text NOT NULL,
  `label` text NOT NULL,
  `color` text NOT NULL,
  `position` integer NOT NULL,
  PRIMARY KEY (`workspace_id`, `key`)
);
CREATE TABLE `workspace_subscriptions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL DEFAULT 'local',
  `plan_id` text NOT NULL,
  `state` text NOT NULL DEFAULT 'active',
  `billing_period` text NOT NULL DEFAULT 'monthly',
  `period_start` text NOT NULL,
  `period_end` text NOT NULL,
  `renewal_at` text,
  `trial_started_at` text,
  `trial_ends_at` text,
  `trial_reminders_sent` text NOT NULL DEFAULT '[]',
  `cancel_at_period_end` integer NOT NULL DEFAULT false,
  `cancelled_at` text,
  `cancel_reason` text,
  `pause_until` text,
  `paused_at` text,
  `resume_noticed_at` text,
  `last_reminded_for` text,
  `seats` integer NOT NULL DEFAULT 1,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
CREATE TABLE `workspace_suspensions` (
  `workspace_id` text PRIMARY KEY NOT NULL,
  `reason` text NOT NULL,
  `since_ms` integer NOT NULL,
  `ends_at_ms` integer,
  `set_by` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_terms` (
  `workspace_id` text NOT NULL,
  `version` integer NOT NULL,
  `text` text NOT NULL,
  `set_by` text NOT NULL,
  `set_at` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_terms_acceptances` (
  `id` text PRIMARY KEY NOT NULL,
  `workspace_id` text NOT NULL,
  `member_id` text NOT NULL,
  `version` integer NOT NULL,
  `accepted_at` text NOT NULL,
  `timezone` text NOT NULL,
  `invitation_id` text NOT NULL,
  FOREIGN KEY (`workspace_id`) REFERENCES `workspaces`(`id`)
);
CREATE TABLE `workspace_vault_epochs` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `workspace_id` text NOT NULL,
  `epoch` integer NOT NULL,
  `previous_epoch` integer,
  `reason` text NOT NULL,
  `actor_id` text NOT NULL,
  `subject_id` text,
  `at` text NOT NULL
);
CREATE TABLE `workspaces` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `slug` text NOT NULL,
  `region` text NOT NULL DEFAULT 'us',
  `plan_id` text NOT NULL DEFAULT 'free',
  `created_by` text NOT NULL,
  `created_with` text NOT NULL,
  `slug_change_count` integer NOT NULL DEFAULT 0,
  `member_limit` integer NOT NULL DEFAULT 5,
  `guest_limit` integer NOT NULL DEFAULT 5,
  `state` text NOT NULL DEFAULT 'active',
  `access_revision` integer NOT NULL DEFAULT 0,
  `created_at` text NOT NULL,
  `deleted_at` text
);
CREATE TABLE `xp_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `source` text NOT NULL,
  `amount` integer NOT NULL,
  `meta` text,
  `created_at` text NOT NULL
);
PRAGMA writable_schema=ON;
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_notes','fts_notes',0,'CREATE VIRTUAL TABLE fts_notes USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_notes_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_notes_data VALUES(1,X'');
INSERT INTO fts_notes_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_notes_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_notes_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_notes_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_notes_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_notes_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_cards','fts_cards',0,'CREATE VIRTUAL TABLE fts_cards USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_cards_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_cards_data VALUES(1,X'');
INSERT INTO fts_cards_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_cards_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_cards_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_cards_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_cards_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_cards_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_lessons','fts_lessons',0,'CREATE VIRTUAL TABLE fts_lessons USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_lessons_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_lessons_data VALUES(1,X'');
INSERT INTO fts_lessons_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_lessons_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_lessons_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_lessons_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_lessons_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_lessons_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_highlights','fts_highlights',0,'CREATE VIRTUAL TABLE fts_highlights USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_highlights_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_highlights_data VALUES(1,X'030024');
INSERT INTO fts_highlights_data VALUES(10,X'000000000101010001010101');
INSERT INTO fts_highlights_data VALUES(137438953473,X'00000198053031383835020601010901066265747465720106010105020475696c74010601010f010763686170746572010601010d02046c61696d010601010b010b64697374726962757465640106010102010a656262696e676861757302060101020105666972737402060101050102696e0206010108020173010601010e01066d61737365640106010108020a6561737572656d656e74020601010701026f6e01060101100108707261637469636501080101030803066f6475636573010601010401087265706f727465640206010103030774656e74696f6e0106010106010a73797374656d61746963020601010601047468616e0106010107030165010801010a0401060101040112d8a7d984d8a7d8b3d8aad8afd8b9d8a7d8a1030601010b0601aa03060101020502d98503060101040205a8d8a7d8b903060101060201aa03060101050203add8b303060101090201af03060101070203b8d8a9030601010e0108d983d8b1d8a7d8b10306010103020584d8a7d8ad030601010d020185030601010c020186030601010a02018a0306010108040b0d0b0e0b12110c09080d1109100d0f0e110b0e1908090c080a080a0f0c0808');
CREATE TABLE IF NOT EXISTS 'fts_highlights_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
INSERT INTO fts_highlights_idx VALUES(1,X'',2);
CREATE TABLE IF NOT EXISTS 'fts_highlights_content'(id INTEGER PRIMARY KEY, c0, c1);
INSERT INTO fts_highlights_content VALUES(1,1,'distributed practice produces better retention than massed practice the claim the chapter is built on');
INSERT INTO fts_highlights_content VALUES(2,2,'Ebbinghaus reported the first systematic measurement in 1885 ');
INSERT INTO fts_highlights_content VALUES(3,3,'التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ مُلاحَظة');
CREATE TABLE IF NOT EXISTS 'fts_highlights_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
INSERT INTO fts_highlights_docsize VALUES(1,X'000f');
INSERT INTO fts_highlights_docsize VALUES(2,X'0008');
INSERT INTO fts_highlights_docsize VALUES(3,X'000d');
CREATE TABLE IF NOT EXISTS 'fts_highlights_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_highlights_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_ideas','fts_ideas',0,'CREATE VIRTUAL TABLE fts_ideas USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_ideas_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_ideas_data VALUES(1,X'');
INSERT INTO fts_ideas_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_ideas_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_ideas_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_ideas_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_ideas_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_ideas_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_journal','fts_journal',0,'CREATE VIRTUAL TABLE fts_journal USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_journal_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_journal_data VALUES(1,X'');
INSERT INTO fts_journal_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_journal_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_journal_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_journal_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_journal_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_journal_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_quotes','fts_quotes',0,'CREATE VIRTUAL TABLE fts_quotes USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_quotes_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_quotes_data VALUES(1,X'');
INSERT INTO fts_quotes_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_quotes_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_quotes_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_quotes_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_quotes_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_quotes_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_sources','fts_sources',0,'CREATE VIRTUAL TABLE fts_sources USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_sources_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_sources_data VALUES(1,X'020041');
INSERT INTO fts_sources_data VALUES(10,X'000000000104040004010101020101030101040101');
INSERT INTO fts_sources_data VALUES(137438953473,X'00000102053031383835010601011801013201060101050106626574746572010601010c0107636861707465720106010104010b64697374726962757465640106010109010a656262696e67686175730106010111020566666563740108010103070105666972737401060101140102696e010601011701066d6173736564010601010f020a6561737572656d656e74010601011601087072616374696365010801010a0803066f6475636573010601010b01087265706f727465640106010112030774656e74696f6e010601010d010773706163696e670108010102070209797374656d61746963010601011501047468616e010601010e03016501080101060f040b080d0e12110d0c090d11100d0f0e0f100b');
INSERT INTO fts_sources_data VALUES(274877906945,X'0000011a0330d8a30208010102210205a7d8a8d986020601011e0310d984d8a7d8b3d8aad8afd8b9d8a7d8a102060101140601aa020a010105081b0607b7d988d98ad98402060101170502d985020a010107081c0704d8afd98902060101160205a8d8a7d8b90208010109080201a9020601012b0201aa0208010108080201ab0208010103210203add8b302060101120201ae020601011f0201af020c01010a080c110201b10208010104210201b5020601011c0205b9d984d98902060101150102d981020601011d0302d98a0206010126020182020801011911020783d8b1d8a7d8b1020a010106081b020784d8afd988d9860206010120020185020601012a020186020601011302018802080101180502018a0206010111040a0c170a0e0b0b0d0809090a080b09080c090909100e080809');
INSERT INTO fts_sources_data VALUES(412316860417,X'00000096033062650308010105070201790306010110010764656c6574656403060101060706736f75726365030601011101056d6f766564030601010b01056e6f746573030801010306010773637261746368030601010202056f75726365030601010e0104746861740306010108030165030601010d02016f03080101040a020472617368030601010f010477696c6c0306010109040a080e0d0c0d0e0c0b08090b');
INSERT INTO fts_sources_data VALUES(549755813889,X'0000006c0330626503010201790301010764656c6574656403010706736f75726365030101056d6f766564030101056e6f7465730301010773637261746368030102056f7572636503010104746861740301030165030102016f03010204726173680301010477696c6c03010406050b0a09090b0908050508');
CREATE TABLE IF NOT EXISTS 'fts_sources_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
INSERT INTO fts_sources_idx VALUES(1,X'',2);
INSERT INTO fts_sources_idx VALUES(2,X'',2);
INSERT INTO fts_sources_idx VALUES(3,X'',2);
INSERT INTO fts_sources_idx VALUES(4,X'',2);
CREATE TABLE IF NOT EXISTS 'fts_sources_content'(id INTEGER PRIMARY KEY, c0, c1);
INSERT INTO fts_sources_content VALUES(1,1,'Spacing effect, chapter 2 The spacing effect: distributed practice produces better retention than massed practice. Ebbinghaus reported the first systematic measurement in 1885.');
INSERT INTO fts_sources_content VALUES(2,2,'أَثَرُ التَّكرارِ المُتَباعِد التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ على المدى الطويل، وَقَد وَصَفَ ابنُ خَلدونَ أَثَرَ التَّكرارِ في المُقَدِّمَة.');
CREATE TABLE IF NOT EXISTS 'fts_sources_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
INSERT INTO fts_sources_docsize VALUES(1,X'0017');
INSERT INTO fts_sources_docsize VALUES(2,X'002a');
CREATE TABLE IF NOT EXISTS 'fts_sources_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_sources_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_projects','fts_projects',0,'CREATE VIRTUAL TABLE fts_projects USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_projects_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_projects_data VALUES(1,X'');
INSERT INTO fts_projects_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_projects_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_projects_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_projects_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_projects_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_projects_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_mindmaps','fts_mindmaps',0,'CREATE VIRTUAL TABLE fts_mindmaps USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_mindmaps_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_mindmaps_data VALUES(1,X'');
INSERT INTO fts_mindmaps_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_mindmaps_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_mindmaps_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_mindmaps_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_mindmaps_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_mindmaps_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_canvases','fts_canvases',0,'CREATE VIRTUAL TABLE fts_canvases USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_canvases_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_canvases_data VALUES(1,X'');
INSERT INTO fts_canvases_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_canvases_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_canvases_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_canvases_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_canvases_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_canvases_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_palaces','fts_palaces',0,'CREATE VIRTUAL TABLE fts_palaces USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_palaces_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_palaces_data VALUES(1,X'');
INSERT INTO fts_palaces_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_palaces_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_palaces_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_palaces_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_palaces_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_palaces_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_goals','fts_goals',0,'CREATE VIRTUAL TABLE fts_goals USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_goals_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_goals_data VALUES(1,X'');
INSERT INTO fts_goals_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_goals_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_goals_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_goals_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_goals_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_goals_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_habits','fts_habits',0,'CREATE VIRTUAL TABLE fts_habits USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_habits_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_habits_data VALUES(1,X'');
INSERT INTO fts_habits_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_habits_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_habits_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_habits_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_habits_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_habits_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_captures','fts_captures',0,'CREATE VIRTUAL TABLE fts_captures USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_captures_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_captures_data VALUES(1,X'');
INSERT INTO fts_captures_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_captures_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_captures_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_captures_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_captures_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_captures_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_sq3r','fts_sq3r',0,'CREATE VIRTUAL TABLE fts_sq3r USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_sq3r_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_sq3r_data VALUES(1,X'01001d');
INSERT INTO fts_sq3r_data VALUES(10,X'000000000101010001010101');
INSERT INTO fts_sq3r_data VALUES(137438953473,X'000001220730616e73776572010601011001066265747465720106010111010464617465010601011e02096566696e6974696f6e0106010118020a6973747269627574656401080101070f010a656262696e6768617573010601011d0205666665637401080101040d010466726f6d0106010113010269640106010108020173010601010c01046c6f7564010601011a01066d6173736564010601010501036f75740106010119010870726163746963650106010115010271310106010109020775657374696f6e010601010a0109726574656e74696f6e0106010112010373617901060101160206706163696e6701080101030d0103746865010c0101020d0c0704016e010601011b01067665727375730106010106010477686174010601010b040d0d0b1012110d0b09080b0d0a0f090e100a0e0d080d');
CREATE TABLE IF NOT EXISTS 'fts_sq3r_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
INSERT INTO fts_sq3r_idx VALUES(1,X'',2);
CREATE TABLE IF NOT EXISTS 'fts_sq3r_content'(id INTEGER PRIMARY KEY, c0, c1);
INSERT INTO fts_sq3r_content VALUES(1,1,'["The spacing effect","Massed versus distributed"] [{"id":"q1","question":"What is the spacing effect?","answer":"Better retention from distributed practice."}] Say the definition out loud, then the Ebbinghaus date.');
CREATE TABLE IF NOT EXISTS 'fts_sq3r_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
INSERT INTO fts_sq3r_docsize VALUES(1,X'001d');
CREATE TABLE IF NOT EXISTS 'fts_sq3r_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_sq3r_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_chats','fts_chats',0,'CREATE VIRTUAL TABLE fts_chats USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_chats_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_chats_data VALUES(1,X'');
INSERT INTO fts_chats_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_chats_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_chats_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_chats_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_chats_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_chats_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_task_items','fts_task_items',0,'CREATE VIRTUAL TABLE fts_task_items USING fts5(ref UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_task_items_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_task_items_data VALUES(1,X'');
INSERT INTO fts_task_items_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_task_items_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_task_items_content'(id INTEGER PRIMARY KEY, c0, c1);
CREATE TABLE IF NOT EXISTS 'fts_task_items_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_task_items_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_task_items_config VALUES('version',4);
INSERT INTO sqlite_schema(type,name,tbl_name,rootpage,sql)VALUES('table','fts_course_discussion','fts_course_discussion',0,'CREATE VIRTUAL TABLE fts_course_discussion USING fts5(ref UNINDEXED, course UNINDEXED, text)');
CREATE TABLE IF NOT EXISTS 'fts_course_discussion_data'(id INTEGER PRIMARY KEY, block BLOB);
INSERT INTO fts_course_discussion_data VALUES(1,X'');
INSERT INTO fts_course_discussion_data VALUES(10,X'00000000000000');
CREATE TABLE IF NOT EXISTS 'fts_course_discussion_idx'(segid, term, pgno, PRIMARY KEY(segid, term)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS 'fts_course_discussion_content'(id INTEGER PRIMARY KEY, c0, c1, c2);
CREATE TABLE IF NOT EXISTS 'fts_course_discussion_docsize'(id INTEGER PRIMARY KEY, sz BLOB);
CREATE TABLE IF NOT EXISTS 'fts_course_discussion_config'(k PRIMARY KEY, v) WITHOUT ROWID;
INSERT INTO fts_course_discussion_config VALUES('version',4);
CREATE TABLE schema_ensure_stamp (id INTEGER PRIMARY KEY CHECK (id = 1), stamp TEXT NOT NULL, ensured_at TEXT NOT NULL);
INSERT INTO schema_ensure_stamp VALUES(1,'606-424-713-54b39abd','2026-12-05T06:15:57.124Z');
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('focus_allowlists',1);
INSERT INTO sqlite_sequence VALUES('user_avatars',1);
INSERT INTO sqlite_sequence VALUES('study_coin_ledger',1);
INSERT INTO sqlite_sequence VALUES('deck_presets',1);
INSERT INTO sqlite_sequence VALUES('reading_doc_positions',1);
INSERT INTO sqlite_sequence VALUES('sources',3);
INSERT INTO sqlite_sequence VALUES('highlights',3);
INSERT INTO sqlite_sequence VALUES('sq3r_sessions',1);
INSERT INTO sqlite_sequence VALUES('pdf_pages',2);
INSERT INTO sqlite_sequence VALUES('pdf_outline',1);
INSERT INTO sqlite_sequence VALUES('reader_highlights',1);
INSERT INTO sqlite_sequence VALUES('reading_bookmarks',1);
INSERT INTO sqlite_sequence VALUES('reading_book_chapters',1);
INSERT INTO sqlite_sequence VALUES('exposure_events',2);
INSERT INTO sqlite_sequence VALUES('annotation_log',2);
INSERT INTO sqlite_sequence VALUES('highlight_trash',1);
INSERT INTO sqlite_sequence VALUES('reading_book_pages',1);
INSERT INTO sqlite_sequence VALUES('page_text_layers',1);
INSERT INTO sqlite_sequence VALUES('source_trash',1);
INSERT INTO sqlite_sequence VALUES('sync_tombstones',1);
CREATE INDEX "cards_suspended_due_idx" ON "cards"("suspended", "due");
CREATE INDEX "courses_track_idx" ON "courses"("track_id");
CREATE INDEX "units_course_idx" ON "units"("course_id");
CREATE INDEX "lessons_unit_idx" ON "lessons"("unit_id");
CREATE TRIGGER fts_notes_ai AFTER INSERT ON "notes" BEGIN
        INSERT INTO fts_notes(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_notes_au AFTER UPDATE ON "notes" BEGIN
        DELETE FROM fts_notes WHERE ref = old.id;
        INSERT INTO fts_notes(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_notes_ad AFTER DELETE ON "notes" BEGIN
        DELETE FROM fts_notes WHERE ref = old.id;
      END;
CREATE TRIGGER fts_cards_ai AFTER INSERT ON "cards" BEGIN
        INSERT INTO fts_cards(ref, text) VALUES (new.id, coalesce(new.tags, '') || ' ' ||
        coalesce(json_extract(new.content, '$.basic.front'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.basic.back'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.cloze.text'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.mcq.question'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.typein.question'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.grammar.sentence'), ''));
      END;
CREATE TRIGGER fts_cards_au AFTER UPDATE ON "cards" BEGIN
        DELETE FROM fts_cards WHERE ref = old.id;
        INSERT INTO fts_cards(ref, text) VALUES (new.id, coalesce(new.tags, '') || ' ' ||
        coalesce(json_extract(new.content, '$.basic.front'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.basic.back'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.cloze.text'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.mcq.question'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.typein.question'), '') || ' ' ||
        coalesce(json_extract(new.content, '$.grammar.sentence'), ''));
      END;
CREATE TRIGGER fts_cards_ad AFTER DELETE ON "cards" BEGIN
        DELETE FROM fts_cards WHERE ref = old.id;
      END;
CREATE TRIGGER fts_lessons_ai AFTER INSERT ON "lessons" BEGIN
        INSERT INTO fts_lessons(ref, text) VALUES (new.id, new.title || ' ' || coalesce(json_extract(new.content, '$.body'), ''));
      END;
CREATE TRIGGER fts_lessons_au AFTER UPDATE ON "lessons" BEGIN
        DELETE FROM fts_lessons WHERE ref = old.id;
        INSERT INTO fts_lessons(ref, text) VALUES (new.id, new.title || ' ' || coalesce(json_extract(new.content, '$.body'), ''));
      END;
CREATE TRIGGER fts_lessons_ad AFTER DELETE ON "lessons" BEGIN
        DELETE FROM fts_lessons WHERE ref = old.id;
      END;
CREATE TRIGGER fts_highlights_ai AFTER INSERT ON "highlights" BEGIN
        INSERT INTO fts_highlights(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.note, ''));
      END;
CREATE TRIGGER fts_highlights_au AFTER UPDATE ON "highlights" BEGIN
        DELETE FROM fts_highlights WHERE ref = old.id;
        INSERT INTO fts_highlights(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.note, ''));
      END;
CREATE TRIGGER fts_highlights_ad AFTER DELETE ON "highlights" BEGIN
        DELETE FROM fts_highlights WHERE ref = old.id;
      END;
CREATE TRIGGER fts_ideas_ai AFTER INSERT ON "ideas" BEGIN
        INSERT INTO fts_ideas(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_ideas_au AFTER UPDATE ON "ideas" BEGIN
        DELETE FROM fts_ideas WHERE ref = old.id;
        INSERT INTO fts_ideas(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_ideas_ad AFTER DELETE ON "ideas" BEGIN
        DELETE FROM fts_ideas WHERE ref = old.id;
      END;
CREATE UNIQUE INDEX "revlog_undos_revlog_idx" ON "revlog_undos"("revlog_id");
CREATE INDEX "revlog_undos_card_idx" ON "revlog_undos"("card_id");
CREATE VIEW v_true_retention AS
        SELECT count(*) AS total,
               sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) AS retained,
               round(100.0 * sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) / count(*), 1) AS retention_pct
        FROM revlog
        WHERE state >= 2
          AND NOT EXISTS (SELECT 1 FROM revlog_undos u WHERE u.revlog_id = revlog.id);
CREATE VIEW v_daily_reviews AS
        SELECT substr(reviewed_at, 1, 10) AS day, count(*) AS reviews,
               sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) AS correct,
               round(avg(time_ms)) AS avg_time_ms
        FROM revlog
        WHERE NOT EXISTS (SELECT 1 FROM revlog_undos u WHERE u.revlog_id = revlog.id)
        GROUP BY substr(reviewed_at, 1, 10);
CREATE UNIQUE INDEX "sync_tombstones_key_idx" ON "sync_tombstones"("table_name", "record_key");
CREATE UNIQUE INDEX "sq3r_sessions_source_idx" ON "sq3r_sessions"("source_id");
CREATE UNIQUE INDEX "focus_allowlist_name_idx" ON "focus_allowlists"("name");
CREATE INDEX "reminder_log_sent_at_idx" ON "reminder_log"("sent_at");
CREATE INDEX "reminder_clicks_clicked_at_idx" ON "reminder_clicks"("clicked_at");
CREATE INDEX "card_attempt_images_card_id_idx" ON "card_attempt_images"("card_id");
CREATE UNIQUE INDEX "friends_gist_url_idx" ON "friends"("gist_url");
CREATE INDEX "online_inbox_received_idx" ON "online_inbox"("received_at");
CREATE INDEX "quick_captures_processed_idx" ON "quick_captures" ("processed");
CREATE INDEX "card_embeddings_model_idx" ON "card_embeddings" ("model");
CREATE INDEX "concept_dep_source_idx" ON "concept_dependencies" ("source_concept");
CREATE INDEX "concept_dep_target_idx" ON "concept_dependencies" ("target_concept");
CREATE INDEX "anki_mappings_note_idx" ON "anki_sync_mappings" ("anki_note_id");
CREATE INDEX "guilds_total_xp_idx" ON "guilds" ("total_xp");
CREATE INDEX "guild_members_guild_idx" ON "guild_members" ("guild_id");
CREATE INDEX "guild_members_alias_idx" ON "guild_members" ("alias");
CREATE INDEX "seasonal_progress_season_idx" ON "seasonal_progress" ("season_id");
CREATE INDEX "review_duels_completed_idx" ON "review_duels" ("completed_at");
CREATE INDEX "user_avatars_user_idx" ON "user_avatars" ("user_id");
CREATE INDEX "forest_plots_user_idx" ON "forest_plots" ("user_id");
CREATE INDEX "forest_plots_created_idx" ON "forest_plots" ("created_at");
CREATE INDEX "study_coin_ledger_user_idx" ON "study_coin_ledger" ("user_id");
CREATE INDEX "study_coin_ledger_created_idx" ON "study_coin_ledger" ("created_at");
CREATE INDEX "market_items_category_idx" ON "market_items" ("category");
CREATE TRIGGER fts_journal_ai AFTER INSERT ON "journal_entries" BEGIN
        INSERT INTO fts_journal(ref, text) VALUES (new.id, coalesce(new.date, '') || ' ' || coalesce(new.small_wins, '') || ' ' || coalesce(new.gratitude, '') || ' ' || coalesce(new.worry_dump, '') || ' ' || coalesce(new.ai_insight, ''));
      END;
CREATE TRIGGER fts_journal_au AFTER UPDATE ON "journal_entries" BEGIN
        DELETE FROM fts_journal WHERE ref = old.id;
        INSERT INTO fts_journal(ref, text) VALUES (new.id, coalesce(new.date, '') || ' ' || coalesce(new.small_wins, '') || ' ' || coalesce(new.gratitude, '') || ' ' || coalesce(new.worry_dump, '') || ' ' || coalesce(new.ai_insight, ''));
      END;
CREATE TRIGGER fts_journal_ad AFTER DELETE ON "journal_entries" BEGIN
        DELETE FROM fts_journal WHERE ref = old.id;
      END;
CREATE TRIGGER fts_quotes_ai AFTER INSERT ON "quotes" BEGIN
        INSERT INTO fts_quotes(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.author, '') || ' ' || coalesce(new.context, '') || ' ' || coalesce(new.tags, ''));
      END;
CREATE TRIGGER fts_quotes_au AFTER UPDATE ON "quotes" BEGIN
        DELETE FROM fts_quotes WHERE ref = old.id;
        INSERT INTO fts_quotes(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.author, '') || ' ' || coalesce(new.context, '') || ' ' || coalesce(new.tags, ''));
      END;
CREATE TRIGGER fts_quotes_ad AFTER DELETE ON "quotes" BEGIN
        DELETE FROM fts_quotes WHERE ref = old.id;
      END;
CREATE TRIGGER fts_sources_ai AFTER INSERT ON "sources" BEGIN
        INSERT INTO fts_sources(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_sources_au AFTER UPDATE ON "sources" BEGIN
        DELETE FROM fts_sources WHERE ref = old.id;
        INSERT INTO fts_sources(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.content, ''));
      END;
CREATE TRIGGER fts_sources_ad AFTER DELETE ON "sources" BEGIN
        DELETE FROM fts_sources WHERE ref = old.id;
      END;
CREATE TRIGGER fts_projects_ai AFTER INSERT ON "projects" BEGIN
        INSERT INTO fts_projects(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.description, ''));
      END;
CREATE TRIGGER fts_projects_au AFTER UPDATE ON "projects" BEGIN
        DELETE FROM fts_projects WHERE ref = old.id;
        INSERT INTO fts_projects(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.description, ''));
      END;
CREATE TRIGGER fts_projects_ad AFTER DELETE ON "projects" BEGIN
        DELETE FROM fts_projects WHERE ref = old.id;
      END;
CREATE TRIGGER fts_mindmaps_ai AFTER INSERT ON "mindmaps" BEGIN
        INSERT INTO fts_mindmaps(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.nodes_json, ''));
      END;
CREATE TRIGGER fts_mindmaps_au AFTER UPDATE ON "mindmaps" BEGIN
        DELETE FROM fts_mindmaps WHERE ref = old.id;
        INSERT INTO fts_mindmaps(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.nodes_json, ''));
      END;
CREATE TRIGGER fts_mindmaps_ad AFTER DELETE ON "mindmaps" BEGIN
        DELETE FROM fts_mindmaps WHERE ref = old.id;
      END;
CREATE TRIGGER fts_canvases_ai AFTER INSERT ON "canvases" BEGIN
        INSERT INTO fts_canvases(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.items, ''));
      END;
CREATE TRIGGER fts_canvases_au AFTER UPDATE ON "canvases" BEGIN
        DELETE FROM fts_canvases WHERE ref = old.id;
        INSERT INTO fts_canvases(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.items, ''));
      END;
CREATE TRIGGER fts_canvases_ad AFTER DELETE ON "canvases" BEGIN
        DELETE FROM fts_canvases WHERE ref = old.id;
      END;
CREATE TRIGGER fts_palaces_ai AFTER INSERT ON "palaces" BEGIN
        INSERT INTO fts_palaces(ref, text) VALUES (new.id, coalesce(new.name, '') || ' ' || coalesce(new.description, ''));
      END;
CREATE TRIGGER fts_palaces_au AFTER UPDATE ON "palaces" BEGIN
        DELETE FROM fts_palaces WHERE ref = old.id;
        INSERT INTO fts_palaces(ref, text) VALUES (new.id, coalesce(new.name, '') || ' ' || coalesce(new.description, ''));
      END;
CREATE TRIGGER fts_palaces_ad AFTER DELETE ON "palaces" BEGIN
        DELETE FROM fts_palaces WHERE ref = old.id;
      END;
CREATE TRIGGER fts_goals_ai AFTER INSERT ON "goals" BEGIN
        INSERT INTO fts_goals(ref, text) VALUES (new.id, coalesce(new.wish, '') || ' ' || coalesce(new.outcome, '') || ' ' || coalesce(new.obstacle, '') || ' ' || coalesce(new.if_then_plan, ''));
      END;
CREATE TRIGGER fts_goals_au AFTER UPDATE ON "goals" BEGIN
        DELETE FROM fts_goals WHERE ref = old.id;
        INSERT INTO fts_goals(ref, text) VALUES (new.id, coalesce(new.wish, '') || ' ' || coalesce(new.outcome, '') || ' ' || coalesce(new.obstacle, '') || ' ' || coalesce(new.if_then_plan, ''));
      END;
CREATE TRIGGER fts_goals_ad AFTER DELETE ON "goals" BEGIN
        DELETE FROM fts_goals WHERE ref = old.id;
      END;
CREATE TRIGGER fts_habits_ai AFTER INSERT ON "habits" BEGIN
        INSERT INTO fts_habits(ref, text) VALUES (new.id, coalesce(new.name, '') || ' ' || coalesce(new.cue, '') || ' ' || coalesce(new.craving, '') || ' ' || coalesce(new.response, '') || ' ' || coalesce(new.reward, ''));
      END;
CREATE TRIGGER fts_habits_au AFTER UPDATE ON "habits" BEGIN
        DELETE FROM fts_habits WHERE ref = old.id;
        INSERT INTO fts_habits(ref, text) VALUES (new.id, coalesce(new.name, '') || ' ' || coalesce(new.cue, '') || ' ' || coalesce(new.craving, '') || ' ' || coalesce(new.response, '') || ' ' || coalesce(new.reward, ''));
      END;
CREATE TRIGGER fts_habits_ad AFTER DELETE ON "habits" BEGIN
        DELETE FROM fts_habits WHERE ref = old.id;
      END;
CREATE TRIGGER fts_captures_ai AFTER INSERT ON "quick_captures" BEGIN
        INSERT INTO fts_captures(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.source_title, '') || ' ' || coalesce(new.tags, ''));
      END;
CREATE TRIGGER fts_captures_au AFTER UPDATE ON "quick_captures" BEGIN
        DELETE FROM fts_captures WHERE ref = old.id;
        INSERT INTO fts_captures(ref, text) VALUES (new.id, coalesce(new.text, '') || ' ' || coalesce(new.source_title, '') || ' ' || coalesce(new.tags, ''));
      END;
CREATE TRIGGER fts_captures_ad AFTER DELETE ON "quick_captures" BEGIN
        DELETE FROM fts_captures WHERE ref = old.id;
      END;
CREATE TRIGGER fts_sq3r_ai AFTER INSERT ON "sq3r_sessions" BEGIN
        INSERT INTO fts_sq3r(ref, text) VALUES (new.id, coalesce(new.survey_headings, '') || ' ' || coalesce(new.questions, '') || ' ' || coalesce(new.recite_notes, ''));
      END;
CREATE TRIGGER fts_sq3r_au AFTER UPDATE ON "sq3r_sessions" BEGIN
        DELETE FROM fts_sq3r WHERE ref = old.id;
        INSERT INTO fts_sq3r(ref, text) VALUES (new.id, coalesce(new.survey_headings, '') || ' ' || coalesce(new.questions, '') || ' ' || coalesce(new.recite_notes, ''));
      END;
CREATE TRIGGER fts_sq3r_ad AFTER DELETE ON "sq3r_sessions" BEGIN
        DELETE FROM fts_sq3r WHERE ref = old.id;
      END;
CREATE TRIGGER fts_chats_ai AFTER INSERT ON "chat_sessions" BEGIN
        INSERT INTO fts_chats(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.messages, ''));
      END;
CREATE TRIGGER fts_chats_au AFTER UPDATE ON "chat_sessions" BEGIN
        DELETE FROM fts_chats WHERE ref = old.id;
        INSERT INTO fts_chats(ref, text) VALUES (new.id, coalesce(new.title, '') || ' ' || coalesce(new.messages, ''));
      END;
CREATE TRIGGER fts_chats_ad AFTER DELETE ON "chat_sessions" BEGIN
        DELETE FROM fts_chats WHERE ref = old.id;
      END;
CREATE UNIQUE INDEX embeddings_kind_ref_idx ON "embeddings" ("kind", "ref_id");
CREATE INDEX embeddings_kind_model_idx ON "embeddings" ("kind", "model");
CREATE INDEX "circadian_audio_sessions_mode_idx" ON "circadian_audio_sessions" ("session_mode");
CREATE INDEX "circadian_audio_sessions_created_idx" ON "circadian_audio_sessions" ("created_at");
CREATE INDEX "tmr_cues_card_idx" ON "tmr_cues" ("card_id");
CREATE INDEX "concept_dag_nodes_course_idx" ON "concept_dag_nodes" ("course_id");
CREATE INDEX "concept_dag_edges_prereq_idx" ON "concept_dag_edges" ("prerequisite_id");
CREATE INDEX "concept_dag_edges_dep_idx" ON "concept_dag_edges" ("dependent_id");
CREATE UNIQUE INDEX "concept_dag_edges_pair_idx" ON "concept_dag_edges" ("prerequisite_id", "dependent_id");
CREATE INDEX "cognitive_telemetry_card_idx" ON "cognitive_telemetry_events" ("card_id");
CREATE INDEX "cognitive_telemetry_created_idx" ON "cognitive_telemetry_events" ("created_at");
CREATE INDEX "palace_3d_scenes_palace_idx" ON "palace_3d_scenes" ("palace_id");
CREATE INDEX "dialectic_arena_debates_created_idx" ON "dialectic_arena_debates" ("created_at");
CREATE INDEX "exposure_events_normalized_idx" ON "exposure_events" ("normalized");
CREATE INDEX "exposure_events_created_idx" ON "exposure_events" ("created_at");
CREATE INDEX notification_log_created_idx ON notification_log (created_at);
CREATE INDEX notification_log_channel_idx ON notification_log (channel, created_at);
CREATE INDEX prototype_exemplar_sessions_created_idx ON prototype_exemplar_sessions (created_at);
CREATE INDEX "task_items_project_idx" ON "task_items"("project_id");
CREATE INDEX "task_items_parent_idx" ON "task_items"("parent_id");
CREATE INDEX "task_items_done_idx" ON "task_items"("is_done");
CREATE INDEX "task_items_due_idx" ON "task_items"("due");
CREATE INDEX "task_items_repeat_idx" ON "task_items"("repeat_cfg_id");
CREATE INDEX "task_item_tags_tag_idx" ON "task_item_tags"("tag_id");
CREATE INDEX "task_reminders_task_idx" ON "task_reminders"("task_id");
CREATE INDEX "task_reminders_at_idx" ON "task_reminders"("remind_at");
CREATE INDEX "task_time_logs_task_day_idx" ON "task_time_logs"("task_id", "day");
CREATE INDEX "task_attachments_task_idx" ON "task_attachments"("task_id");
CREATE INDEX "task_archive_tiers_tier_idx" ON "task_archive_tiers"("tier");
CREATE UNIQUE INDEX "simple_counter_logs_day_uniq" ON "simple_counter_logs"("counter_id", "day");
CREATE INDEX "task_views_kind_idx" ON "task_views"("kind");
CREATE TRIGGER fts_task_items_ai AFTER INSERT ON "task_items" BEGIN
        INSERT INTO fts_task_items(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.notes, ''));
      END;
CREATE TRIGGER fts_task_items_au AFTER UPDATE ON "task_items" BEGIN
        DELETE FROM fts_task_items WHERE ref = old.id;
        INSERT INTO fts_task_items(ref, text) VALUES (new.id, new.title || ' ' || coalesce(new.notes, ''));
      END;
CREATE TRIGGER fts_task_items_ad AFTER DELETE ON "task_items" BEGIN
        DELETE FROM fts_task_items WHERE ref = old.id;
      END;
CREATE INDEX "share_channel_invites_channel_idx" ON "share_channel_invites"("channel_id");
CREATE INDEX "import_jobs_status_idx" ON "import_jobs"("status");
CREATE UNIQUE INDEX "import_mappings_name_idx" ON "import_mappings"("name");
CREATE INDEX "imported_objects_job_idx" ON "imported_objects"("job_id");
CREATE INDEX "imported_objects_source_idx" ON "imported_objects"("source_kind", "source_key");
CREATE UNIQUE INDEX "designs_design_id_idx" ON "designs"("design_id");
CREATE INDEX "designs_updated_idx" ON "designs"("updated_at");
CREATE UNIQUE INDEX "workspace_entitlements_workspace_idx" ON "workspace_entitlements"("workspace_id");
CREATE UNIQUE INDEX "usage_meters_key_window_member_idx" ON "usage_meters"("workspace_id", "limit_key", "window_start", "member_id");
CREATE INDEX "usage_corrections_key_idx" ON "usage_corrections"("workspace_id", "limit_key");
CREATE INDEX "limit_changes_key_idx" ON "limit_changes"("limit_key");
CREATE INDEX "seat_count_snapshots_workspace_idx" ON "seat_count_snapshots"("workspace_id", "taken_at");
CREATE INDEX "limit_versions_key_from_idx" ON "limit_versions"("limit_key", "effective_from");
CREATE UNIQUE INDEX "limit_warnings_unique_idx" ON "limit_warnings"("workspace_id", "limit_key", "share", "cycle");
CREATE UNIQUE INDEX "warning_dismissals_unique_idx" ON "warning_dismissals"("workspace_id", "member_id", "limit_key", "share", "cycle");
CREATE INDEX "notice_sends_change_idx" ON "notice_sends"("change_key", "workspace_id");
CREATE UNIQUE INDEX "notice_dismissals_unique_idx" ON "notice_dismissals"("workspace_id", "admin_id", "change_key");
CREATE INDEX "over_limit_events_workspace_idx" ON "over_limit_events"("workspace_id", "at");
CREATE INDEX "workspace_pages_tree_idx" ON "workspace_pages"("workspace_id", "parent_id", "position");
CREATE UNIQUE INDEX "workspace_page_legacy_note_idx" ON "workspace_page_aliases"("legacy_note_id");
CREATE INDEX "workspace_page_links_target_idx" ON "workspace_page_links"("target_page_id");
CREATE INDEX "scenes_updated_idx" ON "scenes"("updated_at");
CREATE INDEX "focus_session_records_local_date_idx" ON "focus_session_records"("local_date");
CREATE INDEX "focus_session_records_task_idx" ON "focus_session_records"("task_id");
CREATE INDEX "db_properties_collection_idx" ON "db_properties"("database_id", "position");
CREATE INDEX "db_rows_collection_idx" ON "db_rows"("database_id", "position");
CREATE INDEX "db_views_collection_idx" ON "db_views"("database_id", "position");
CREATE UNIQUE INDEX "workspaces_slug_idx" ON "workspaces" ("slug");
CREATE INDEX "workspace_slug_redirects_ws_idx" ON "workspace_slug_redirects"("workspace_id");
CREATE UNIQUE INDEX "workspace_members_ws_email_idx" ON "workspace_members" ("workspace_id", "email");
CREATE INDEX "workspace_members_ws_idx" ON "workspace_members"("workspace_id");
CREATE UNIQUE INDEX "workspace_roles_ws_name_idx" ON "workspace_roles" ("workspace_id", "name");
CREATE UNIQUE INDEX "workspace_invites_token_idx" ON "workspace_invites" ("token_hash");
CREATE INDEX "workspace_invites_ws_email_idx" ON "workspace_invites"("workspace_id", "email");
CREATE UNIQUE INDEX "workspace_domains_ws_domain_idx" ON "workspace_domains" ("workspace_id", "domain");
CREATE INDEX "workspace_deletions_ws_idx" ON "workspace_deletions"("workspace_id");
CREATE INDEX "workspace_audit_log_ws_at_idx" ON "workspace_audit_log"("workspace_id", "at");
CREATE INDEX "forms_database_idx" ON "forms"("database_id");
CREATE INDEX "forms_workspace_idx" ON "forms"("workspace_id");
CREATE INDEX "forms_public_id_idx" ON "forms"("public_id");
CREATE INDEX "form_fields_form_idx" ON "form_fields"("form_id", "position");
CREATE INDEX "form_versions_form_idx" ON "form_versions"("form_id", "created_at");
CREATE INDEX "form_submission_keys_unique_idx" ON "form_submission_keys"("form_id", "key_hash");
CREATE INDEX "form_submission_tokens_row_idx" ON "form_submission_tokens"("row_id");
CREATE INDEX "form_drafts_token_idx" ON "form_drafts"("token_hash");
CREATE INDEX "form_abuse_events_form_day_idx" ON "form_abuse_events"("form_id", "day");
CREATE INDEX "form_submissions_form_idx" ON "form_submissions"("form_id", "created_at");
CREATE INDEX "form_submissions_database_idx" ON "form_submissions"("database_id");
CREATE INDEX "form_uploads_form_idx" ON "form_uploads"("form_id");
CREATE INDEX "form_uploads_hash_idx" ON "form_uploads"("hash");
CREATE INDEX "form_deletion_requests_form_idx" ON "form_deletion_requests"("form_id", "status");
CREATE INDEX "form_audit_log_form_idx" ON "form_audit_log"("form_id", "created_at");
CREATE INDEX "focus_session_notes_session_idx" ON "focus_session_notes"("session_id");
CREATE INDEX "focus_session_notes_created_idx" ON "focus_session_notes"("created_at");
CREATE INDEX "focus_session_records_scene_idx" ON "focus_session_records"("scene_name");
CREATE UNIQUE INDEX "habit_entries_day_idx" ON "habit_entries"("habit_id", "local_date");
CREATE INDEX "database_import_runs_db_idx" ON "database_import_runs"("database_id", "created_at");
CREATE INDEX "database_export_audit_db_idx" ON "database_export_audit"("database_id", "created_at");
CREATE INDEX "workspace_blocks_page_parent_pos_idx" ON "workspace_blocks"("page_id", "parent_id", "position");
CREATE INDEX "workspace_blocks_page_deleted_idx" ON "workspace_blocks"("page_id", "deleted_at");
CREATE INDEX "focus_session_records_habit_idx" ON "focus_session_records"("habit_id");
CREATE UNIQUE INDEX page_snapshots_page_version_idx ON page_snapshots (page_id, version);
CREATE INDEX "page_snapshots_page_created_idx" ON "page_snapshots"("page_id", "created_at");
CREATE INDEX "note_tag_index_workspace_tag_idx" ON "note_tag_index"("workspace_id", "tag");
CREATE INDEX "workspace_files_workspace_idx" ON "workspace_files"("workspace_id", "deleted_at");
CREATE INDEX "workspace_canvases_workspace_idx" ON "workspace_canvases"("workspace_id", "deleted_at");
CREATE INDEX "comment_threads_page_idx" ON "comment_threads"("page_id", "resolved_at");
CREATE INDEX "comment_threads_block_idx" ON "comment_threads"("block_id");
CREATE INDEX "comment_comments_thread_idx" ON "comment_comments"("thread_id", "created_at");
CREATE INDEX "page_suggestions_page_idx" ON "page_suggestions"("page_id", "state");
CREATE INDEX "access_requests_page_idx" ON "access_requests"("page_id", "state");
CREATE INDEX "access_requests_user_idx" ON "access_requests"("user_id", "created_at");
CREATE INDEX "page_guests_workspace_idx" ON "page_guests"("workspace_id", "removed_at");
CREATE INDEX "link_index_rows_page_idx" ON "link_index_rows"("workspace_id", "page_id");
CREATE INDEX "link_index_rows_target_idx" ON "link_index_rows"("workspace_id", "target_id");
CREATE INDEX page_share_grants_principal_idx
        ON page_share_grants(principal_id);
CREATE INDEX "notification_snoozes_due_idx" ON "notification_snoozes"("redelivered_at", "cancelled_at", "until");
CREATE INDEX "streak_pauses_range_idx" ON "streak_pauses"("deleted_at", "start_date", "end_date");
CREATE INDEX "calendar_feeds_active_idx" ON "calendar_feeds"("deleted_at", "enabled");
CREATE INDEX "sync_merge_reports_at_idx" ON "sync_merge_reports"("at");
CREATE INDEX "sync_merge_conflicts_at_idx" ON "sync_merge_conflicts"("at");
CREATE UNIQUE INDEX page_learning_plans_target_idx
        ON page_learning_plans(workspace_id, target_page_id);
CREATE UNIQUE INDEX page_learning_plan_items_unique_idx
        ON page_learning_plan_items(plan_id, concept_id);
CREATE UNIQUE INDEX page_slugs_workspace_slug_idx
        ON page_slugs(workspace_id, slug);
CREATE INDEX page_slugs_page_idx ON page_slugs(page_id);
CREATE INDEX page_audit_log_page_idx ON page_audit_log(page_id, created_at);
CREATE INDEX page_audit_log_workspace_idx
        ON page_audit_log(workspace_id, created_at);
CREATE INDEX "user_sessions_actor_seen_idx" ON "user_sessions"("actor_id", "last_seen_at");
CREATE INDEX "user_sessions_actor_idx" ON "user_sessions"("actor_id");
CREATE INDEX "file_scan_states_state_idx" ON "file_scan_states"("state", "queued_at");
CREATE INDEX "file_scan_states_ws_idx" ON "file_scan_states"("workspace_id");
CREATE INDEX "step_up_proofs_session_idx" ON "step_up_proofs"("session_id", "at");
CREATE INDEX "step_up_failures_session_idx" ON "step_up_failures"("session_id", "action", "at");
CREATE INDEX "session_regions_seen_idx" ON "session_regions"("seen_at");
CREATE INDEX "session_region_challenges_session_idx" ON "session_region_challenges"("session_id", "created_at");
CREATE INDEX "vault_health_marks_ws_idx" ON "vault_health_marks"("workspace_id", "group_key");
CREATE UNIQUE INDEX page_link_annotations_link_idx
        ON page_link_annotations(page_id, source_block_id, occurrence);
CREATE INDEX page_link_annotations_workspace_idx
        ON page_link_annotations(workspace_id);
CREATE INDEX page_link_annotations_target_idx
        ON page_link_annotations(target_page_id);
CREATE INDEX "automation_rules_workspace_idx" ON "automation_rules"("workspace_id", "deleted_at");
CREATE INDEX "automation_rules_trigger_idx" ON "automation_rules"("trigger_kind", "trigger_event", "enabled");
CREATE UNIQUE INDEX "automation_runs_key_idx" ON "automation_runs" ("run_key");
CREATE INDEX "automation_runs_rule_idx" ON "automation_runs"("rule_id", "started_at");
CREATE INDEX "automation_runs_retry_idx" ON "automation_runs"("status", "next_attempt_at");
CREATE INDEX "hub_events_workspace_idx" ON "hub_events"("workspace_id", "created_at", "id");
CREATE INDEX "webhook_endpoints_workspace_idx" ON "webhook_endpoints"("workspace_id");
CREATE INDEX "webhook_deliveries_endpoint_idx" ON "webhook_deliveries"("endpoint_id", "created_at");
CREATE INDEX "webhook_deliveries_retry_idx" ON "webhook_deliveries"("status", "next_attempt_at");
CREATE UNIQUE INDEX "api_keys_prefix_idx" ON "api_keys" ("prefix");
CREATE INDEX "api_keys_workspace_idx" ON "api_keys"("workspace_id", "revoked_at");
CREATE UNIQUE INDEX "automation_notices_streak_idx" ON "automation_notices"("rule_id", "kind", "streak_key");
CREATE INDEX "automation_notices_owner_idx" ON "automation_notices"("owner_id", "dismissed_at");
CREATE INDEX "automation_messages_owner_idx" ON "automation_messages"("owner_id", "dismissed_at");
CREATE INDEX "automation_messages_rule_idx" ON "automation_messages"("rule_id", "created_at");
CREATE INDEX "export_bundles_workspace_idx" ON "export_bundles"("workspace_id", "created_at");
CREATE INDEX "export_schedule_runs_ws_idx" ON "export_schedule_runs"("workspace_id", "slot_at");
CREATE UNIQUE INDEX "course_prerequisites_pair_idx" ON "course_prerequisites"("course_id", "requires_course_id");
CREATE INDEX "course_prerequisites_requires_idx" ON "course_prerequisites"("requires_course_id");
CREATE UNIQUE INDEX "guild_invites_digest_idx" ON "guild_invites"("code_digest");
CREATE INDEX "guild_invites_guild_idx" ON "guild_invites"("guild_id");
CREATE INDEX "guild_join_requests_guild_idx" ON "guild_join_requests"("guild_id", "state");
CREATE INDEX "buddy_pairings_invitee_idx" ON "buddy_pairings"("invitee", "state");
CREATE INDEX "buddy_pairings_inviter_idx" ON "buddy_pairings"("inviter", "state");
CREATE INDEX "buddy_checks_pairing_idx" ON "buddy_peer_checks"("pairing_id", "closed_at");
CREATE INDEX "guild_mutes_guild_idx" ON "guild_mutes"("guild_id", "alias");
CREATE INDEX "guild_mod_log_guild_idx" ON "guild_mod_log"("guild_id", "at");
CREATE INDEX "shared_decks_guild_idx" ON "shared_decks"("guild_id", "removed_at");
CREATE INDEX "shared_deck_log_share_idx" ON "shared_deck_log"("share_id", "at");
CREATE INDEX "tutor_windows_alias_idx" ON "tutor_windows"("alias");
CREATE INDEX "spatial_attempts_created_idx" ON "spatial_attempts"("created_at");
CREATE INDEX "dual_coding_sketches_card_idx" ON "dual_coding_sketches"("card_id");
CREATE INDEX "template_drafts_updated_idx" ON "template_drafts"("deleted_at", "updated_at");
CREATE UNIQUE INDEX "template_releases_version_idx" ON "template_releases"("template_id", "version");
CREATE INDEX "template_install_updates_install_idx" ON "template_install_updates"("install_id", "applied_at");
CREATE INDEX "safeguarding_reports_open_idx" ON "safeguarding_reports"("resolved_at", "filed_at");
CREATE INDEX "guardian_links_learner_idx" ON "guardian_links"("learner");
CREATE INDEX "tutor_sessions_tutor_idx" ON "tutor_sessions"("tutor", "starts_at");
CREATE INDEX "tutor_sessions_learner_idx" ON "tutor_sessions"("learner", "starts_at");
CREATE INDEX "guild_reports_queue_idx" ON "guild_reports"("guild_id", "resolution", "created_at");
CREATE INDEX "guild_reports_reporter_idx" ON "guild_reports"("reporter", "item_key");
CREATE INDEX "tutor_requests_tutor_idx" ON "tutor_requests"("tutor", "state", "created_at");
CREATE INDEX "tutor_requests_learner_idx" ON "tutor_requests"("learner", "created_at");
CREATE INDEX "moderation_log_guild_idx" ON "moderation_log"("guild_id", "at");
CREATE INDEX "moderation_log_target_idx" ON "moderation_log"("target_id", "at");
CREATE INDEX "enforcement_target_idx" ON "enforcement_actions"("guild_id", "target", "kind");
CREATE INDEX "enforcement_appeal_idx" ON "enforcement_actions"("guild_id", "appeal_state");
CREATE INDEX "social_limit_lifts_target_idx" ON "social_limit_lifts"("target", "until");
CREATE INDEX "library_takedowns_item_idx" ON "library_takedowns"("item_id", "state");
CREATE INDEX "library_takedowns_guild_idx" ON "library_takedowns"("guild_id", "state");
CREATE INDEX "community_items_state_idx" ON "community_items"("state", "language");
CREATE INDEX "community_reviews_item_idx" ON "community_reviews"("item_id", "created_at");
CREATE INDEX "community_copies_item_idx" ON "community_copies"("item_id", "copier");
CREATE INDEX "community_copies_copier_idx" ON "community_copies"("copier", "created_at");
CREATE INDEX "community_reports_item_idx" ON "community_reports"("item_id", "state");
CREATE INDEX "community_reports_reporter_idx" ON "community_reports"("reporter", "state");
CREATE INDEX "group_messages_guild_idx" ON "group_messages"("guild_id", "created_at");
CREATE INDEX "message_mentions_person_idx" ON "message_mentions"("mentioned", "guild_id");
CREATE INDEX "room_codes_guild_idx" ON "room_codes"("guild_id");
CREATE INDEX "room_code_attempts_actor_idx" ON "room_code_attempts"("actor", "at");
CREATE INDEX "subject_reports_subject_idx" ON "subject_reports"("subject_kind", "subject_id", "state");
CREATE INDEX "subject_reports_reporter_idx" ON "subject_reports"("reporter", "state");
CREATE INDEX "subject_report_reads_report_idx" ON "subject_report_reads"("report_id", "read_at");
CREATE UNIQUE INDEX enrollments_course_user_idx ON enrollments(course_id, user_id);
CREATE INDEX enrollments_user_idx ON enrollments(user_id);
CREATE INDEX page_templates_workspace_idx
        ON page_templates(workspace_id, created_at);
CREATE INDEX link_index_quarantine_workspace_idx
        ON link_index_quarantine(workspace_id, quarantined_at);
CREATE INDEX assignments_course_idx ON assignments(course_id, state);
CREATE UNIQUE INDEX submissions_reference_idx ON submissions(reference);
CREATE INDEX submissions_assignment_user_idx ON submissions(assignment_id, user_id);
CREATE UNIQUE INDEX extensions_assignment_user_idx ON extensions(assignment_id, user_id);
CREATE INDEX submission_reopens_assignment_idx ON submission_reopens(assignment_id, created_at);
CREATE UNIQUE INDEX feedback_submission_idx ON feedback(submission_id);
CREATE INDEX grade_changes_submission_idx ON grade_changes(submission_id, created_at);
CREATE UNIQUE INDEX regrade_requests_submission_idx ON regrade_requests(submission_id);
CREATE UNIQUE INDEX course_scales_course_idx ON course_scales(course_id);
CREATE UNIQUE INDEX rubrics_assignment_idx ON rubrics(assignment_id);
CREATE UNIQUE INDEX attempt_marks_submission_idx ON attempt_marks(submission_id);
CREATE UNIQUE INDEX mark_reviews_marker_idx ON mark_reviews(submission_id, kind);
CREATE UNIQUE INDEX mark_adjudications_submission_idx ON mark_adjudications(submission_id);
CREATE UNIQUE INDEX assessment_releases_assignment_idx ON assessment_releases(assignment_id);
CREATE INDEX mark_corrections_submission_idx ON mark_corrections(submission_id, at);
CREATE INDEX grade_categories_course_idx ON grade_categories(course_id, sort_order);
CREATE INDEX grade_periods_course_idx ON grade_periods(course_id, from_at);
CREATE UNIQUE INDEX grade_items_assignment_idx ON grade_items(assignment_id);
CREATE UNIQUE INDEX gradebook_settings_course_idx ON gradebook_settings(course_id);
CREATE INDEX grade_history_course_idx ON grade_history(course_id, at);
CREATE INDEX accommodations_course_idx ON accommodations(course_id, user_id);
CREATE UNIQUE INDEX accommodation_reviews_item_idx
        ON accommodation_reviews(term_start, item_kind, item_id);
CREATE INDEX attempt_runs_attempt_idx ON attempt_runs(attempt_id);
CREATE UNIQUE INDEX track_course_skips_idx
        ON track_course_skips(track_id, course_id, user_id);
CREATE INDEX course_access_notices_course_idx
        ON course_access_notices(course_id, user_id);
CREATE UNIQUE INDEX "study_days_day_uq" ON "study_days" ("day");
CREATE UNIQUE INDEX "user_sessions_token_hash_uq" ON "user_sessions"("token_hash");
CREATE UNIQUE INDEX "owner_identity_singleton_uq" ON "owner_identity"("singleton");
CREATE UNIQUE INDEX "owner_pairings_code_hash_uq" ON "owner_pairings"("code_hash");
CREATE INDEX "owner_pairing_failures_at_idx" ON "owner_pairing_failures"("at");
CREATE UNIQUE INDEX "graph_presets_owner_name_uq" ON "graph_presets"("owner_id", "name");
CREATE INDEX "graph_presets_workspace_idx" ON "graph_presets"("workspace_id", "owner_id");
CREATE INDEX "link_events_workspace_time_idx" ON "link_events" ("workspace_id", "created_at");
CREATE INDEX "link_events_source_idx" ON "link_events" ("source_id");
CREATE UNIQUE INDEX "canvas_views_canvas_name_uq" ON "canvas_views" ("canvas_id", "name") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "tags_name_normalized_uq" ON "tags" ("name_normalized") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "tag_links_natural_uq" ON "tag_links" ("tag_id", "target_kind", "target_id") WHERE "deleted_at" IS NULL;
CREATE INDEX "tags_parent_idx" ON "tags"("parent_id");
CREATE INDEX "tag_links_target_idx" ON "tag_links"("target_kind", "target_id");
CREATE UNIQUE INDEX "bookmark_groups_natural_uq" ON "bookmark_groups" ("workspace_id", "user_id", "name") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "bookmarks_natural_uq" ON "bookmarks" ("workspace_id", "user_id", "kind", "target") WHERE "deleted_at" IS NULL;
CREATE INDEX "bookmarks_group_idx" ON "bookmarks"("group_id");
CREATE UNIQUE INDEX "collections_natural_uq" ON "collections" ("workspace_id", "owner_id", "name_key") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "collection_items_natural_uq" ON "collection_items" ("collection_id", "note_id") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "collection_shares_natural_uq" ON "collection_shares" ("collection_id", "principal_kind", "principal_id") WHERE "deleted_at" IS NULL;
CREATE INDEX "collection_items_note_idx" ON "collection_items"("note_id");
CREATE INDEX "collection_shares_collection_idx" ON "collection_shares"("collection_id");
CREATE INDEX "exam_profiles_archived_idx" ON "exam_profiles" ("archived_at");
CREATE UNIQUE INDEX "exam_profile_versions_profile_version_uq" ON "exam_profile_versions" ("profile_id", "version");
CREATE INDEX "exam_attempts_profile_idx" ON "exam_attempts" ("profile_id");
CREATE INDEX "exam_attempts_status_idx" ON "exam_attempts" ("status");
CREATE INDEX "exam_dates_archived_idx" ON "exam_dates"("archived_at");
CREATE INDEX "exam_dates_profile_idx" ON "exam_dates"("profile_id");
CREATE INDEX "academic_periods_calendar_idx" ON "academic_periods" ("calendar_id");
CREATE UNIQUE INDEX "academic_calendar_versions_calendar_version_uq" ON "academic_calendar_versions" ("calendar_id", "version");
CREATE INDEX "exam_packs_profile_idx" ON "exam_packs" ("profile_id");
CREATE INDEX "exam_packs_state_idx" ON "exam_packs" ("state");
CREATE INDEX "page_relations_other_idx" ON "page_relations" ("other_id");
CREATE INDEX "page_status_ws_idx" ON "page_status" ("workspace_id", "status_key");
CREATE INDEX "page_approval_requests_page_idx" ON "page_approval_requests" ("page_id", "state");
CREATE INDEX "review_votes_user_idx" ON "review_votes" ("user_id");
CREATE UNIQUE INDEX "marketplace_listings_listing_uq" ON "marketplace_listings" ("listing_id");
CREATE UNIQUE INDEX "marketplace_installs_listing_uq" ON "marketplace_installs" ("listing_id");
CREATE UNIQUE INDEX "design_versions_design_version_uq" ON "design_versions" ("design_id", "version");
CREATE UNIQUE INDEX "designer_layouts_layout_id_uq" ON "designer_layouts" ("layout_id");
CREATE INDEX "designer_layouts_surface_idx" ON "designer_layouts" ("surface", "position");
CREATE INDEX course_announcements_course_idx
        ON course_announcements (course_id, posted_at);
CREATE INDEX completion_audits_course_idx
        ON completion_audits (course_id, ran_at);
CREATE INDEX certificate_audit_log_course_idx
        ON certificate_audit_log (course_id, at);
CREATE UNIQUE INDEX learner_record_notices_course_user_idx
        ON learner_record_notices (course_id, user_id);
CREATE INDEX certificate_history_cert_idx
        ON certificate_history (certificate_id, recorded_at);
CREATE INDEX certificate_history_code_idx ON certificate_history (code);
CREATE INDEX recertification_runs_state_idx
        ON recertification_runs (state, started_at);
CREATE INDEX "deletion_log_deleted_at_idx" ON "deletion_log" ("deleted_at");
CREATE UNIQUE INDEX "trusted_peers_device_uq" ON "trusted_peers" ("device_id");
CREATE UNIQUE INDEX "saved_searches_name_key_uq" ON "saved_searches" ("name_key") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "capture_rules_rule_key_uq" ON "capture_rules" ("rule_key") WHERE "deleted_at" IS NULL;
CREATE INDEX "capture_rule_log_capture_idx" ON "capture_rule_log" ("capture_id");
CREATE UNIQUE INDEX "paired_devices_device_uq" ON "paired_devices" ("device_id");
CREATE UNIQUE INDEX journal_reflections_week_prompt_idx
        ON journal_reflections (week_start, prompt_index);
CREATE UNIQUE INDEX "analogy_progress_suite_uq" ON "analogy_progress" ("suite_id");
CREATE INDEX "srl_sessions_owner_started_idx" ON "srl_sessions" ("owner_id", "started_at");
CREATE INDEX page_template_versions_workspace_idx
        ON page_template_versions(workspace_id, created_at);
CREATE INDEX nav_pins_actor_idx ON nav_pins(workspace_id, actor_id, position);
CREATE UNIQUE INDEX "mention_ignores_uq" ON "mention_ignores" ("workspace_id", "source_page_id", "target_page_id", "scope", "match_text");
CREATE INDEX "mention_ignores_source_idx" ON "mention_ignores" ("workspace_id", "source_page_id");
CREATE UNIQUE INDEX "widget_presets_preset_id_uq" ON "widget_presets" ("preset_id");
CREATE INDEX "widget_presets_widget_idx" ON "widget_presets" ("widget", "position");
CREATE UNIQUE INDEX "library_reports_report_id_uq" ON "library_reports" ("report_id");
CREATE UNIQUE INDEX "library_reports_one_per_key_uq" ON "library_reports" ("item_id", "reporter_key");
CREATE INDEX "library_reports_item_idx" ON "library_reports" ("item_id", "created_at");
CREATE UNIQUE INDEX "library_actions_action_id_uq" ON "library_actions" ("action_id");
CREATE INDEX "library_actions_item_idx" ON "library_actions" ("item_id", "created_at");
CREATE UNIQUE INDEX "template_packs_pack_id_uq" ON "template_packs" ("pack_id");
CREATE UNIQUE INDEX "template_pack_items_pack_item_uq" ON "template_pack_items" ("pack_id", "item_id");
CREATE INDEX "template_pack_items_local_idx" ON "template_pack_items" ("local_id");
CREATE UNIQUE INDEX "focus_blocklist_pattern_uq" ON "focus_blocklist" ("pattern", "scope");
CREATE UNIQUE INDEX "focus_blocklist_hits_host_uq" ON "focus_blocklist_hits" ("host");
CREATE INDEX "scenes_sort_idx" ON "scenes"("sort_order");
CREATE INDEX "scene_slots_scene_idx" ON "scene_slots"("scene_id");
CREATE INDEX "mixer_presets_created_idx" ON "mixer_presets"("created_at");
CREATE INDEX "focus_navigation_decisions_time_idx" ON "focus_navigation_decisions"("decided_at");
CREATE INDEX "history_purges_workspace_idx" ON "history_purges"("workspace_id", "created_at");
CREATE UNIQUE INDEX "vault_key_records_vault_method_uq" ON "vault_key_records" ("vault_id", "method");
CREATE INDEX "vault_shred_log_at_idx" ON "vault_shred_log" ("at");
CREATE INDEX "plan_change_requests_ws_idx" ON "plan_change_requests" ("workspace_id", "created_at");
CREATE UNIQUE INDEX "plan_change_requests_open_uq" ON "plan_change_requests" ("workspace_id", "member_id", "limit_key") WHERE "state" = 'open';
CREATE INDEX "study_sessions_started_idx" ON "study_sessions" ("started_at");
CREATE INDEX "study_sessions_block_idx" ON "study_sessions" ("block_id");
CREATE INDEX "study_session_edits_session_idx" ON "study_session_edits" ("session_id");
CREATE UNIQUE INDEX "capture_auto_tag_patterns_key_uq" ON "capture_auto_tag_patterns" ("pattern_key") WHERE "deleted_at" IS NULL;
CREATE INDEX "idx_one_time_secrets_owner" ON "one_time_secrets" ("owner_id");
CREATE INDEX "tutor_practice_sessions_owner_card_idx" ON "tutor_practice_sessions"("owner_id", "card_id", "last_turn_at");
CREATE INDEX "tutor_practice_sessions_owner_topic_idx" ON "tutor_practice_sessions"("owner_id", "topic_key", "last_turn_at");
CREATE UNIQUE INDEX "weakness_snapshots_owner_day_idx" ON "weakness_snapshots" ("owner_id", "day");
CREATE INDEX "practice_studio_sessions_owner_started_idx" ON "practice_studio_sessions" ("owner_id", "started_at");
CREATE INDEX "practice_studio_sessions_owner_studio_idx" ON "practice_studio_sessions" ("owner_id", "studio");
CREATE UNIQUE INDEX "practice_studio_attempts_session_seq_uq" ON "practice_studio_attempts" ("session_id", "seq");
CREATE INDEX "tutor_request_counters_req_idx" ON "tutor_request_counters"("request_id", "created_at");
CREATE INDEX "tutor_stops_tutor_idx" ON "tutor_stops"("tutor", "stopped_at");
CREATE INDEX "tutor_blocks_learner_idx" ON "tutor_blocks"("learner");
CREATE INDEX "course_imports_created_idx" ON "course_imports" ("created_at");
CREATE UNIQUE INDEX "planned_blocks_date_start_idx" ON "planned_blocks" ("date", "start_minute");
CREATE UNIQUE INDEX "exam_plan_accepts_exam_uq" ON "exam_plan_accepts" ("exam_id");
CREATE UNIQUE INDEX "saved_exam_plans_exam_uq" ON "saved_exam_plans" ("exam_id");
CREATE INDEX "prep_plan_versions_exam_idx" ON "prep_plan_versions" ("exam_id", "created_at");
CREATE UNIQUE INDEX "idea_links_edge_uq" ON "idea_links"("from_idea_id", "to_idea_id", "type");
CREATE INDEX "ideas_project_idx" ON "ideas"("project_id");
CREATE INDEX "projects_idea_idx" ON "projects"("idea_id");
CREATE INDEX "quick_captures_client_idx" ON "quick_captures" ("client_id");
CREATE UNIQUE INDEX "ink_pages_key_uq" ON "ink_pages" ("page_key");
CREATE INDEX "ink_pages_owner_idx" ON "ink_pages" ("owner_type", "owner_id");
CREATE UNIQUE INDEX "ink_strokes_key_uq" ON "ink_strokes" ("page_key", "stroke_key");
CREATE INDEX "ink_strokes_page_seq_idx" ON "ink_strokes" ("page_key", "seq");
CREATE UNIQUE INDEX "ink_presets_key_uq" ON "ink_presets" ("user_id", "preset_key") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "reader_highlights_key_uq" ON "reader_highlights" ("highlight_key");
CREATE INDEX "reader_highlights_source_idx" ON "reader_highlights" ("source_id", "block_path");
CREATE UNIQUE INDEX "reading_positions_doc_actor_uq" ON "reading_positions" ("document_id", "actor_id");
CREATE INDEX "reading_positions_actor_updated_idx" ON "reading_positions" ("actor_id", "updated_at");
CREATE UNIQUE INDEX "reading_bookmarks_key_uq" ON "reading_bookmarks" ("bookmark_key");
CREATE INDEX "reading_bookmarks_doc_idx" ON "reading_bookmarks" ("document_id", "page");
CREATE UNIQUE INDEX "pdf_pages_doc_page_uq" ON "pdf_pages" ("document_id", "page");
CREATE UNIQUE INDEX "presence_sessions_tab_uq" ON "presence_sessions" ("page_id", "user_id", "device_id", "tab_id");
CREATE INDEX "presence_sessions_page_seen_idx" ON "presence_sessions" ("page_id", "last_seen_at");
CREATE UNIQUE INDEX "collab_ops_key_uq" ON "collab_ops" ("page_id", "op_key");
CREATE INDEX "collab_ops_page_idx" ON "collab_ops" ("page_id", "id");
CREATE INDEX "comment_inbox_state_thread_idx" ON "comment_inbox_state"("thread_id");
CREATE INDEX "comment_page_watches_page_idx" ON "comment_page_watches"("page_id");
CREATE INDEX "comment_reports_comment_idx" ON "comment_reports"("comment_id");
CREATE INDEX "comment_reactions_comment_idx" ON "comment_reactions"("comment_id");
CREATE UNIQUE INDEX "sites_public_id_uq" ON "sites" ("public_id");
CREATE INDEX "sites_workspace_idx" ON "sites" ("workspace_id", "deleted_at");
CREATE UNIQUE INDEX "site_assets_path_uq" ON "site_assets" ("site_id", "path");
CREATE UNIQUE INDEX "inbound_endpoints_token_idx" ON "inbound_endpoints" ("path_token_hash");
CREATE INDEX "inbound_endpoints_workspace_idx" ON "inbound_endpoints" ("workspace_id");
CREATE INDEX "platform_intake_log_at_idx" ON "platform_intake_log" ("at");
CREATE UNIQUE INDEX "pdf_outline_doc_uq" ON "pdf_outline" ("document_id");
CREATE UNIQUE INDEX "pdf_reading_order_version_uq"
      ON "pdf_reading_order" ("document_id", "page", "version");
CREATE UNIQUE INDEX "discovered_peers_instance_uq" ON "discovered_peers" ("service_type", "instance_name");
CREATE INDEX "discovered_peers_last_seen_idx" ON "discovered_peers" ("last_seen");
CREATE INDEX "sync_sessions_peer_ended_idx" ON "sync_sessions" ("peer_id", "ended_at");
CREATE INDEX "sync_sessions_ended_idx" ON "sync_sessions" ("ended_at");
CREATE INDEX "sync_events_at_idx" ON "sync_events" ("at");
CREATE INDEX "sync_events_subject_idx" ON "sync_events" ("subject_table", "subject_id");
CREATE INDEX "sync_conflicts_unresolved_idx" ON "sync_conflicts" ("resolved_at", "created_at");
CREATE UNIQUE INDEX "published_pages_token_hash_uq" ON "published_pages" ("token_hash");
CREATE INDEX "published_pages_workspace_idx" ON "published_pages" ("workspace_id", "revoked_at");
CREATE INDEX "published_pages_parent_idx" ON "published_pages" ("parent_publication");
CREATE INDEX "page_reports_token_time_idx" ON "page_reports" ("token_hash", "created_at");
CREATE INDEX "page_reports_page_idx" ON "page_reports" ("page_id");
CREATE UNIQUE INDEX "calendar_feed_tokens_hash_uq" ON "calendar_feed_tokens" ("token_hash");
CREATE INDEX "workspace_members_actor_idx" ON "workspace_members"("workspace_id", "actor_id");
CREATE UNIQUE INDEX "invite_rate_counters_pk"
      ON "invite_rate_counters" ("scope", "scope_id", "window_start");
CREATE UNIQUE INDEX "workspace_members_ws_handle_idx" ON "workspace_members"("workspace_id", "handle");
CREATE INDEX "workspace_pages_owner_idx" ON "workspace_pages" ("workspace_id", "owner_principal_id");
CREATE INDEX course_pass_mark_audit_course_idx
        ON course_pass_mark_audit (course_id, at);
CREATE INDEX course_teachers_course_idx
        ON course_teachers (course_id, removed_at);
CREATE INDEX course_teachers_teacher_idx
        ON course_teachers (teacher_id);
CREATE INDEX course_teacher_audit_course_idx
        ON course_teacher_audit (course_id, at);
CREATE INDEX "question_banks_owner_idx" ON "question_banks"("owner_id");
CREATE UNIQUE INDEX "question_bank_items_key_idx" ON "question_bank_items"("bank_id", "item_key");
CREATE UNIQUE INDEX "question_bank_versions_idx" ON "question_bank_versions"("bank_id", "version");
CREATE INDEX "authoring_log_course_idx" ON "authoring_log" ("course_id", "at");
CREATE INDEX "card_content_versions_card_idx" ON "card_content_versions" ("card_id", "created_at");
CREATE UNIQUE INDEX "saved_selections_name_idx" ON "saved_selections" ("name");
CREATE INDEX "tutor_stop_notices_learner_idx" ON "tutor_stop_notices" ("learner", "sent_at");
CREATE INDEX "site_pages_language_idx" ON "site_pages"("site_id", "language");
CREATE INDEX "form_submissions_partial_idx" ON "form_submissions"("form_id", "partial");
CREATE INDEX "review_requests_page_idx" ON "review_requests"("page_id", "state");
CREATE INDEX "review_requests_assignee_idx" ON "review_requests"("assignee_id", "state");
CREATE INDEX page_grant_changes_page_idx
        ON page_grant_changes (page_id, at);
CREATE INDEX page_block_edits_page_idx ON page_block_edits (page_id, at);
CREATE INDEX peer_review_rounds_page_idx
        ON peer_review_rounds (page_id, created_at);
CREATE INDEX peer_review_scores_round_idx ON peer_review_scores (round_id, status);
CREATE INDEX page_turn_ins_assignment_idx
        ON page_turn_ins (assignment_id, submitted_at);
CREATE INDEX page_turn_ins_page_idx ON page_turn_ins (page_id, submitted_at);
CREATE INDEX page_workspace_presence_active_idx
        ON page_workspace_presence (workspace_id, removed_at);
CREATE INDEX "workspace_audit_log_ws_action_idx" ON "workspace_audit_log"("workspace_id", "action", "at");
CREATE UNIQUE INDEX "audit_saved_filters_name_uq" ON "audit_saved_filters"("workspace_id", "principal_id", "name");
CREATE TRIGGER "workspace_audit_log_no_update"
        BEFORE UPDATE ON "workspace_audit_log"
        BEGIN
          SELECT RAISE(ABORT, 'workspace_audit_log is append-only');
        END;
CREATE TRIGGER "workspace_audit_log_no_young_delete"
        BEFORE DELETE ON "workspace_audit_log"
        WHEN OLD."at" > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')
        BEGIN
          SELECT RAISE(ABORT, 'workspace_audit_log events younger than the minimum retention cannot be deleted');
        END;
CREATE UNIQUE INDEX "access_grants_principal_uq" ON "access_grants"("workspace_id", "page_id", "principal_kind", "principal_id");
CREATE INDEX "access_grants_page_idx" ON "access_grants"("workspace_id", "page_id");
CREATE UNIQUE INDEX "access_links_hash_uq" ON "access_links"("token_hash");
CREATE INDEX "access_links_page_idx" ON "access_links"("workspace_id", "page_id");
CREATE INDEX "form_response_identities_key_idx" ON "form_response_identities"("form_id", "identity_key");
CREATE INDEX "form_attempts_form_idx" ON "form_attempts"("form_id", "started_at");
CREATE INDEX "card_reports_channel_state_idx" ON "card_reports" ("channel_id", "state");
CREATE INDEX "card_reports_source_idx" ON "card_reports" ("channel_id", "source_key");
CREATE INDEX "lesson_progress_lesson_idx" ON "lesson_progress"("lesson_id");
CREATE UNIQUE INDEX "lesson_progress_user_lesson_idx" ON "lesson_progress"("user_id", "lesson_id");
CREATE INDEX "marketplace_moderators_granted_idx" ON "marketplace_moderators" ("granted_at");
CREATE INDEX page_search_index_workspace_idx
        ON page_search_index (workspace_id, page_id);
CREATE INDEX "page_search_index_scope_idx" ON "page_search_index"("workspace_id", "visibility_scope", "trashed");
CREATE INDEX "annotation_log_annotation_idx" ON "annotation_log" ("annotation_id", "id");
CREATE INDEX "annotation_log_source_idx" ON "annotation_log" ("source_id", "id");
CREATE INDEX "highlight_trash_expires_idx" ON "highlight_trash" ("expires_at");
CREATE INDEX "page_workspace_members_principal_idx" ON "page_workspace_members"("principal_id");
CREATE UNIQUE INDEX "share_links_token_idx" ON "share_links" ("token_hash");
CREATE INDEX "share_links_page_idx" ON "share_links" ("page_id");
CREATE INDEX "site_nav_items_site_idx" ON "site_nav_items" ("site_id", "language", "position");
CREATE INDEX "collab_sessions_page_idx" ON "collab_sessions"("page_id", "started_at");
CREATE UNIQUE INDEX "notification_routes_uq" ON "notification_routes"("owner_id", "content_kind", "content_key");
CREATE INDEX "notification_routes_owner_idx" ON "notification_routes"("owner_id", "updated_at");
CREATE INDEX "capture_sources_url_key_idx" ON "capture_sources" ("url_key");
CREATE UNIQUE INDEX "capture_merges_key_uq" ON "capture_merges" ("merge_key");
CREATE INDEX "digest_runs_user_idx" ON "digest_runs"("user_id", "period_end");
CREATE INDEX "review_rules_page_idx" ON "review_rules"("page_id");
CREATE INDEX "review_approvals_page_idx" ON "review_approvals"("page_id", "version_hash");
CREATE INDEX "review_approvals_rule_idx" ON "review_approvals"("rule_id", "reviewer_id");
CREATE INDEX "digest_deliveries_user_idx" ON "digest_deliveries"("user_id", "event_key");
CREATE UNIQUE INDEX "reading_doc_positions_doc_actor_uq" ON "reading_doc_positions" ("document_id", "actor_id");
CREATE INDEX "reading_doc_positions_actor_updated_idx" ON "reading_doc_positions" ("actor_id", "updated_at");
CREATE UNIQUE INDEX "reading_book_pages_ordinal_idx" ON "reading_book_pages" ("source_id", "ordinal");
CREATE UNIQUE INDEX "deck_presets_preset_key_idx"
         ON "deck_presets" ("preset_key");
CREATE UNIQUE INDEX "certificates_course_user_idx" ON "certificates" ("course_id", "user_id");
CREATE INDEX "session_notes_session_idx" ON "session_notes" ("session_id", "created_at");
CREATE INDEX "session_followups_session_idx" ON "session_followups" ("session_id", "created_at");
CREATE INDEX "session_followups_learner_idx" ON "session_followups" ("learner", "state");
CREATE INDEX "deck_change_log_deck_idx" ON "deck_change_log" ("deck_id", "created_at");
CREATE INDEX terms_workspace_idx ON terms (workspace_id, updated_at);
CREATE INDEX terms_document_idx ON terms (workspace_id, document_id);
CREATE INDEX terms_course_idx ON terms (workspace_id, course_id);
CREATE UNIQUE INDEX invoices_number_idx ON invoices (workspace_id, number);
CREATE INDEX invoices_workspace_idx ON invoices (workspace_id, issued_at);
CREATE INDEX "party_raids_event_idx" ON "party_raids" ("event_id");
CREATE INDEX "course_share_links_course_idx" ON "course_share_links" ("course_id");
CREATE INDEX "theme_collections_owner_idx" ON "theme_collections" ("owner_kind", "owner_id");
CREATE UNIQUE INDEX "reminder_catchup_acks_key_idx"
         ON "reminder_catchup_acks" ("reminder_key", "due_at");
CREATE INDEX "reminder_catchup_acks_ack_idx" ON "reminder_catchup_acks"("acknowledged_at");
CREATE INDEX "exam_profiles_workspace_idx" ON "exam_profiles"("workspace_id", "archived_at");
CREATE INDEX "exam_attempts_workspace_profile_idx" ON "exam_attempts"("workspace_id", "profile_id");
CREATE INDEX "exam_attempts_workspace_status_idx" ON "exam_attempts"("workspace_id", "status");
CREATE INDEX "exam_packs_workspace_idx" ON "exam_packs"("workspace_id", "state");
CREATE INDEX invoice_settlements_invoice_idx
        ON invoice_settlements (workspace_id, invoice_id, recorded_at);
CREATE UNIQUE INDEX "online_themes_theme_id_idx" ON "online_themes"("theme_id");
CREATE INDEX "capture_inputs_expiry_idx" ON "capture_inputs"("expires_at");
CREATE INDEX "capture_merge_log_kept_idx" ON "capture_merge_log"("kept_item_id");
CREATE UNIQUE INDEX "workspace_vault_epochs_ws_epoch_uq" ON "workspace_vault_epochs" ("workspace_id", "epoch");
CREATE UNIQUE INDEX "workspace_key_wraps_uq" ON "workspace_key_wraps" ("workspace_id", "custodian_id", "device_id", "epoch");
CREATE INDEX "workspace_key_wraps_ws_custodian_idx" ON "workspace_key_wraps" ("workspace_id", "custodian_id");
CREATE INDEX tax_exemption_claims_workspace_idx
        ON tax_exemption_claims (workspace_id, created_at);
CREATE UNIQUE INDEX "capture_mail_addresses_local_idx" ON "capture_mail_addresses"("local_part");
CREATE INDEX "capture_mail_messages_received_idx" ON "capture_mail_messages"("received_at");
CREATE INDEX "capture_mail_held_open_idx" ON "capture_mail_held"("released_at", "deleted_at");
CREATE INDEX "capture_mail_events_at_idx" ON "capture_mail_events"("at");
CREATE INDEX automation_run_drops_workspace_idx
        ON automation_run_drops (workspace_id, period_start);
CREATE UNIQUE INDEX automation_run_drops_key_idx
        ON automation_run_drops (run_key);
CREATE TRIGGER "workspace_page_bodies_vault_epoch_ins"
        AFTER INSERT ON "workspace_page_bodies"
        FOR EACH ROW
        WHEN NEW."vault_epoch" = 1
        BEGIN
          UPDATE "workspace_page_bodies" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = (SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")), 1) WHERE "page_id" = NEW."page_id";
        END;
CREATE TRIGGER "workspace_page_bodies_vault_epoch_upd"
          AFTER UPDATE OF "blocks", "legacy_content" ON "workspace_page_bodies"
          FOR EACH ROW
          WHEN NEW."vault_epoch" = OLD."vault_epoch"
          BEGIN
            UPDATE "workspace_page_bodies" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = (SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")), 1) WHERE "page_id" = NEW."page_id";
          END;
CREATE TRIGGER "workspace_blocks_vault_epoch_ins"
        AFTER INSERT ON "workspace_blocks"
        FOR EACH ROW
        WHEN NEW."vault_epoch" = 1
        BEGIN
          UPDATE "workspace_blocks" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = (SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")), 1) WHERE "page_id" = NEW."page_id" AND "id" = NEW."id";
        END;
CREATE TRIGGER "workspace_blocks_vault_epoch_upd"
          AFTER UPDATE OF "props", "text" ON "workspace_blocks"
          FOR EACH ROW
          WHEN NEW."vault_epoch" = OLD."vault_epoch"
          BEGIN
            UPDATE "workspace_blocks" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = (SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")), 1) WHERE "page_id" = NEW."page_id" AND "id" = NEW."id";
          END;
CREATE TRIGGER "workspace_canvases_vault_epoch_ins"
        AFTER INSERT ON "workspace_canvases"
        FOR EACH ROW
        WHEN NEW."vault_epoch" = 1
        BEGIN
          UPDATE "workspace_canvases" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = NEW."workspace_id"), 1) WHERE "id" = NEW."id";
        END;
CREATE TRIGGER "workspace_canvases_vault_epoch_upd"
          AFTER UPDATE OF "doc" ON "workspace_canvases"
          FOR EACH ROW
          WHEN NEW."vault_epoch" = OLD."vault_epoch"
          BEGIN
            UPDATE "workspace_canvases" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = NEW."workspace_id"), 1) WHERE "id" = NEW."id";
          END;
CREATE TRIGGER "workspace_files_vault_epoch_ins"
        AFTER INSERT ON "workspace_files"
        FOR EACH ROW
        WHEN NEW."vault_epoch" = 1
        BEGIN
          UPDATE "workspace_files" SET "vault_epoch" = COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = NEW."workspace_id"), 1) WHERE "id" = NEW."id";
        END;
CREATE INDEX "exam_blueprints_workspace_idx" ON "exam_blueprints"("workspace_id", "retired_at");
CREATE UNIQUE INDEX "exam_date_reminders_key_idx" ON "exam_date_reminders"("exam_date_id", "reminder_key");
CREATE INDEX "exam_date_reminders_state_due_idx" ON "exam_date_reminders"("state", "due_at");
CREATE INDEX "exam_integrity_events_attempt_idx" ON "exam_integrity_events"("attempt_id");
CREATE INDEX "exam_integrity_events_attempt_kind_idx" ON "exam_integrity_events"("attempt_id", "kind");
CREATE INDEX "exam_integrity_events_workspace_idx" ON "exam_integrity_events"("workspace_id");
CREATE UNIQUE INDEX "exam_oral_answers_attempt_card_uq" ON "exam_oral_answers"("attempt_id", "card_id");
CREATE INDEX "exam_oral_answers_workspace_idx" ON "exam_oral_answers"("workspace_id");
CREATE INDEX "exam_question_flags_attempt_idx" ON "exam_question_flags"("attempt_id");
CREATE INDEX "exam_question_flags_workspace_idx" ON "exam_question_flags"("workspace_id");
CREATE INDEX "exam_disputes_attempt_idx" ON "exam_disputes"("attempt_id");
CREATE INDEX "exam_disputes_workspace_state_idx" ON "exam_disputes"("workspace_id", "state");
CREATE INDEX "exam_dispute_decisions_dispute_idx" ON "exam_dispute_decisions"("dispute_id");
CREATE UNIQUE INDEX "exam_certificates_code_uq" ON "exam_certificates"("code");
CREATE INDEX "exam_certificates_attempt_idx" ON "exam_certificates"("attempt_id");
CREATE INDEX "exam_certificates_workspace_idx" ON "exam_certificates"("workspace_id");
CREATE UNIQUE INDEX "capture_queue_client_uq" ON "capture_queue"("account", "client_id");
CREATE INDEX "capture_queue_order_idx" ON "capture_queue"("account", "state", "queued_at");
CREATE UNIQUE INDEX "capture_attachments_client_uq" ON "capture_attachments"("client_id");
CREATE INDEX "capture_attachments_capture_idx" ON "capture_attachments"("capture_id");
CREATE UNIQUE INDEX "workspace_terms_ws_version_idx" ON "workspace_terms"("workspace_id", "version");
CREATE UNIQUE INDEX "workspace_terms_acc_member_idx" ON "workspace_terms_acceptances"("workspace_id", "member_id", "version");
CREATE UNIQUE INDEX "limit_warning_ledger_ws_key_idx" ON "limit_warning_ledger"("workspace_id", "limit_key");
CREATE INDEX "invite_mail_events_ws_invite_idx" ON "invite_mail_events"("workspace_id", "invite_id");
CREATE UNIQUE INDEX ink_search_optin_owner_uq
        ON ink_search_optin (owner_type, owner_id);
CREATE INDEX ink_recognized_pages_owner_idx
        ON ink_recognized_pages (owner_type, owner_id);
CREATE INDEX "course_changelog_course_idx" ON "course_changelog_entries"("workspace_id", "course_id", "edition", "at");
CREATE UNIQUE INDEX "course_release_notes_edition_uq" ON "course_release_notes"("workspace_id", "course_id", "edition");
CREATE INDEX "course_feedback_course_idx" ON "course_feedback_notes"("workspace_id", "course_id", "at");
CREATE INDEX "course_feedback_learner_idx" ON "course_feedback_notes"("workspace_id", "learner_id", "at");
CREATE UNIQUE INDEX "course_feedback_replies_note_uq" ON "course_feedback_replies"("workspace_id", "note_id");
CREATE INDEX "course_feedback_issues_unit_idx" ON "course_feedback_issues"("workspace_id", "course_id", "unit_id");
CREATE INDEX "item_reports_item_idx" ON "item_reports"("workspace_id", "item_id", "at");
CREATE INDEX "item_reports_state_idx" ON "item_reports"("workspace_id", "state", "at");
CREATE UNIQUE INDEX "item_corrections_report_uq" ON "item_corrections"("workspace_id", "from_report_id");
CREATE UNIQUE INDEX "plan_shares_token_uq" ON "plan_shares"("token_hash");
CREATE INDEX "plan_shares_plan_idx" ON "plan_shares"("plan_id");
CREATE INDEX "plan_shares_owner_idx" ON "plan_shares"("owner_id");
CREATE INDEX "plan_share_invites_share_idx" ON "plan_share_invites"("share_id");
CREATE INDEX "db_property_conversions_db_idx" ON "db_property_conversions"("workspace_id", "database_id", "at");
CREATE UNIQUE INDEX workspace_subscriptions_workspace_uq
        ON workspace_subscriptions (workspace_id);
CREATE UNIQUE INDEX "ink_regions_key_uq" ON "ink_regions" ("page_key", "region_key");
CREATE INDEX "ink_regions_page_idx" ON "ink_regions" ("page_key");
CREATE INDEX "operator_actions_at_idx" ON "operator_actions"("at");
CREATE INDEX "operator_actions_target_idx" ON "operator_actions"("target", "at");
CREATE INDEX capture_source_snapshots_expiry_idx
        ON capture_source_snapshots (snapshot_expires_at);
CREATE INDEX capture_snapshot_purges_capture_idx
        ON capture_snapshot_purges (capture_id);
CREATE INDEX "source_trash_expires_idx" ON "source_trash" ("expires_at");
CREATE INDEX "source_trash_source_idx" ON "source_trash" ("source_id");
CREATE UNIQUE INDEX audio_pack_versions_key_uq
        ON audio_pack_versions (pack_id, version);
CREATE INDEX vault_at_rest_log_started_idx ON vault_at_rest_log(started_at);
CREATE INDEX "plan_copies_owner_idx" ON "plan_copies"("owner_id");
CREATE INDEX "placement_results_user_course_idx" ON "placement_results"("user_id", "course_id", "created_at");
CREATE INDEX page_relation_edges_target_idx
        ON page_relation_edges(workspace_id, target_id);
CREATE INDEX "external_link_checks_host_idx" ON "external_link_checks"("workspace_id", "host", "checked_at");
CREATE INDEX settings_sync_writes_at_idx
        ON settings_sync_writes (account_id, at);
CREATE INDEX "page_text_layers_page_idx" ON "page_text_layers" ("page_id");
CREATE INDEX "page_text_layers_stale_idx" ON "page_text_layers" ("stale_at_ms");
CREATE INDEX import_batches_user_idx ON import_batches (user_id, created_at);
CREATE INDEX task_items_import_batch_idx ON task_items (import_batch_id);
CREATE INDEX course_questions_lesson_idx ON course_questions (lesson_id, created_at);
CREATE INDEX course_questions_course_idx ON course_questions (course_id, created_at);
CREATE INDEX course_questions_author_idx ON course_questions (author_id);
CREATE INDEX course_answers_question_idx ON course_answers (question_id, created_at);
CREATE UNIQUE INDEX course_answers_one_accepted_uq
        ON course_answers (question_id) WHERE "accepted" = 1;
CREATE UNIQUE INDEX discussion_removals_item_uq
        ON discussion_removals (item_id, item_kind);
CREATE INDEX discussion_removals_course_idx
        ON discussion_removals (course_id, created_at);
CREATE UNIQUE INDEX discussion_appeals_removal_uq
        ON discussion_appeals (removal_id);
CREATE INDEX discussion_appeals_course_idx
        ON discussion_appeals (course_id, asked_at);
CREATE UNIQUE INDEX discussion_reports_reporter_uq
        ON discussion_reports (item_id, item_kind, reporter_id);
CREATE INDEX discussion_reports_course_idx
        ON discussion_reports (course_id, resolved_at);
CREATE TRIGGER fts_course_discussion_question_ai AFTER INSERT ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = new.id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = new.id AND q.removed_at IS NULL;
    END;
CREATE TRIGGER fts_course_discussion_question_au AFTER UPDATE ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = new.id AND q.removed_at IS NULL;
    END;
CREATE TRIGGER fts_course_discussion_question_ad AFTER DELETE ON course_questions BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.id;
    END;
CREATE TRIGGER fts_course_discussion_answer_ai AFTER INSERT ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = new.question_id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = new.question_id AND q.removed_at IS NULL;
    END;
CREATE TRIGGER fts_course_discussion_answer_au AFTER UPDATE ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.question_id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = old.question_id AND q.removed_at IS NULL;
      DELETE FROM fts_course_discussion WHERE ref = new.question_id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = new.question_id AND q.removed_at IS NULL;
    END;
CREATE TRIGGER fts_course_discussion_answer_ad AFTER DELETE ON course_answers BEGIN
      DELETE FROM fts_course_discussion WHERE ref = old.question_id;
      
      INSERT INTO fts_course_discussion(ref, course, text)
      SELECT q.id, q.course_id,
             q.body || ' ' || coalesce((
               SELECT group_concat(a.body) FROM course_answers a
               WHERE a.question_id = q.id AND a.removed_at IS NULL
             ), '')
      FROM course_questions q
      WHERE q.id = old.question_id AND q.removed_at IS NULL;
    END;
CREATE INDEX "workspace_page_aliases_page_idx" ON "workspace_page_aliases"("workspace_id", "page_id");
CREATE INDEX "workspace_page_aliases_normalized_idx" ON "workspace_page_aliases"("workspace_id", "normalized");
CREATE INDEX "link_index_rows_card_idx" ON "link_index_rows"("workspace_id", "target_kind", "target_id");
CREATE UNIQUE INDEX skill_subjects_user_name_idx
        ON skill_subjects (user_id, normalized_name);
CREATE UNIQUE INDEX skill_graph_nodes_title_idx
        ON skill_graph_nodes (subject_id, normalized_title);
CREATE INDEX skill_graph_nodes_subject_idx ON skill_graph_nodes (subject_id);
CREATE UNIQUE INDEX skill_graph_edges_pair_idx
        ON skill_graph_edges (subject_id, from_node_id, to_node_id);
CREATE INDEX skill_graph_edges_subject_idx ON skill_graph_edges (subject_id);
CREATE UNIQUE INDEX `achievements_key_idx` ON `achievements` (`key`);
CREATE INDEX `arena_runs_user_idx` ON `arena_runs` (`user_id`);
CREATE INDEX `arena_runs_created_idx` ON `arena_runs` (`created_at`);
CREATE INDEX `arena_sessions_user_idx` ON `arena_sessions` (`user_id`);
CREATE INDEX `arena_sessions_status_idx` ON `arena_sessions` (`status`);
CREATE INDEX `cards_due_idx` ON `cards` (`due`);
CREATE INDEX `cards_deck_idx` ON `cards` (`deck_id`);
CREATE INDEX `cards_state_idx` ON `cards` (`state`);
CREATE UNIQUE INDEX `cards_source_key_idx` ON `cards` (`source_key`);
CREATE UNIQUE INDEX `certificates_code_idx` ON `certificates` (`code`);
CREATE INDEX `channel_proposals_channel_idx` ON `channel_proposals` (`channel_id`, `status`);
CREATE UNIQUE INDEX `context_goals_label_place_idx` ON `context_goals` (`label`, `place`);
CREATE UNIQUE INDEX `context_sessions_start_place_idx` ON `context_sessions` (`started_at`, `place`);
CREATE INDEX `context_sessions_started_idx` ON `context_sessions` (`started_at`);
CREATE INDEX `course_exam_attempts_course_idx` ON `course_exam_attempts` (`course_id`);
CREATE INDEX `course_project_stages_course_idx` ON `course_project_stages` (`course_id`);
CREATE UNIQUE INDEX `course_project_stages_key_idx` ON `course_project_stages` (`course_id`, `project_slug`, `stage_slug`);
CREATE UNIQUE INDEX `courses_slug_idx` ON `courses` (`slug`);
CREATE UNIQUE INDEX `decks_name_idx` ON `decks` (`name`);
CREATE UNIQUE INDEX `distraction_name_idx` ON `distraction_apps` (`name`);
CREATE INDEX `ei_attempts_fact_idx` ON `ei_attempts` (`fact_id`, `created_at`);
CREATE INDEX `ei_attempts_created_idx` ON `ei_attempts` (`created_at`);
CREATE INDEX `ei_facts_archived_idx` ON `ei_facts` (`archived_at`);
CREATE INDEX `exam_attempt_log_attempt_idx` ON `exam_attempt_log` (`attempt_id`);
CREATE INDEX `exam_blueprints_name_idx` ON `exam_blueprints` (`name_en`);
CREATE UNIQUE INDEX `exam_passages_profile_stable_uq` ON `exam_passages` (`profile_id`, `stable_id`);
CREATE INDEX `exam_passages_profile_idx` ON `exam_passages` (`profile_id`);
CREATE UNIQUE INDEX `exam_question_revisions_q_rev_uq` ON `exam_question_revisions` (`question_id`, `revision`);
CREATE UNIQUE INDEX `exam_questions_profile_stable_uq` ON `exam_questions` (`profile_id`, `stable_id`);
CREATE INDEX `exam_questions_profile_idx` ON `exam_questions` (`profile_id`);
CREATE UNIQUE INDEX `exam_result_versions_attempt_version_uq` ON `exam_result_versions` (`attempt_id`, `version`);
CREATE INDEX `exam_score_overrides_attempt_idx` ON `exam_score_overrides` (`attempt_id`);
CREATE INDEX `focus_session_records_block_idx` ON `focus_session_records` (`block_id`);
CREATE INDEX `focus_started_idx` ON `focus_sessions` (`started_at`);
CREATE UNIQUE INDEX `goals_quotes_pair_idx` ON `goals_quotes` (`goal_id`, `quote_id`);
CREATE INDEX `gradebook_exports_course_idx` ON `gradebook_exports` (`course_id`, `created_at`);
CREATE UNIQUE INDEX `habit_logs_day_idx` ON `habit_logs` (`habit_id`, `date`);
CREATE INDEX `highlights_source_idx` ON `highlights` (`source_id`);
CREATE INDEX `idea_links_from_idx` ON `idea_links` (`from_idea_id`);
CREATE INDEX `idea_links_to_idx` ON `idea_links` (`to_idea_id`);
CREATE INDEX `ideas_stage_idx` ON `ideas` (`stage`);
CREATE UNIQUE INDEX `interference_drills_ab_day_idx` ON `interference_drills` (`card_a_id`, `card_b_id`, `day`);
CREATE UNIQUE INDEX `interference_pairs_ab_idx` ON `interference_pairs` (`card_a_id`, `card_b_id`);
CREATE UNIQUE INDEX `journal_date_idx` ON `journal_entries` (`date`);
CREATE UNIQUE INDEX `league_achievements_league_handle_achievement_uidx` ON `league_achievements` (`league_id`, `handle`, `achievement_id`);
CREATE INDEX `league_achievements_league_idx` ON `league_achievements` (`league_id`);
CREATE INDEX `league_activity_cursors_league_idx` ON `league_activity_cursors` (`league_id`);
CREATE INDEX `league_duels_league_idx` ON `league_duels` (`league_id`);
CREATE INDEX `league_duels_players_idx` ON `league_duels` (`player_a`, `player_b`);
CREATE INDEX `league_elo_events_league_idx` ON `league_elo_events` (`league_id`);
CREATE INDEX `league_elo_events_handle_idx` ON `league_elo_events` (`league_id`, `handle`);
CREATE UNIQUE INDEX `league_players_league_handle_uidx` ON `league_players` (`league_id`, `handle`);
CREATE INDEX `league_players_league_idx` ON `league_players` (`league_id`);
CREATE INDEX `league_players_tier_idx` ON `league_players` (`league_id`, `tier`);
CREATE UNIQUE INDEX `league_remote_links_unique_idx` ON `league_remote_links` (`server_url`, `remote_league_id`);
CREATE UNIQUE INDEX `league_rounds_league_round_uidx` ON `league_rounds` (`league_id`, `round`);
CREATE UNIQUE INDEX `league_seasons_league_season_uidx` ON `league_seasons` (`league_id`, `season`);
CREATE INDEX `league_seasons_league_idx` ON `league_seasons` (`league_id`);
CREATE INDEX `league_tournaments_league_idx` ON `league_tournaments` (`league_id`);
CREATE UNIQUE INDEX `mastery_skill_idx` ON `mastery` (`skill_id`);
CREATE UNIQUE INDEX `mnemonic_kind_code_idx` ON `mnemonic_tables` (`kind`, `code`);
CREATE INDEX `note_bullets_note_idx` ON `note_bullets` (`note_id`);
CREATE INDEX `note_links_from_idx` ON `note_links` (`from_note_id`);
CREATE INDEX `note_links_to_idx` ON `note_links` (`to_note_id`);
CREATE INDEX `notes_status_idx` ON `notes` (`status`);
CREATE INDEX `palace_items_palace_idx` ON `palace_items` (`palace_id`);
CREATE UNIQUE INDEX `physio_date_idx` ON `physio_log` (`date`);
CREATE INDEX `plan_history_day_idx` ON `plan_history` (`day`);
CREATE INDEX `presence_beats_guild_idx` ON `presence_beats` (`guild_id`, `last_seen_at`);
CREATE UNIQUE INDEX `quests_date_idx` ON `quests` (`date`);
CREATE UNIQUE INDEX `reading_book_chapters_ordinal_idx` ON `reading_book_chapters` (`source_id`, `ordinal`);
CREATE INDEX `reading_books_updated_idx` ON `reading_books` (`updated_at`);
CREATE INDEX `reading_positions_source_updated_idx` ON `reading_positions` (`updated_at`);
CREATE INDEX `revlog_card_idx` ON `revlog` (`card_id`);
CREATE INDEX `revlog_time_idx` ON `revlog` (`reviewed_at`);
CREATE INDEX `rif_audits_created_idx` ON `rif_audits` (`created_at`);
CREATE UNIQUE INDEX `rif_dismissals_card_idx` ON `rif_dismissals` (`card_id`);
CREATE INDEX `routine_steps_routine_idx` ON `routine_steps` (`routine_id`);
CREATE INDEX `scene_prefs_hidden_idx` ON `scene_prefs` (`hidden`);
CREATE INDEX `share_channel_sync_records_channel_at_idx` ON `share_channel_sync_records` (`channel_id`, `at`);
CREATE UNIQUE INDEX `skill_edges_pair_idx` ON `skill_edges` (`from_skill_id`, `to_skill_id`);
CREATE UNIQUE INDEX `skills_name_idx` ON `skills` (`name`);
CREATE INDEX `sources_priority_idx` ON `sources` (`priority`);
CREATE UNIQUE INDEX `sync_devices_device_idx` ON `sync_devices` (`device_id`);
CREATE UNIQUE INDEX `tracks_slug_idx` ON `tracks` (`slug`);
CREATE INDEX `xp_created_idx` ON `xp_events` (`created_at`);
CREATE VIEW v_xp_daily AS
    SELECT substr(created_at, 1, 10) AS day, sum(amount) AS xp
    FROM xp_events GROUP BY substr(created_at, 1, 10);
PRAGMA writable_schema=OFF;
COMMIT;
