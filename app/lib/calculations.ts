import { endOfWeek, isBefore, parseISO, startOfWeek } from "date-fns";
import { SchoolStatus, TaskInstance } from "@/app/lib/types";

const BONUS_CAP = 5;

export function getWeekRange(now = new Date()) {
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  return { weekStart, weekEnd };
}

export function isBaselineCurrent(instances: TaskInstance[]) {
  const baseline = instances.filter((instance) => instance.tasks.baseline_or_bonus === "baseline");
  return baseline.length > 0 && baseline.every((item) => item.approval_status === "approved");
}

export function getBonusEarned(instances: TaskInstance[]) {
  const total = instances
    .filter(
      (instance) =>
        instance.tasks.baseline_or_bonus === "bonus" &&
        instance.approval_status === "approved"
    )
    .reduce((sum, current) => sum + current.tasks.dollar_value, 0);

  return Math.min(BONUS_CAP, total);
}

export function getOverdueCount(instances: TaskInstance[]) {
  const now = new Date();
  return instances.filter((instance) => {
    const due = parseISO(instance.due_date);
    return isBefore(due, now) && instance.approval_status !== "approved";
  }).length;
}

export function privilegeStates({
  baselineCurrent,
  schoolStatus,
  overdueCount
}: {
  baselineCurrent: boolean;
  schoolStatus: SchoolStatus;
  overdueCount: number;
}) {
  const sharedRule = baselineCurrent && schoolStatus !== "not_ok";
  return {
    friends: {
      unlocked: sharedRule,
      reason: sharedRule ? "Unlocked" : "Need current baseline + school not flagged not_ok"
    },
    screenTime: {
      unlocked: sharedRule,
      reason: sharedRule ? "Unlocked" : "Need current baseline + school not flagged not_ok"
    },
    rides: {
      unlocked: baselineCurrent && schoolStatus === "good",
      reason:
        baselineCurrent && schoolStatus === "good"
          ? "Unlocked"
          : "Need current baseline + school status good"
    },
    concerts: {
      unlocked: baselineCurrent && schoolStatus === "good" && overdueCount === 0,
      reason:
        baselineCurrent && schoolStatus === "good" && overdueCount === 0
          ? "Unlocked"
          : "Need current baseline + school good + no overdue tasks"
    }
  };
}
