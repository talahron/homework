-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.
-- Every statement is repeatable; the Worker applies the same steps at runtime.
CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0));
INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);
CREATE TABLE IF NOT EXISTS voice_bubbles (
 recipient TEXT PRIMARY KEY NOT NULL CHECK(recipient IN ('beginner','advanced')),
 id TEXT NOT NULL CHECK(length(id) BETWEEN 16 AND 64),
 audio BLOB NOT NULL CHECK(typeof(audio)='blob' AND length(audio) BETWEEN 1 AND 49152)
);
CREATE INDEX IF NOT EXISTS voice_bubbles_signs ON voice_bubbles(recipient,id);
CREATE TABLE IF NOT EXISTS voice_receipts (id TEXT PRIMARY KEY NOT NULL, student TEXT NOT NULL CHECK(student IN ('beginner','advanced')), day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS voice_receipts_day ON voice_receipts(day);
UPDATE app_schema SET version=8 WHERE id=1 AND version<8;
