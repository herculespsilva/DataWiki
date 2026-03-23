"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NewProjectForm({
  tenantSlug,
  clientSlug,
  templates,
}: {
  tenantSlug: string;
  clientSlug: string;
  templates: { slug: string; name: string; description: string | null }[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [templateSlug, setTemplateSlug] = useState(templates[0]?.slug ?? "");
  const [status, setStatus] = useState("ativo");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setMsg(null);
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/projects`,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: slug || undefined,
          templateSlug,
          status,
        }),
      },
    );
    setLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setMsg((j as { error?: string }).error ?? "Erro.");
      return;
    }
    const p = (await res.json()) as { slug: string };
    router.push(`/t/${tenantSlug}/c/${clientSlug}/projects/${p.slug}`);
  }

  return (
    <div className="max-w-lg space-y-4">
      <label className="block text-sm font-medium">
        Nome
        <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block text-sm font-medium">
        Slug (opcional)
        <Input className="mt-1 font-mono text-xs" value={slug} onChange={(e) => setSlug(e.target.value)} />
      </label>
      <label className="block text-sm font-medium">
        Tipo de projeto (template)
        <select
          className="mt-1 w-full rounded border border-[#e1e1e1] bg-white px-3 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#141414]"
          value={templateSlug}
          onChange={(e) => setTemplateSlug(e.target.value)}
        >
          {templates.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      {templates.find((t) => t.slug === templateSlug)?.description && (
        <p className="text-xs text-[#605e5c]">
          {templates.find((t) => t.slug === templateSlug)?.description}
        </p>
      )}
      <label className="block text-sm font-medium">
        Status
        <Input className="mt-1" value={status} onChange={(e) => setStatus(e.target.value)} />
      </label>
      <Button type="button" onClick={submit} disabled={loading || !name.trim() || !templateSlug}>
        {loading ? "Criando…" : "Criar projeto"}
      </Button>
      {msg && <p className="text-sm text-[#d13438]">{msg}</p>}
    </div>
  );
}
