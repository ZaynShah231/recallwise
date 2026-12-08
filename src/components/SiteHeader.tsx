import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "./Logo";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-line bg-white/80 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="flex items-center gap-1 text-sm sm:gap-4">
          <Link href="/check" className="hidden rounded px-2 py-1 no-underline hover:text-forest-700 sm:inline">Free check</Link>
          <Link href="/pricing" className="rounded px-2 py-1 no-underline hover:text-forest-700">Pricing</Link>
          <Link href="/guides" className="hidden rounded px-2 py-1 no-underline hover:text-forest-700 sm:inline">Guides</Link>
          {user ? (
            <Link href="/dashboard" className="btn-primary no-underline">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="rounded px-2 py-1 no-underline hover:text-forest-700">Sign in</Link>
              <Link href="/login?mode=signup" className="btn-primary no-underline">Start free</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
