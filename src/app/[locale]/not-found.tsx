import Link from "next/link";
import { Emblem } from "@/components/site/Logo";

// Rendered inside the [locale] root layout; text is trilingual because the locale is unknown here.
export default function NotFound() {
  return (
    <main className="on-dark flex min-h-screen flex-col items-center justify-center bg-forest-900 px-6 text-center text-ivory">
      <Emblem className="h-24 w-20 text-gold" />
      <h1 className="mt-8 text-5xl">Page introuvable</h1>
      <p className="mt-3 text-ivory/70">Page not found · <span lang="ar">الصفحة غير موجودة</span></p>
      <Link href="/" className="btn btn-gold mt-10">Accueil · Home · <span lang="ar">الرئيسية</span></Link>
    </main>
  );
}
