"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { Input } from "@/components/ui/input";
import { signOut } from "next-auth/react";

export function AppHeader({
  tenantSlug,
  defaultSearch,
}: {
  tenantSlug: string;
  defaultSearch?: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#edebe9] bg-white/95 backdrop-blur dark:border-[#3d3d3d] dark:bg-[#141414]/95">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4">
        <Link
          href={`/t/${tenantSlug}`}
          className="shrink-0 text-sm font-semibold text-[#0078d4]"
        >
          DataWiki
        </Link>
        <form action={`/t/${tenantSlug}/search`} className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#8a8886]" />
          <Input
            name="q"
            defaultValue={defaultSearch}
            placeholder="Busca global no tenant…"
            className="pl-9"
          />
        </form>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <UserMenu onSignOut={() => signOut({ callbackUrl: "/" })} />
        </div>
      </div>
    </header>
  );
}
