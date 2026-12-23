-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.
-- Every statement is repeatable; the Worker applies the same steps at runtime.
CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0));
INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);
CREATE TABLE IF NOT EXISTS game_time (
 student TEXT PRIMARY KEY NOT NULL CHECK(student IN ('beginner','advanced')),
 baseline INTEGER NOT NULL CHECK(baseline>=0),
 bonus INTEGER NOT NULL DEFAULT 0 CHECK(bonus>=0),
 used INTEGER NOT NULL DEFAULT 0 CHECK(used>=0),
 since INTEGER,
 ends INTEGER,
 path REAL NOT NULL DEFAULT 0,
 CHECK((since IS NULL)=(ends IS NULL))
);
CREATE TABLE IF NOT EXISTS game_bonus (id TEXT PRIMARY KEY NOT NULL, student TEXT NOT NULL CHECK(student IN ('beginner','advanced')), day TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS game_bonus_minutes AFTER INSERT ON game_bonus
BEGIN
  UPDATE game_time SET bonus=bonus+1 WHERE student=NEW.student;
END;
INSERT OR IGNORE INTO game_time(student,baseline)
  SELECT child.student,MIN(COALESCE((SELECT earned FROM world_progress WHERE student=child.student AND subject='math'),0)
    +COALESCE((SELECT count FROM world_manual_progress WHERE student=child.student AND subject='math'),0),
    COALESCE((SELECT earned FROM world_progress WHERE student=child.student AND subject='english'),0)
    +COALESCE((SELECT count FROM world_manual_progress WHERE student=child.student AND subject='english'),0),
    COALESCE((SELECT earned FROM world_progress WHERE student=child.student AND subject='reading'),0)
    +COALESCE((SELECT count FROM world_manual_progress WHERE student=child.student AND subject='reading'),0))
  FROM (SELECT 'beginner' AS student UNION ALL SELECT 'advanced') AS child;
UPDATE app_schema SET version=7 WHERE id=1 AND version<7;
