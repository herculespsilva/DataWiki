"use client";

import { LogOut, User } from "lucide-react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function UserMenu({ onSignOut }: { onSignOut: () => void }) {
  const { data } = useSession();
  if (!data?.user) return null;
  return (
    <div className="flex items-center gap-2">
      <span className="hidden max-w-[160px] truncate text-xs text-[#605e5c] dark:text-[#c8c6c4] sm:inline">
        <User className="mr-1 inline h-3.5 w-3.5" />
        {data.user.email ?? data.user.name}
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={onSignOut}>
        <LogOut className="h-4 w-4" />
        <span className="hidden sm:inline">Sair</span>
      </Button>
    </div>
  );
}
