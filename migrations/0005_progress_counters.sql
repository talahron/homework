-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.
-- Every statement is repeatable; the Worker applies the same steps at runtime.
CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0));
INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);
CREATE TABLE IF NOT EXISTS world_progress (student TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), earned INTEGER NOT NULL CHECK(earned>=0), PRIMARY KEY(student,subject));
CREATE TRIGGER IF NOT EXISTS world_progress_legacy_insert AFTER INSERT ON world_approvals
BEGIN
  INSERT INTO world_progress(student,subject,earned) VALUES (NEW.student,NEW.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET earned=earned+1;
END;
CREATE TRIGGER IF NOT EXISTS world_progress_legacy_delete AFTER DELETE ON world_approvals
BEGIN
  UPDATE world_progress SET earned=MAX(0,earned-1) WHERE student=OLD.student AND subject=OLD.subject;
END;
CREATE TRIGGER IF NOT EXISTS world_progress_set_insert AFTER INSERT ON world_set_approvals WHEN NEW.credited=1
BEGIN
  INSERT INTO world_progress(student,subject,earned) VALUES (NEW.student,NEW.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET earned=earned+1;
END;
CREATE TRIGGER IF NOT EXISTS world_progress_set_delete AFTER DELETE ON world_set_approvals WHEN OLD.credited=1
BEGIN
  UPDATE world_progress SET earned=MAX(0,earned-1) WHERE student=OLD.student AND subject=OLD.subject;
END;
CREATE TRIGGER IF NOT EXISTS world_progress_set_uncredit AFTER UPDATE OF credited ON world_set_approvals WHEN OLD.credited=1 AND NEW.credited IS NOT 1
BEGIN
  UPDATE world_progress SET earned=MAX(0,earned-1) WHERE student=OLD.student AND subject=OLD.subject;
END;
CREATE TRIGGER IF NOT EXISTS world_progress_set_credit AFTER UPDATE OF credited ON world_set_approvals WHEN OLD.credited IS NOT 1 AND NEW.credited=1
BEGIN
  INSERT INTO world_progress(student,subject,earned) VALUES (NEW.student,NEW.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET earned=earned+1;
END;
INSERT OR REPLACE INTO world_progress(student,subject,earned)
  SELECT student,subject,COUNT(*) FROM (
    SELECT student,subject FROM world_approvals
    UNION ALL SELECT student,subject FROM world_set_approvals WHERE credited=1
  ) GROUP BY student,subject;
UPDATE app_schema SET version=5 WHERE id=1 AND version<5;
