"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/amplify-browser";

function safeNext(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/recipes";
}

function humanError(error: { code?: string; message?: string; status?: number } | null): string {
  if (!error) return "Something went wrong. Try again.";
  if (error.status === 0) return "We couldn't reach the kitchen. Check your connection and try again.";
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match. Try again.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "That email already has a kitchen. Sign in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Use a password of at least 8 characters.";
    default:
      return error.message ?? "Something went wrong. Try again.";
  }
}

export function SignInForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const backend = getBrowserClient();
      const result =
        mode === "signup"
          ? await backend.auth.signUp.email({ email, password })
          : await backend.auth.signIn.email({ email, password });
      if (result.error) {
        setError(humanError(result.error as never));
        return;
      }
      router.push(safeNext(next));
      router.refresh();
    } catch {
      setError("We couldn't reach the kitchen. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === "signup";

  return (
    <form onSubmit={onSubmit} noValidate>
      <div
        role="tablist"
        aria-label="Sign in or create account"
        style={{
          display: "flex",
          gap: 24,
          borderBottom: "1px solid var(--line)",
          marginBottom: 24,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSignup}
          onClick={() => {
            setMode("signin");
            setPassword("");
            setError(null);
          }}
          style={{
            background: "none",
            border: 0,
            borderBottom: !isSignup ? "3px solid var(--tomato)" : "3px solid transparent",
            font: "inherit",
            fontWeight: 600,
            minHeight: 44,
            cursor: "pointer",
            color: !isSignup ? "var(--ink)" : "var(--ink-soft)",
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignup}
          onClick={() => {
            setMode("signup");
            setPassword("");
            setError(null);
          }}
          style={{
            background: "none",
            border: 0,
            borderBottom: isSignup ? "3px solid var(--tomato)" : "3px solid transparent",
            font: "inherit",
            fontWeight: 600,
            minHeight: 44,
            cursor: "pointer",
            color: isSignup ? "var(--ink)" : "var(--ink-soft)",
          }}
        >
          Create account
        </button>
      </div>

      <div className="field" style={{ marginBottom: 16 }}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field" style={{ marginBottom: 8 }}>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {isSignup ? (
          <p className="field-help">At least 8 characters.</p>
        ) : null}
      </div>

      {error ? (
        <p
          role="alert"
          style={{
            background: "var(--tomato-wash)",
            border: "1px solid var(--tomato)",
            borderRadius: "var(--radius-md)",
            padding: "12px 16px",
            color: "var(--danger)",
            fontWeight: 500,
          }}
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn btn-primary"
        disabled={submitting}
        style={{ width: "100%", marginTop: 16 }}
      >
        {submitting
          ? isSignup
            ? "Making your kitchen…"
            : "Signing you in…"
          : isSignup
            ? "Create account"
            : "Sign in"}
      </button>
      <p className="field-help" style={{ marginTop: 16 }}>
        By continuing you agree to keep only voices you have permission to
        record. Password reset isn’t available in this demo yet.
      </p>
    </form>
  );
}
