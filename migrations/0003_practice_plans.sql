CREATE TABLE IF NOT EXISTS practice_plans (
  student TEXT NOT NULL,
  starts TEXT NOT NULL,
  plan TEXT NOT NULL,
  PRIMARY KEY(student, starts)
);
