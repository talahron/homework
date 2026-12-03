CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY,
  profile TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  answers TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL
);
