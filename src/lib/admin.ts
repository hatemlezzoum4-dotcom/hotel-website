import "server-only";
import { cache } from "react";
import { createSupabaseServer } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";

export interface AdminContext {
  userId: string;
  email: string;
  role: "admin" | "staff";
}

/** Current dashboard user, or null (not signed in / not in `admins`). One lookup per request. */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  if (!isSupabaseConfigured()) return null;
  const db = await createSupabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db.from("admins").select("role,email").eq("user_id", auth.user.id).maybeSingle();
  if (!data) return null;
  return { userId: auth.user.id, email: data.email ?? auth.user.email ?? "", role: data.role };
});

export async function getSignedInEmail() {
  if (!isSupabaseConfigured()) return null;
  const db = await createSupabaseServer();
  const { data } = await db.auth.getUser();
  return data.user?.email ?? null;
}
