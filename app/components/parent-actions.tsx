"use client";

import { FormEvent, useState } from "react";
import { createBrowserSupabase } from "@/app/lib/supabase-client";

export function ApprovalButtons({ table, id }: { table: "task_instances" | "proposed_tasks"; id: string }) {
  async function update(status: "approved" | "rejected") {
    const supabase = createBrowserSupabase();
    await supabase.from(table).update({ approval_status: status }).eq("id", id);
    window.location.reload();
  }

  return (
    <div className="flex gap-2">
      <button className="btn-primary" onClick={() => update("approved")}>Approve</button>
      <button className="btn-secondary" onClick={() => update("rejected")}>Reject</button>
    </div>
  );
}

export function SchoolStatusSelect({ kidId, weekStart, current }: { kidId: string; weekStart: string; current: string }) {
  return (
    <select
      className="rounded-xl border border-slate-300 px-2 py-1 text-sm"
      defaultValue={current}
      onChange={async (event) => {
        const supabase = createBrowserSupabase();
        await supabase.from("school_checkins").upsert({
          kid_id: kidId,
          week_start: weekStart,
          status: event.target.value
        });
        window.location.reload();
      }}
    >
      <option value="good">good</option>
      <option value="warning">warning</option>
      <option value="not_ok">not_ok</option>
    </select>
  );
}

export function CreateTaskForm({ kids }: { kids: { id: string; full_name: string }[] }) {
  const [title, setTitle] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      title,
      description: String(formData.get("description") ?? ""),
      assigned_to: String(formData.get("assigned_to")),
      baseline_or_bonus: String(formData.get("baseline_or_bonus")),
      dollar_value: Number(formData.get("dollar_value")),
      recurrence_type: String(formData.get("recurrence_type")),
      every_x_days: Number(formData.get("every_x_days") || 0)
    };

    const supabase = createBrowserSupabase();
    await supabase.from("tasks").insert(payload);
    setTitle("");
    event.currentTarget.reset();
    window.location.reload();
  }

  return (
    <form className="space-y-2" onSubmit={handleSubmit}>
      <input
        required
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Task title"
        className="w-full rounded-xl border border-slate-300 px-3 py-2"
      />
      <textarea name="description" placeholder="Description" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
      <select name="assigned_to" className="w-full rounded-xl border border-slate-300 px-3 py-2" required>
        {kids.map((kid) => (
          <option value={kid.id} key={kid.id}>{kid.full_name}</option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <select name="baseline_or_bonus" className="rounded-xl border border-slate-300 px-3 py-2">
          <option value="baseline">baseline</option>
          <option value="bonus">bonus</option>
        </select>
        <input name="dollar_value" defaultValue={1} min={0} step={0.5} type="number" className="rounded-xl border border-slate-300 px-3 py-2" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select name="recurrence_type" className="rounded-xl border border-slate-300 px-3 py-2">
          <option value="daily">daily</option>
          <option value="weekly">weekly</option>
          <option value="every_x_days">every X days</option>
          <option value="one_time">one-time</option>
        </select>
        <input name="every_x_days" defaultValue={0} type="number" min={0} className="rounded-xl border border-slate-300 px-3 py-2" />
      </div>
      <button className="btn-primary w-full" type="submit">Create task</button>
    </form>
  );
}
