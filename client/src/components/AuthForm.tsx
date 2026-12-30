import { useState } from "react";
import { request } from "./api";

export type User = {
  id: number;
  name: string;
  email: string;
  bio: string;
  avatar: string | null;
};

type Props = { onLogin: (user: User) => void };

export default function AuthForm({ onLogin }: Props) {
  const [isSignup, setIsSignup] = useState(true);
  const [error, setError] = useState("");

  async function submit(form: FormData) {
    setError("");
    try {
      const path = isSignup ? "/auth/signup" : "/auth/login";
      onLogin(await request<User>(path, "POST", Object.fromEntries(form)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <section className="auth">
      <h2>{isSignup ? "Create your account" : "Welcome back"}</h2>
      {error && <p className="error" role="alert">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(new FormData(e.currentTarget));
        }}
      >
        {isSignup && (
          <label>
            Name
            <input name="name" autoComplete="name" required />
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
        <button>{isSignup ? "Sign up" : "Log in"}</button>
      </form>

      <button className="link" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? "I already have an account" : "Create an account"}
      </button>
    </section>
  );
}