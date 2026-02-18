import { redirect } from "next/navigation";
import { createServerSupabase } from "@/app/lib/supabase-server";

export default async function DashboardRouterPage() {
  const supabase = createServerSupabase();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "parent") {
    redirect("/parent");
  }

  redirect("/kid");
}
