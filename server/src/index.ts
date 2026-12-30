import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { db } from "./db.js";
import { auth, getUser } from "./auth.js";

const app = express();

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/auth", auth);

app.get("/classes", async (req, res) => {
  const result = await db.query(
    `SELECT id, name, category, time, spots_left AS "spotsLeft"
     FROM classes
     ORDER BY id`
  );
  res.json(result.rows);
});

app.get("/trainers", async (req, res) => {
  const result = await db.query(
    `SELECT t.id, t.name, t.specialty, t.bio,
       COALESCE(
         json_agg(
           json_build_object('id', s.id, 'time', s.time, 'booked', s.booked)
           ORDER BY s.id
         ) FILTER (WHERE s.id IS NOT NULL),
         '[]'
       ) AS slots
     FROM trainers t
     LEFT JOIN trainer_slots s ON s.trainer_id = t.id
     GROUP BY t.id
     ORDER BY t.id`
  );
  res.json(result.rows);
});

app.post("/classes/:id/book", async (req, res) => {
  const user = await getUser(req);
  if (!user) {
    res.status(401).json({ error: "Log in to book" });
    return;
  }

  try {
    const result = await db.query(
      `WITH taken AS (
         UPDATE classes
         SET spots_left = spots_left - 1
         WHERE id = $1 AND spots_left > 0
         RETURNING id
       )
       INSERT INTO bookings (user_id, class_id)
       SELECT $2::int, id FROM taken
       RETURNING id`,
      [Number(req.params.id), user.id]
    );

    if (result.rows.length === 0) {
      res.status(409).json({ error: "Class is full" });
      return;
    }
    res.status(201).json(result.rows[0]);
  } catch (err) {
    // 23505 is PostgreSQL's code for breaking a UNIQUE rule
    if ((err as { code?: string }).code === "23505") {
      res.status(409).json({ error: "You already booked this class" });
      return;
    }
    throw err;
  }
});

app.post("/trainers/:trainerId/slots/:slotId/book", async (req, res) => {
  const user = await getUser(req);
  if (!user) {
    res.status(401).json({ error: "Log in to book" });
    return;
  }

  const result = await db.query(
    `WITH taken AS (
       UPDATE trainer_slots
       SET booked = TRUE
       WHERE id = $1 AND trainer_id = $2 AND booked = FALSE
       RETURNING id
     )
     INSERT INTO bookings (user_id, slot_id)
     SELECT $3::int, id FROM taken
     RETURNING id`,
    [Number(req.params.slotId), Number(req.params.trainerId), user.id]
  );

  if (result.rows.length === 0) {
    res.status(409).json({ error: "That session is no longer available" });
    return;
  }
  res.status(201).json(result.rows[0]);
});

app.get("/bookings", async (req, res) => {
  const user = await getUser(req);
  if (!user) {
    res.json([]);
    return;
  }

  const result = await db.query(
    `SELECT b.id, b.class_id AS "classId", b.slot_id AS "slotId",
       COALESCE(c.name, 'Session with ' || t.name) AS title,
       COALESCE(c.time, s.time) AS time
     FROM bookings b
     LEFT JOIN classes c ON c.id = b.class_id
     LEFT JOIN trainer_slots s ON s.id = b.slot_id
     LEFT JOIN trainers t ON t.id = s.trainer_id
     WHERE b.user_id = $1
     ORDER BY b.id`,
    [user.id]
  );
  res.json(result.rows);
});

app.delete("/bookings/:id", async (req, res) => {
  const user = await getUser(req);
  if (!user) {
    res.status(401).json({ error: "Log in first" });
    return;
  }

  const result = await db.query(
    `WITH gone AS (
       DELETE FROM bookings
       WHERE id = $1 AND user_id = $2
       RETURNING id, class_id, slot_id
     ), free_class AS (
       UPDATE classes SET spots_left = spots_left + 1
       WHERE id IN (SELECT class_id FROM gone)
     ), free_slot AS (
       UPDATE trainer_slots SET booked = FALSE
       WHERE id IN (SELECT slot_id FROM gone)
     )
     SELECT id FROM gone`,
    [Number(req.params.id), user.id]
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "Booking not found" });
    return;
  }
  res.json(result.rows[0]);
});

app.patch("/profile", async (req, res) => {
  const user = await getUser(req);
  if (!user) {
    res.status(401).json({ error: "Log in first" });
    return;
  }

  const name = String(req.body?.name ?? "").trim();
  const bio = String(req.body?.bio ?? "").trim();
  const avatar = req.body?.avatar ?? null;

  if (!name || name.length > 50 || bio.length > 200) {
    res.status(400).json({ error: "Check the length of your name and bio" });
    return;
  }

  const validAvatar =
    avatar === null ||
    (typeof avatar === "string" &&
      avatar.length < 90_000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(avatar));
  if (!validAvatar) {
    res.status(400).json({ error: "That picture can't be used" });
    return;
  }

  await db.query(
    "UPDATE users SET name = $1, bio = $2, avatar = $3 WHERE id = $4",
    [name, bio, avatar, user.id]
  );
  res.json({ ok: true });
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});