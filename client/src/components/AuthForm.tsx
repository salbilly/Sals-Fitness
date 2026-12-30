import { useState } from "react";
import { request } from "./api";

export type User = {
  id: number;
  name: string;
  email: string;
  bio: string;
  avatar: string | null;
};

type Props = { onLogin: () => void };

export default function AuthForm({ onLogin }: Props) {
  const [isSignup, setIsSignup] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(path: string, body: unknown) {
    setError("");
    setBusy(true);
    try {
      await request(path, "POST", body);
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function startDemo() {
    send("/auth/signup", {
      name: "Guest",
      email: `demo-${crypto.randomUUID()}@example.com`,
      password: crypto.randomUUID(),
    });
  }

  return (
    <section className="auth">
      <h2>Just looking around?</h2>
      <p>Explore with a guest account. No sign-up needed.</p>
      <button disabled={busy} onClick={startDemo}>
        Try the demo
      </button>

      <hr />

      <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          send(
            isSignup ? "/auth/signup" : "/auth/login",
            Object.fromEntries(form)
          );
        }}
      >
        {isSignup && (
          <label>
            Name
            <input name="name" autoComplete="name" maxLength={50} required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            required
          />
        </label>
        <button disabled={busy}>{isSignup ? "Sign up" : "Log in"}</button>
      </form>

      <button className="link" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? "I already have an account" : "Create an account"}
      </button>
    </section>
  );
}