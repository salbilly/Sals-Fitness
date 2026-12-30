CREATE TABLE classes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  time TEXT NOT NULL,
  spots_left INTEGER NOT NULL CHECK (spots_left >= 0)
);

CREATE TABLE trainers (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  bio TEXT NOT NULL
);

CREATE TABLE trainer_slots (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  trainer_id INTEGER NOT NULL REFERENCES trainers(id),
  time TEXT NOT NULL,
  booked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  avatar TEXT
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE bookings (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INTEGER REFERENCES classes(id),
  slot_id INTEGER UNIQUE REFERENCES trainer_slots(id),
  UNIQUE (user_id, class_id),
  CHECK (num_nonnulls(class_id, slot_id) = 1)
);

INSERT INTO classes (name, category, time, spots_left) VALUES
  ('Morning Yoga', 'Yoga', 'Mon 08:00', 5),
  ('HIIT', 'Cardio', 'Tue 18:30', 1),
  ('Spin', 'Cardio', 'Wed 19:00', 0),
  ('Power Lifting', 'Strength', 'Mon 18:00', 8),
  ('Kettlebell Basics', 'Strength', 'Thu 17:00', 10),
  ('Evening Stretch', 'Yoga', 'Thu 20:00', 12),
  ('Boxing Rounds', 'Cardio', 'Fri 18:30', 6),
  ('Disco Dance Fit', 'Dance', 'Sat 12:00', 15);

INSERT INTO trainers (name, specialty, bio) VALUES
  ('Sal', 'Strength training & diet plans', 'Build strength with a simple training and eating plan that fits your week.'),
  ('Maya Torres', 'Yoga & mobility', 'Calm, steady sessions to help you move better and feel less stiff.'),
  ('Dex Rivers', 'Boxing & cardio', 'Fast rounds, loud music and plenty of encouragement.'),
  ('Nina Brooks', 'Pilates & posture', 'Small, controlled movements that make a big difference.'),
  ('Theo Grant', 'Running & endurance', 'From your first 1K to your first race, one step at a time.');

INSERT INTO trainer_slots (trainer_id, time)
SELECT t.id, v.time
FROM (VALUES
  ('Sal', 'Mon 10:00'), ('Sal', 'Wed 15:00'), ('Sal', 'Fri 12:00'),
  ('Maya Torres', 'Tue 09:00'), ('Maya Torres', 'Thu 17:30'),
  ('Dex Rivers', 'Tue 19:00'), ('Dex Rivers', 'Sat 11:00'),
  ('Nina Brooks', 'Mon 13:00'), ('Nina Brooks', 'Thu 10:00'),
  ('Theo Grant', 'Wed 07:00'), ('Theo Grant', 'Sun 09:00')
) AS v(name, time)
JOIN trainers t ON t.name = v.name;