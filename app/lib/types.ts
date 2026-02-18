export type Role = "parent" | "kid";
export type TaskCategory = "baseline" | "bonus";
export type RecurrenceType = "daily" | "weekly" | "every_x_days" | "one_time";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type SchoolStatus = "good" | "warning" | "not_ok";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
};

export type TaskInstance = {
  id: string;
  task_id: string;
  kid_id: string;
  due_date: string;
  completed_at: string | null;
  approval_status: ApprovalStatus;
  tasks: {
    title: string;
    baseline_or_bonus: TaskCategory;
    dollar_value: number;
  };
};

export type ProposedTask = {
  id: string;
  kid_id: string;
  title: string;
  description: string;
  approval_status: ApprovalStatus;
};

export type SchoolCheckIn = {
  kid_id: string;
  week_start: string;
  status: SchoolStatus;
};
