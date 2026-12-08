import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/actions/auth";
import { isAdmin, requireOnboardedUser } from "@/lib/auth";
import { planInfo } from "@/lib/plans";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireOnboardedUser();
  const links = [
    ["/dashboard", "Dashboard"],
    ["/items", "Watched items"],
    ["/history", "Check log"],
    ["/settings", "Settings"],
    ["/billing", "Plan"],
    ...(isAdmin(user) ? [["/admin", "Admin"]] : []),
  ];
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-gray-600 sm:inline">{user.email}</span>
            <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-semibold text-forest-700">{planInfo(user.plan).name}</span>
            <form action={logoutAction}>
              <button className="text-gray-600 underline hover:text-ink" type="submit">Sign out</button>
            </form>
          </div>
        </div>
        <nav className="container-page flex gap-1 overflow-x-auto pb-2 text-sm" aria-label="Main">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-1.5 no-underline hover:bg-forest-50">
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="container-page flex-1 py-8">{children}</main>
      <footer className="container-page py-8 text-xs text-gray-500">
        Recall data: U.S. CPSC, NHTSA, FDA. Results are possible matches, not a safety guarantee.{" "}
        <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link>
      </footer>
    </>
  );
}
