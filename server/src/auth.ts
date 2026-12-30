import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Router } from "express";
import type { Request, Response } from "express";
import { db } from "./db.js";

export const auth = Router();

const WEEK = 7 * 24 * 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function startSession(res: Response, userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + WEEK);

  await db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, expires]
  );
  res.cookie("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires,
  });
}

export async function getUser(req: Request) {
  const token = req.cookies.session;
  if (typeof token !== "string") return null;

  const result = await db.query(
    `SELECT u.id, u.name, u.email, u.bio, u.avatar
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)]
  );
  return result.rows[0] ?? null;
}

auth.get("/me", async (req, res) => {
  res.json(await getUser(req));
});

auth.post("/signup", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  if (!name || !email.includes("@")) {
    res.status(400).json({ error: "Enter your name and a valid email" });
    return;
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    res.status(400).json({ error: "Use a password of 8 to 72 characters" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email`,
    [name, email, passwordHash]
  );

  const user = result.rows[0];
  if (!user) {
    res.status(409).json({ error: "That email already has an account" });
    return;
  }
  await startSession(res, user.id);
  res.status(201).json(user);
});

auth.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401).json({ error: "Wrong email or password" });
    return;
  }
  await startSession(res, user.id);
  res.json({ id: user.id, name: user.name, email: user.email });
});

auth.post("/logout", async (req, res) => {
  const token = req.cookies.session;
  if (typeof token === "string") {
    await db.query("DELETE FROM sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
  }
  res.clearCookie("session");
  res.json(null);
});