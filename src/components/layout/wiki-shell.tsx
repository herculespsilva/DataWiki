"use client";

import Link from "next/link";
import { ChevronRight, Home, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Input } from "@/components/ui/input";
import { signOut } from "next-auth/react";
import { UserMenu } from "@/components/layout/user-menu";

export type WikiNavItem = {
  id: string;
  title: string;
  slug: string;
  href: string;
  depth: number;
  children?: WikiNavItem[];
};

function NavTree({ items, currentSlug }: { items: WikiNavItem[]; currentSlug?: string }) {
  return (
    <ul className="space-y-0.5 text-sm">
      {items.map((item) => (
        <li key={item.id} style={{ paddingLeft: Math.max(0, item.depth) * 10 }}>
          <Link
            href={item.href}
            className={cn(
              "block rounded px-2 py-1.5 hover:bg-[#f3f2f1] dark:hover:bg-[#2d2d2d]",
              currentSlug === item.slug &&
                "bg-[#edebe9] font-medium text-[#0078d4] dark:bg-[#323130] dark:text-[#479ef5]",
            )}
          >
            {item.title}
          </Link>
          {item.children && item.children.length > 0 && (
            <NavTree items={item.children} currentSlug={currentSlug} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function WikiShell({
  tenantSlug,
  clientSlug,
  clientName,
  breadcrumb,
  sidebarTitle,
  navItems,
  currentWikiSlug,
  children,
  searchDefault,
}: {
  tenantSlug: string;
  clientSlug: string;
  clientName: string;
  breadcrumb: { label: string; href?: string }[];
  sidebarTitle: string;
  navItems: WikiNavItem[];
  currentWikiSlug?: string;
  children: React.ReactNode;
  searchDefault?: string;
}) {
  return (
    <div className="min-h-screen bg-[#faf9f8] text-[#323130] dark:bg-[#1a1a1a] dark:text-[#f3f2f1]">
      <header className="sticky top-0 z-40 border-b border-[#edebe9] bg-white/95 backdrop-blur dark:border-[#3d3d3d] dark:bg-[#141414]/95">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4">
          <Link
            href={`/t/${tenantSlug}`}
            className="flex items-center gap-2 text-sm font-semibold text-[#0078d4]"
          >
            <span className="hidden sm:inline">DataWiki</span>
            <Home className="h-4 w-4 sm:hidden" />
          </Link>
          <div className="hidden flex-1 items-center gap-2 md:flex">
            <form
              action={`/t/${tenantSlug}/search`}
              className="relative max-w-md flex-1"
            >
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#8a8886]" />
              <Input
                name="q"
                defaultValue={searchDefault}
                placeholder="Busca global no tenant..."
                className="pl-9"
              />
            </form>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserMenu onSignOut={() => signOut({ callbackUrl: "/" })} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-[#edebe9] bg-white px-3 py-4 dark:border-[#3d3d3d] dark:bg-[#141414] lg:block">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#8a8886]">
            Cliente
          </div>
          <Link
            href={`/t/${tenantSlug}/c/${clientSlug}`}
            className="mb-4 block rounded px-2 py-2 text-sm font-medium hover:bg-[#f3f2f1] dark:hover:bg-[#2d2d2d]"
          >
            {clientName}
          </Link>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8a8886]">
            {sidebarTitle}
          </div>
          <NavTree items={navItems} currentSlug={currentWikiSlug} />
          <div className="mt-6 space-y-1 border-t border-[#edebe9] pt-4 dark:border-[#3d3d3d]">
            <Link
              href={`/t/${tenantSlug}/c/${clientSlug}/servers`}
              className="block rounded px-2 py-1.5 text-sm hover:bg-[#f3f2f1] dark:hover:bg-[#2d2d2d]"
            >
              Servidores
            </Link>
            <Link
              href={`/t/${tenantSlug}/c/${clientSlug}/projects`}
              className="block rounded px-2 py-1.5 text-sm hover:bg-[#f3f2f1] dark:hover:bg-[#2d2d2d]"
            >
              Projetos
            </Link>
            <Link
              href={`/t/${tenantSlug}/templates`}
              className="block rounded px-2 py-1.5 text-sm hover:bg-[#f3f2f1] dark:hover:bg-[#2d2d2d]"
            >
              Templates
            </Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 lg:px-10">
          <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[#605e5c] dark:text-[#c8c6c4]">
            {breadcrumb.map((b, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5" />}
                {b.href ? (
                  <Link href={b.href} className="hover:text-[#0078d4]">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-[#323130] dark:text-[#f3f2f1]">{b.label}</span>
                )}
              </span>
            ))}
          </div>
          <div className="rounded-lg border border-[#edebe9] bg-white p-6 shadow-sm dark:border-[#3d3d3d] dark:bg-[#141414]">
            {children}
          </div>
          <div className="mt-4 flex justify-center lg:hidden">
            <Link
              href={`/t/${tenantSlug}/c/${clientSlug}`}
              className="rounded border border-[#e1e1e1] bg-white px-3 py-1.5 text-sm font-medium text-[#323130] dark:border-[#3d3d3d] dark:bg-[#1f1f1f] dark:text-[#f3f2f1]"
            >
              Menu do cliente
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
