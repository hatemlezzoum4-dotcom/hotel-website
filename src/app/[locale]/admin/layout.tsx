import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Dashboard" };

export default function AdminRoot({ children }: LayoutProps<"/[locale]/admin">) {
  return <div className="admin-shell min-h-screen bg-slate-50 text-slate-900">{children}</div>;
}
