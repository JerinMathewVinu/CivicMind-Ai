-- ═══════════════════════════════════════════════════════════════════════════
--  CivicMind — Supabase Database Schema
--  Run this in Supabase → SQL Editor to create all tables from scratch.
--  The AI-column ALTER statements at the bottom are idempotent (IF NOT EXISTS).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Enable UUID generation ────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 1. profiles ───────────────────────────────────────────────────────────
-- Mirrors Supabase Auth users; created automatically by /api/me on first login.
CREATE TABLE IF NOT EXISTS profiles (
  id              uuid        PRIMARY KEY,   -- matches auth.users.id
  full_name       text,
  email           text,
  phone           text,
  avatar_url      text,
  role            text        NOT NULL DEFAULT 'helper',  -- helper | worker | admin
  has_onboarded   boolean     NOT NULL DEFAULT false,     -- citizen onboarding gate
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ── 2. workers ────────────────────────────────────────────────────────────
-- Extended profile for field workers (role = 'worker').
CREATE TABLE IF NOT EXISTS workers (
  id                    uuid        PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  zone                  text,
  is_available          boolean     NOT NULL DEFAULT true,
  current_lat           float,
  current_lng           float,
  last_location_update  timestamptz,
  active_task_count     int         NOT NULL DEFAULT 0,
  total_completed       int         NOT NULL DEFAULT 0
);

-- ── 3. reports ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id           uuid        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title                 text        NOT NULL,
  description           text,
  image_url             text,
  voice_url             text,                           -- VoiceRecorder upload
  lat                   float,
  lng                   float,
  address               text,
  category              text,                           -- user-selected category
  status                text        NOT NULL DEFAULT 'pending',
  priority              text        NOT NULL DEFAULT 'medium',
  upvotes               int         NOT NULL DEFAULT 0, -- community feed
  -- ── Gemini AI fields (Phase 1 / fallback) ─────────────────────────────
  ai_category           text,
  ai_priority           text,
  ai_confidence         float,
  ai_summary            text,
  ai_suggested_action   text,
  -- ── YOLOv8 + NLP + XGBoost fields (Phase 2+) ─────────────────────────
  yolo_detections       jsonb,          -- [{label,confidence,bbox}]
  nlp_category          text,
  nlp_confidence        float,
  xgb_priority_score    float,          -- raw XGBoost score 0-1
  severity_score        float,          -- combined severity 0-1
  duplicate_score       float,          -- similarity score vs matched report
  -- ── Duplicate detection ───────────────────────────────────────────────
  duplicate_of          uuid        REFERENCES reports(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

-- Auto-update updated_at on every write
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reports_updated_at ON reports;
CREATE TRIGGER reports_updated_at
  BEFORE UPDATE ON reports
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── 4. tasks ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id     uuid        NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  worker_id     uuid        NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
  assigned_by   uuid        REFERENCES profiles(id),
  status        text        NOT NULL DEFAULT 'assigned',  -- assigned | in_progress | completed | cancelled | escalated
  before_image  text,
  after_image   text,       -- completion proof photo
  notes         text,
  assigned_at   timestamptz NOT NULL DEFAULT now(),
  started_at    timestamptz,
  completed_at  timestamptz
);

-- ── 5. notifications ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title       text        NOT NULL,
  message     text,
  type        text,       -- task_assigned | task_completed | report_update | alert
  is_read     boolean     NOT NULL DEFAULT false,
  metadata    jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ── 6. alerts ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id     uuid        REFERENCES reports(id) ON DELETE CASCADE,
  severity      text,
  message       text,
  acknowledged  boolean     NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- ── 7. model_feedback (Phase 2+) ──────────────────────────────────────────
-- Records officer overrides of AI priority predictions for XGBoost retraining.
CREATE TABLE IF NOT EXISTS model_feedback (
  id                            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id                     uuid        REFERENCES reports(id) ON DELETE SET NULL,
  predicted_priority            text,
  actual_priority_after_review  text,
  officer_id                    uuid        REFERENCES profiles(id),
  created_at                    timestamptz NOT NULL DEFAULT now()
);

-- ══════════════════════════════════════════════════════════════════════════
--  Supabase Storage Buckets
--  Create manually in Supabase → Storage, or via API:
--    report-images    (public)  — citizen report photos
--    completion-images (public) — worker after-photos
--    voice-notes      (public)  — VoiceRecorder uploads
-- ══════════════════════════════════════════════════════════════════════════

-- ── Useful indexes ────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_reports_reporter    ON reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_status      ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at  ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_lat_lng     ON reports(lat, lng);
CREATE INDEX IF NOT EXISTS idx_tasks_worker_id     ON tasks(worker_id);
CREATE INDEX IF NOT EXISTS idx_tasks_report_id     ON tasks(report_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user  ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_model_feedback_rep  ON model_feedback(report_id);
