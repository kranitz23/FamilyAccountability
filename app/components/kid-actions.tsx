"use client";

import { FormEvent, useState } from "react";
import { createBrowserSupabase } from "@/app/lib/supabase-client";

export function CompleteTaskButton({ instanceId }: { instanceId: string }) {
  const [loading, setLoading] = useState(false);

  return (
    <button
      className="btn-secondary"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        const supabase = createBrowserSupabase();
        await supabase
          .from("task_instances")
          .update({ completed_at: new Date().toISOString(), approval_status: "pending" })
          .eq("id", instanceId);
        setLoading(false);
        window.location.reload();
      }}
    >
      Mark done
    </button>
  );
}

export function ProposedTaskForm({ kidId }: { kidId: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createBrowserSupabase();
    await supabase.from("proposed_tasks").insert({
      kid_id: kidId,
      title,
      description,
      approval_status: "pending"
    });
    setTitle("");
    setDescription("");
    window.location.reload();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Title"
        className="w-full rounded-xl border border-slate-300 px-3 py-2"
      />
      <textarea
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Description"
        className="w-full rounded-xl border border-slate-300 px-3 py-2"
      />
      <button className="btn-primary w-full" type="submit">
        Submit proposal
      </button>
    </form>
  );
}
