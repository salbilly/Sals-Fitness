import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db } from "./db.js";

const API = "http://localhost:3000";
const emails = Array.from(
  { length: 10 },
  (_, i) => `test-${Date.now()}-${i}@example.com`
);
let classId: number;

async function signUp(email: string) {
  const res = await fetch(`${API}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test", email, password: "test-password" }),
  });
  assert.equal(res.status, 201);
  return res.headers.getSetCookie()[0].split(";")[0];
}

before(async () => {
  const result = await db.query(
    `INSERT INTO classes (name, category, time, spots_left)
     VALUES ('Test class', 'Test', 'Mon 00:00', 1)
     RETURNING id`
  );
  classId = result.rows[0].id;
});

after(async () => {
  await db.query("DELETE FROM users WHERE email = ANY($1)", [emails]);
  await db.query("DELETE FROM classes WHERE id = $1", [classId]);
  await db.end();
});

test("only one of ten people gets the last spot", async () => {
  const cookies = await Promise.all(emails.map(signUp));

  // Everyone clicks "Book" at the same time
  const responses = await Promise.all(
    cookies.map((cookie) =>
      fetch(`${API}/classes/${classId}/book`, {
        method: "POST",
        headers: { cookie },
      })
    )
  );
  const statuses = responses.map((res) => res.status);

  assert.equal(statuses.filter((s) => s === 201).length, 1);
  assert.equal(statuses.filter((s) => s === 409).length, 9);

  const saved = await db.query("SELECT id FROM bookings WHERE class_id = $1", [
    classId,
  ]);
  assert.equal(saved.rows.length, 1);
});