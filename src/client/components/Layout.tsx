import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { Link } from "./Link";
import type { ComponentChildren } from "preact";
import { getSession, logout } from "../lib/api";

export function Layout({ children }: { children: ComponentChildren }) {
  const { route } = useLocation();
  const [user, setUser] = useState<{ email: string } | null>(null);
  const publicPaths = ["/login", "/register"];
  const isPublic = publicPaths.includes(route);

  useEffect(() => {
    getSession().then((s) => setUser(s?.user ?? null));
  }, [route]);

  useEffect(() => {
    if (!user && !isPublic) route("/login");
  }, [user, isPublic]);

  if (!user && !isPublic) return <div class="p-8">Loading…</div>;
  if (isPublic) return <>{children}</>;

  return (
    <div class="min-h-screen flex flex-col">
      <header class="navbar bg-base-100 border-b border-base-300 px-4 sticky top-0 z-40">
        <div class="flex-1">
          <Link href="/" class="btn btn-ghost text-lg font-semibold text-primary">
            PhoneCompare
          </Link>
        </div>
        <nav class="flex-none gap-1 flex-wrap justify-end">
          <Link href="/" class="btn btn-ghost btn-sm">Phones</Link>
          <Link href="/processors" class="btn btn-ghost btn-sm">Chipsets</Link>
          <Link href="/families" class="btn btn-ghost btn-sm">Variants</Link>
          <Link href="/compare" class="btn btn-ghost btn-sm">Compare</Link>
          <Link href="/settings" class="btn btn-ghost btn-sm">Settings</Link>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            onClick={async () => {
              await logout();
              route("/login");
            }}
          >
            Logout
          </button>
        </nav>
      </header>
      <main class="flex-1 p-4 max-w-7xl mx-auto w-full">{children}</main>
    </div>
  );
}
