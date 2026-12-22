-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.
-- Every statement is repeatable; the Worker applies the same steps at runtime.
CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0));
INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);
CREATE TABLE IF NOT EXISTS parent_commands (
 id TEXT PRIMARY KEY NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('manual','new-set')),
 student TEXT NOT NULL CHECK(student IN ('beginner','advanced')),
 subject TEXT CHECK(subject IS NULL OR subject IN ('math','english','reading')),
 day TEXT NOT NULL,
 version INTEGER,
 CHECK((kind='manual' AND subject IS NOT NULL) OR (kind='new-set' AND subject IS NULL))
);
CREATE INDEX IF NOT EXISTS parent_commands_day ON parent_commands(day);
CREATE TRIGGER IF NOT EXISTS parent_commands_manual AFTER INSERT ON parent_commands WHEN NEW.kind='manual'
BEGIN
  INSERT INTO world_manual_progress(student,subject,count) VALUES (NEW.student,NEW.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET count=count+1;
END;
UPDATE app_schema SET version=6 WHERE id=1 AND version<6;
