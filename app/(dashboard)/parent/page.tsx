import { formatISO } from "date-fns";
import { redirect } from "next/navigation";
import { ApprovalButtons, CreateTaskForm, SchoolStatusSelect } from "@/app/components/parent-actions";
import { ProgressBar } from "@/app/components/progress-bar";
import { SignOutButton } from "@/app/components/sign-out-button";
import { StatusPill } from "@/app/components/status-pill";
import { getBonusEarned, getOverdueCount, getWeekRange, isBaselineCurrent } from "@/app/lib/calculations";
import { createServerSupabase } from "@/app/lib/supabase-server";
import { SchoolStatus, TaskInstance } from "@/app/lib/types";

export default async function ParentPage() {
  const supabase = createServerSupabase();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  if (profile?.role !== "parent") redirect("/kid");

  const { weekStart, weekEnd } = getWeekRange();
  const weekStartIso = formatISO(weekStart, { representation: "date" });
  const weekEndIso = formatISO(weekEnd, { representation: "date" });

  const { data: kids } = await supabase.from("profiles").select("id, full_name").eq("role", "kid").order("full_name");

  const kidCards = await Promise.all(
    (kids ?? []).map(async (kid) => {
      const { data: instancesRaw } = await supabase
        .from("task_instances")
        .select("id, task_id, kid_id, due_date, completed_at, approval_status, tasks!inner(title, baseline_or_bonus, dollar_value)")
        .eq("kid_id", kid.id)
        .gte("due_date", weekStartIso)
        .lte("due_date", weekEndIso);

      const instances = (instancesRaw ?? []) as unknown as TaskInstance[];
      const baselineCurrent = isBaselineCurrent(instances);
      const bonusEarned = getBonusEarned(instances);
      const allowance = (baselineCurrent ? 15 : 0) + bonusEarned;
      const overdueCount = getOverdueCount(instances);

      const { data: school } = await supabase
        .from("school_checkins")
        .select("status")
        .eq("kid_id", kid.id)
        .eq("week_start", weekStartIso)
        .single();

      return {
        kid,
        baselineCurrent,
        bonusEarned,
        allowance,
        overdueCount,
        schoolStatus: (school?.status ?? "warning") as SchoolStatus
      };
    })
  );

  const { data: pendingTaskCompletions } = await supabase
    .from("task_instances")
    .select("id, due_date, profiles!task_instances_kid_id_fkey(full_name), tasks!inner(title)")
    .eq("approval_status", "pending")
    .not("completed_at", "is", null)
    .order("due_date");

  const { data: pendingProposals } = await supabase
    .from("proposed_tasks")
    .select("id, title, description, profiles!proposed_tasks_kid_id_fkey(full_name)")
    .eq("approval_status", "pending")
    .order("created_at");

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title, baseline_or_bonus, dollar_value, recurrence_type, profiles!tasks_assigned_to_fkey(full_name)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4 pb-8">
      <header className="card flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Parent Dashboard</h1>
          <p className="text-sm text-slate-600">{profile.full_name}</p>
        </div>
        <SignOutButton />
      </header>

      <section className="space-y-2">
        <h2 className="px-1 text-lg font-semibold">Weekly Dashboard</h2>
        {kidCards.map((card) => (
          <article className="card space-y-2" key={card.kid.id}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">{card.kid.full_name}</h3>
              <StatusPill status={card.schoolStatus} />
            </div>
            <ProgressBar label="Allowance earned" value={card.allowance} max={20} />
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p>Baseline: {card.baselineCurrent ? "Complete" : "In progress"}</p>
              <p>Bonus: ${card.bonusEarned.toFixed(2)}</p>
              <p>Overdue tasks: {card.overdueCount}</p>
              <div className="flex items-center gap-2">
                <span>School:</span>
                <SchoolStatusSelect kidId={card.kid.id} weekStart={weekStartIso} current={card.schoolStatus} />
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Approvals Inbox</h2>
        <h3 className="font-medium">Task completions</h3>
        {(pendingTaskCompletions ?? []).map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-3">
            <p className="font-medium">{item.tasks.title}</p>
            <p className="text-xs text-slate-600">
              {item.profiles.full_name} • due {item.due_date}
            </p>
            <div className="mt-2">
              <ApprovalButtons table="task_instances" id={item.id} />
            </div>
          </div>
        ))}

        <h3 className="font-medium">Kid proposed tasks</h3>
        {(pendingProposals ?? []).map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 p-3">
            <p className="font-medium">{item.title}</p>
            <p className="text-xs text-slate-600">{item.profiles.full_name}</p>
            <p className="text-sm">{item.description}</p>
            <div className="mt-2">
              <ApprovalButtons table="proposed_tasks" id={item.id} />
            </div>
          </div>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">Task Management</h2>
        <CreateTaskForm kids={kids ?? []} />
        {(tasks ?? []).slice(0, 8).map((task) => (
          <div key={task.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-2 text-sm">
            <div>
              <p className="font-medium">{task.title}</p>
              <p className="text-xs text-slate-600">
                {task.profiles.full_name} • {task.recurrence_type}
              </p>
            </div>
            <p>
              {task.baseline_or_bonus} ${task.dollar_value}
            </p>
          </div>
        ))}
      </section>

      <section className="card space-y-2">
        <h2 className="text-lg font-semibold">Weekly Summary</h2>
        {kidCards.map((card) => (
          <p key={card.kid.id} className="text-sm">
            {card.kid.full_name}: baseline {card.baselineCurrent ? "met" : "not met"}, bonus ${card.bonusEarned.toFixed(2)}, allowance ${card.allowance.toFixed(2)}.
          </p>
        ))}
      </section>
    </div>
  );
}
