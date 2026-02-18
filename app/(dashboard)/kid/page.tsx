import { formatISO } from "date-fns";
import { redirect } from "next/navigation";
import { CompleteTaskButton, ProposedTaskForm } from "@/app/components/kid-actions";
import { ProgressBar } from "@/app/components/progress-bar";
import { SignOutButton } from "@/app/components/sign-out-button";
import { StatusPill } from "@/app/components/status-pill";
import { getBonusEarned, getOverdueCount, getWeekRange, isBaselineCurrent, privilegeStates } from "@/app/lib/calculations";
import { createServerSupabase } from "@/app/lib/supabase-server";
import { SchoolStatus, TaskInstance } from "@/app/lib/types";

export default async function KidPage() {
  const supabase = createServerSupabase();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/auth");

  const { data: profile } = await supabase.from("profiles").select("id, full_name, role").eq("id", user.id).single();
  if (profile?.role !== "kid") redirect("/parent");

  const { weekStart, weekEnd } = getWeekRange();

  const { data: instancesRaw } = await supabase
    .from("task_instances")
    .select("id, task_id, kid_id, due_date, completed_at, approval_status, tasks!inner(title, baseline_or_bonus, dollar_value)")
    .eq("kid_id", user.id)
    .gte("due_date", formatISO(weekStart, { representation: "date" }))
    .lte("due_date", formatISO(weekEnd, { representation: "date" }))
    .order("due_date");

  const instances = (instancesRaw ?? []) as unknown as TaskInstance[];

  const { data: school } = await supabase
    .from("school_checkins")
    .select("status")
    .eq("kid_id", user.id)
    .eq("week_start", formatISO(weekStart, { representation: "date" }))
    .single();

  const schoolStatus = (school?.status ?? "warning") as SchoolStatus;
  const baselineCurrent = isBaselineCurrent(instances);
  const bonusEarned = getBonusEarned(instances);
  const allowance = (baselineCurrent ? 15 : 0) + bonusEarned;
  const overdueCount = getOverdueCount(instances);
  const privileges = privilegeStates({ baselineCurrent, schoolStatus, overdueCount });

  const { data: proposals } = await supabase
    .from("proposed_tasks")
    .select("id, title, approval_status")
    .eq("kid_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-4">
      <header className="card flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">My Week</h1>
          <p className="text-sm text-slate-600">Hi {profile.full_name}</p>
        </div>
        <SignOutButton />
      </header>

      <section className="card space-y-3">
        <ProgressBar label="Allowance" value={allowance} max={20} />
        <ProgressBar label="Bonus" value={bonusEarned} max={5} />
        <div className="flex items-center justify-between">
          <span className="text-sm">Baseline status</span>
          <StatusPill status={baselineCurrent ? "approved" : "pending"} />
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Task checklist</h2>
        {instances.map((instance) => (
          <div key={instance.id} className="rounded-xl border border-slate-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-medium">{instance.tasks.title}</p>
              <StatusPill status={instance.approval_status} />
            </div>
            <p className="text-xs text-slate-600">Due {instance.due_date}</p>
            {instance.completed_at ? (
              <p className="mt-2 text-xs text-emerald-700">Completed. Waiting for parent approval.</p>
            ) : (
              <div className="mt-2">
                <CompleteTaskButton instanceId={instance.id} />
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Privileges</h2>
        {Object.entries(privileges).map(([name, data]) => (
          <div key={name} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3">
            <div>
              <p className="font-medium capitalize">{name}</p>
              <p className="text-xs text-slate-600">{data.reason}</p>
            </div>
            <StatusPill status={data.unlocked ? "approved" : "rejected"} />
          </div>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Propose a Task</h2>
        <ProposedTaskForm kidId={user.id} />
        {(proposals ?? []).map((proposal) => (
          <div key={proposal.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-2">
            <span className="text-sm">{proposal.title}</span>
            <StatusPill status={proposal.approval_status} />
          </div>
        ))}
      </section>
    </div>
  );
}
