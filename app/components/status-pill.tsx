import clsx from "clsx";

export function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={clsx("rounded-full px-2 py-1 text-xs font-semibold", {
        "bg-emerald-100 text-emerald-700": status === "approved" || status === "good",
        "bg-amber-100 text-amber-700": status === "pending" || status === "warning",
        "bg-rose-100 text-rose-700": status === "rejected" || status === "not_ok"
      })}
    >
      {status.replace("_", " ")}
    </span>
  );
}
