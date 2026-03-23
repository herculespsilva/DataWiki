"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const res = await signIn("dev-email", {
      email,
      redirect: true,
      callbackUrl: "/t/demo",
    });
    if (res?.error) setErr("Falha no login.");
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 border-t border-[#edebe9] pt-4 dark:border-[#3d3d3d]">
      <p className="text-xs font-semibold uppercase text-[#8a8886]">
        Desenvolvimento
      </p>
      <Input
        type="email"
        required
        placeholder="seu.email@empresa.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {err && <p className="text-sm text-[#d13438]">{err}</p>}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Entrando…" : "Entrar com e-mail (dev)"}
      </Button>
    </form>
  );
}
