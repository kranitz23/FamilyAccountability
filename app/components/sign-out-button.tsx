"use client";

import { createBrowserSupabase } from "@/app/lib/supabase-client";

export function SignOutButton() {
  return (
    <button
      onClick={async () => {
        const supabase = createBrowserSupabase();
        await supabase.auth.signOut();
        window.location.href = "/auth";
      }}
      className="btn-secondary"
    >
      Sign Out
    </button>
  );
}
