"use client";
import { useActionState } from "react";
import type { State } from "./actions";
type Field = [name: string, label: string, type: string, autoComplete: string];
export default function Form({ action, fields, submit, token }: { action: (s: State, f: FormData) => Promise<State>; fields: Field[]; submit: string; token?: string }) {
  const [state, run, busy] = useActionState(action, {});
  return (
    <form action={run}>
      {token && <input type="hidden" name="token" value={token} />}
      {fields.map(([name, label, type, ac]) => (
        <label key={name}>{label}<input name={name} type={type} autoComplete={ac} required /></label>
      ))}
      <button disabled={busy}>{busy ? "Please wait…" : submit}</button>
      <p role="status">{state.error ?? state.ok}</p>
    </form>
  );
}
