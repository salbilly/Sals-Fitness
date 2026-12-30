# Sal's Space

A full-stack booking app for a small gym. Members can book classes and
personal training sessions, undo bookings, and customize their profile.

## Features

- Sign up, log in and log out
- Book and cancel classes and one-to-one sessions
- Filter classes by type
- Profile with a picture and bio

## Built with

React, TypeScript, Vite, Node.js, Express and PostgreSQL

## Technical highlights

- **No overbooking:** taking a spot and saving the booking happen in one
  database statement, so two people can't both get the last spot.
- **Safer accounts:** passwords are hashed with bcrypt, and sessions use
  httpOnly cookies.
- **Small uploads:** profile pictures are cropped and resized in the browser,
  then checked again on the server.

## Run it locally

You need Node.js and PostgreSQL.

1. Create a database called `sals_space` and run `server/schema.sql` in it.
2. Create `server/.env`:

   ```env
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD="your_password"
   PGDATABASE=sals_space
   ```

3. Start the server:

   ```bash
   cd server
   npm install
   npm run dev
   ```

4. In a second terminal, start the website:

   ```bash
   cd client
   npm install
   npm run dev
   ```

5. Open http://localhost:5173

## Next steps


- Live demo
- Friends
## Test

With the server running, open a second terminal:

```bash
cd server
npm test
```

Ten users try to book the last spot at the same time, and the test checks that
only one succeeds.