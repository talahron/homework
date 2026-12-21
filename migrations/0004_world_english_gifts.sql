-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.
-- Every statement is repeatable; the Worker applies the same steps at runtime.
CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0));
INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);
CREATE TABLE IF NOT EXISTS world_approvals (student TEXT NOT NULL, day TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), PRIMARY KEY(student,day,subject));
CREATE TABLE IF NOT EXISTS world_set_approvals (student TEXT NOT NULL, day TEXT NOT NULL, version INTEGER NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), credited INTEGER NOT NULL CHECK(credited IN (0,1)), PRIMARY KEY(student,day,version,subject));
CREATE TABLE IF NOT EXISTS world_manual_progress (student TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), count INTEGER NOT NULL CHECK(count>0), PRIMARY KEY(student,subject));
CREATE TABLE IF NOT EXISTS world_launch (id INTEGER PRIMARY KEY CHECK(id=1), starts TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS english_progress (student TEXT NOT NULL, word_index INTEGER NOT NULL, repetitions INTEGER NOT NULL, last_seen TEXT NOT NULL, next_due TEXT NOT NULL, PRIMARY KEY(student,word_index));
CREATE TABLE IF NOT EXISTS refreshed_english (student TEXT PRIMARY KEY, day TEXT NOT NULL, version INTEGER NOT NULL, words TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS game_gifts (
 id TEXT PRIMARY KEY NOT NULL,
 creator TEXT NOT NULL CHECK(creator IN ('beginner','advanced')),
 source TEXT NOT NULL,
 version INTEGER NOT NULL CHECK(version>0),
 holder TEXT UNIQUE CHECK(holder IN ('beginner','advanced')),
 island TEXT CHECK(island IN ('beginner','advanced')),
 x REAL, z REAL,
 CHECK(id=creator||'.'||source),
 CHECK((holder IS NOT NULL AND island IS NULL AND x IS NULL AND z IS NULL)
    OR (holder IS NULL AND island IS NOT NULL AND x IS NOT NULL AND z IS NOT NULL))
);
INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited)
  SELECT d.student,d.day,d.version,a.subject,0 FROM daily d JOIN world_approvals a
    ON a.student=d.student AND a.day=d.day
  WHERE d.details IS NOT NULL AND d.submitted IS NOT NULL
    AND CASE WHEN json_valid(d.details) THEN
      json_type(d.details,'$.reviewedSubjects') IS NULL OR EXISTS
        (SELECT 1 FROM json_each(d.details,'$.reviewedSubjects') WHERE value=a.subject)
    ELSE 0 END;
INSERT OR IGNORE INTO world_launch (id,starts) VALUES (1,date('now'));
DELETE FROM daily WHERE day < (SELECT starts FROM world_launch WHERE id=1);
UPDATE app_schema SET version=4 WHERE id=1 AND version<4;
