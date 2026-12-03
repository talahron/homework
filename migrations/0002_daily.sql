CREATE TABLE IF NOT EXISTS daily (
  student TEXT NOT NULL,
  day TEXT NOT NULL,
  version INTEGER NOT NULL,
  submitted TEXT,
  score INTEGER,
  details TEXT,
  PRIMARY KEY(student, day, version)
);
