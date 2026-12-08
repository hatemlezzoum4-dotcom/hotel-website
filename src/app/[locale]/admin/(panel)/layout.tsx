import { notFound, redirect } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getAdminContext, getSignedInEmail } from "@/lib/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Sidebar } from "@/components/admin/Sidebar";
import { signOut } from "@/app/actions/admin";

export default async function PanelLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (!isSupabaseConfigured()) redirect(`/${locale}/admin/login`);
  const t = getDictionary(locale).admin;
  const ctx = await getAdminContext();
  if (!ctx) {
    const email = await getSignedInEmail();
    if (!email) redirect(`/${locale}/admin/login`);
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="admin-card max-w-md p-8 text-center">
          <p className="text-slate-700">{t.login.notAdmin}</p>
          <p className="mt-1 text-sm text-slate-500">{email}</p>
          <form action={signOut.bind(null, locale)} className="mt-6"><button className="admin-btn admin-btn-primary">{t.nav.logout}</button></form>
        </div>
      </main>
    );
  }
  return (
    <div className="lg:flex">
      <Sidebar locale={locale} t={t.nav} email={ctx.email} role={ctx.role} roleLabel={ctx.role === "admin" ? t.settings.roleAdmin : t.settings.roleStaff} signOut={signOut.bind(null, locale)} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
