import "server-only";
import { notFound } from "next/navigation";
import { getAdminContext } from "./admin";
import { createSupabaseServer } from "./supabase/server";
import { getDictionary, isLocale, type Locale } from "./i18n";

/** Common prelude for dashboard pages. */
export async function adminPage(localeParam: string, need: "staff" | "admin" = "staff") {
  if (!isLocale(localeParam)) notFound();
  const locale = localeParam as Locale;
  const ctx = await getAdminContext();
  const full = getDictionary(locale);
  const t = full.admin;
  const forbidden = !ctx || (need === "admin" && ctx.role !== "admin");
  const db = await createSupabaseServer();
  const ct = { ...t.common, userNotFound: t.settings.userNotFound };
  return { locale, ctx: ctx!, t, full, db, forbidden, ct };
}
