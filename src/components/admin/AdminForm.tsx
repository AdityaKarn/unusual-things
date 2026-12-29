"use client";
import { useActionState, useState } from "react";
import { type AdminState, login, moderate } from "@/app/admin/actions";
import { keepValues } from "@/components/FormParts";

/** Wraps one record. Any button inside posts its own name="intent" value. */
export function AdminForm({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(moderate, {});
  return (
    <form action={action} onSubmit={keepValues(action)} className={className}>
      <fieldset disabled={pending} className="contents">{children}</fieldset>
      <p role="status" className={`text-small ${state.error || state.ok ? "mt-3" : ""} ${state.error ? "text-red" : ""}`}>{state.error ?? state.ok}</p>
    </form>
  );
}

/** Asks once more before doing something permanent. */
export function ConfirmButton({ intent, label, confirm }: { intent: string; label: string; confirm: string }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <button type="button" className="link min-h-10 text-small" onClick={() => setArmed(true)}>{label}</button>;
  return (
    <span className="flex items-center gap-4 text-small">
      <button type="submit" name="intent" value={intent} className="button button-small !border-red !bg-red">{confirm}</button>
      <button type="button" className="link min-h-10" onClick={() => setArmed(false)}>Keep</button>
    </span>
  );
}

export function LoginForm({ local }: { local: boolean }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(login, {});
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-6">
      {!local && <div><label htmlFor="email" className="font-medium">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="field mt-2" /></div>}
      <div><label htmlFor="password" className="font-medium">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className="field mt-2" /></div>
      <p role="alert" className="text-small text-red">{state.error}</p>
      <button type="submit" disabled={pending} className="button">{pending ? "Checking" : "Sign in"}</button>
    </form>
  );
}
