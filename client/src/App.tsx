import { useEffect, useState } from "react";
import ClassCard from "./components/ClassCard";
import type { GymClass } from "./components/ClassCard";
import TrainerCard from "./components/TrainerCard";
import type { Trainer } from "./components/TrainerCard";
import AuthForm from "./components/AuthForm";
import type { User } from "./components/AuthForm";
import ProfileCard from "./components/ProfileCard";
import { request } from "./components/api";

type Booking = {
  id: number;
  title: string;
  time: string;
  classId: number | null;
  slotId: number | null;
};

type Data = {
  classes: GymClass[];
  trainers: Trainer[];
  user: User | null;
  bookings: Booking[];
};

async function fetchData(): Promise<Data> {
  const [classes, trainers, user, bookings] = await Promise.all([
    request<GymClass[]>("/classes"),
    request<Trainer[]>("/trainers"),
    request<User | null>("/auth/me"),
    request<Booking[]>("/bookings"),
  ]);
  return { classes, trainers, user, bookings };
}

export default function App() {
  const [view, setView] = useState<"classes" | "trainers" | "account">(
    "classes"
  );
  const [data, setData] = useState<Data | null>(null);
  const [category, setCategory] = useState("All");
  const [error, setError] = useState("");

  function showError(err: unknown) {
    setError(err instanceof Error ? err.message : "Something went wrong");
  }

  useEffect(() => {
    fetchData().then(setData).catch(showError);
  }, []);

  function refresh() {
    setError("");
    fetchData().then(setData).catch(showError);
  }

  async function send(path: string, method: string) {
    setError("");
    try {
      await request(path, method);
      setData(await fetchData());
    } catch (err) {
      showError(err);
    }
  }

  function handleLogin() {
    setView("classes");
    refresh();
  }

  const errorMessage = error && (
    <p className="error" role="alert">
      {error}
    </p>
  );

  // Not logged in yet (or still loading): show only the welcome page
  if (!data || !data.user) {
    return (
      <>
        <header>
          <h1>Sal's Space</h1>
          <p>Classes, personal trainers and a place to get stronger.</p>
        </header>
        <main>
          {errorMessage}
          {!data && !error && <p>Loading...</p>}
          {data && <AuthForm onLogin={handleLogin} />}
        </main>
      </>
    );
  }

  const { classes, trainers, user, bookings } = data;
  const categories = ["All", ...new Set(classes.map((c) => c.category))];
  const visibleClasses = classes.filter(
    (c) => category === "All" || c.category === category
  );
  const cancel = (id: number) => send(`/bookings/${id}`, "DELETE");

  return (
    <>
      <header>
        <h1>Sal's Space</h1>
        <p>Find your next workout: join a class or train one-to-one.</p>
        <nav>
          <button
            aria-pressed={view === "classes"}
            onClick={() => setView("classes")}
          >
            Classes
          </button>
          <button
            aria-pressed={view === "trainers"}
            onClick={() => setView("trainers")}
          >
            Personal trainers
          </button>
          <button
            aria-pressed={view === "account"}
            onClick={() => setView("account")}
          >
            {user.name}
          </button>
        </nav>
      </header>

      <main>
        {errorMessage}

        {view === "classes" && (
          <>
            <label>
              Type:{" "}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <div className="grid">
              {visibleClasses.map((c) => (
                <ClassCard
                  key={c.id}
                  gymClass={c}
                  bookingId={bookings.find((b) => b.classId === c.id)?.id}
                  onBook={() => send(`/classes/${c.id}/book`, "POST")}
                  onCancel={cancel}
                />
              ))}
            </div>
          </>
        )}

        {view === "trainers" && (
          <div className="grid">
            {trainers.map((t) => (
              <TrainerCard
                key={t.id}
                trainer={t}
                bookings={bookings}
                onBook={(slotId) =>
                  send(`/trainers/${t.id}/slots/${slotId}/book`, "POST")
                }
                onCancel={cancel}
              />
            ))}
          </div>
        )}

        {view === "account" && (
          <div className="grid">
            <ProfileCard
              user={user}
              onSaved={refresh}
              onLogout={() => send("/auth/logout", "POST")}
            />

            <section>
              <h2>My bookings</h2>
              {bookings.length === 0 && (
                <p>Nothing booked yet. Pick a class or a trainer to start.</p>
              )}
              {bookings.map((b) => (
                <div className="booking" key={b.id}>
                  <div>
                    <strong>{b.title}</strong>
                    <br />
                    {b.time}
                  </div>
                  <button className="undo" onClick={() => cancel(b.id)}>
                    Cancel
                  </button>
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </>
  );
}