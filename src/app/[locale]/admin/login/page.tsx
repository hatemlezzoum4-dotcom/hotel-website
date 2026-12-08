import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/site/Logo";

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/admin/login">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const t = getDictionary(locale).admin.login;
  const next = typeof sp.next === "string" && sp.next.startsWith(`/${locale}/admin`) ? sp.next : `/${locale}/admin`;
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-forest-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_100%,rgba(197,164,109,.3),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo />
          <p className="max-w-sm font-serif text-4xl leading-tight text-ivory" style={{ fontFamily: "var(--font-serif)" }}>{t.title}</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo tone="dark" /></div>
          <h1 className="text-2xl">{t.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
          {isSupabaseConfigured() ? <LoginForm next={next} t={t} /> : <p className="mt-8 rounded-md bg-amber-50 p-4 text-sm text-amber-900">{t.notConfigured}</p>}
        </div>
      </div>
    </main>
  );
}
