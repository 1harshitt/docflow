"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

const DEMO_ACCOUNTS = [
  { label: "Alex (owner demo)", email: "alex@docflow.app" },
  { label: "Bailey (collaborator demo)", email: "bailey@docflow.app" },
];
const DEMO_PASSWORD = "password123";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(emailValue: string, passwordValue: string) {
    setError(null);
    setPending(true);
    const res = await signIn("credentials", {
      email: emailValue,
      password: passwordValue,
      redirect: false,
    });
    setPending(false);
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-semibold text-foreground">Sign in to DocFlow</h1>
      <p className="mt-1 text-sm text-muted">Create, edit, and share documents.</p>

      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit(email, password);
        }}
      >
        <div>
          <label className="block text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <div>
          <label className="block text-sm font-medium" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-6 rounded-lg border border-border bg-surface p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Demo accounts (password: {DEMO_PASSWORD})
        </p>
        <div className="mt-2 space-y-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              disabled={pending}
              onClick={() => submit(a.email, DEMO_PASSWORD)}
              className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-left text-sm transition hover:border-primary disabled:opacity-60"
            >
              <span>{a.label}</span>
              <span className="text-muted">{a.email}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
