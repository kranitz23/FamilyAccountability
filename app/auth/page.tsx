"use client";

import { FormEvent, useState } from "react";
import { createBrowserSupabase } from "@/app/lib/supabase-client";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Magic link sent. Check your inbox.");
  }

  return (
    <section className="card space-y-4">
      <h1 className="text-2xl font-bold">Family Accountability</h1>
      <p className="text-sm text-slate-600">Sign in with your family account email.</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-slate-300 px-3 py-2"
        />
        <button className="btn-primary w-full" type="submit">
          Send Magic Link
        </button>
      </form>
      {message && <p className="text-sm text-slate-600">{message}</p>}
      <p className="text-xs text-slate-500">
        Seed users: parent1@family.local, parent2@family.local, milo@family.local, liv@family.local
      </p>
    </section>
  );
}
