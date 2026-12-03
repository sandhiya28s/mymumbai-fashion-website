"use client";

import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { authenticateAdmin, type LoginState } from "@/app/login/actions";

const initialState: LoginState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded bg-[var(--maroon)] px-5 font-semibold text-white transition-colors hover:bg-[var(--maroon)]/90 disabled:cursor-wait disabled:opacity-65"
    >
      {pending ? "Signing in..." : "Sign in"}
    </button>
  );
}

export default function LoginForm() {
  const [state, formAction] = useActionState(authenticateAdmin, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="grid gap-5">
      <label className="grid gap-2 text-sm font-medium text-[var(--charcoal)]">
        Admin email
        <span className="relative">
          <Mail size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black/45" />
          <input
            required
            type="email"
            name="email"
            autoComplete="username"
            maxLength={254}
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "login-error" : undefined}
            className="min-h-12 w-full rounded border border-black/15 bg-white pl-10 pr-3 outline-offset-2 focus:border-[var(--maroon)]"
            placeholder="admin@example.com"
          />
        </span>
      </label>

      <label className="grid gap-2 text-sm font-medium text-[var(--charcoal)]">
        Password
        <span className="relative">
          <LockKeyhole size={18} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black/45" />
          <input
            required
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            maxLength={256}
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "login-error" : undefined}
            className="min-h-12 w-full rounded border border-black/15 bg-white pl-10 pr-12 outline-offset-2 focus:border-[var(--maroon)]"
            placeholder="Enter your password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1 top-1/2 grid min-h-10 min-w-10 -translate-y-1/2 place-items-center rounded text-black/55 transition-colors hover:bg-[var(--ivory)] hover:text-[var(--maroon)]"
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
      </label>

      {state.error && (
        <p id="login-error" role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <SubmitButton />
      <p className="text-center text-xs leading-5 text-black/55">
        This sign-in is for authorized store administrators only.
      </p>
    </form>
  );
}
