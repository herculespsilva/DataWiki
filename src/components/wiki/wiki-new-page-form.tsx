"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkdownSplitEditor } from "@/components/markdown/markdown-split-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WikiNewPageForm({
  tenantSlug,
  clientSlug,
  parentOptions,
}: {
  tenantSlug: string;
  clientSlug: string;
  parentOptions: { slug: string; title: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [parentSlug, setParentSlug] = useState("");
  const [content, setContent] = useState("# \n");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function create() {
    setSaving(true);
    setMsg(null);
    let parentId: string | null = null;
    if (parentSlug) {
      const resList = await fetch(
        `/api/tenants/${tenantSlug}/clients/${clientSlug}/wiki/pages`,
        { credentials: "include" },
      );
      const all = (await resList.json()) as { id: string; slug: string }[];
      parentId = all.find((p) => p.slug === parentSlug)?.id ?? null;
    }

    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/wiki/pages`,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          parentId,
          contentMarkdown: content,
        }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setMsg((j as { error?: string }).error ?? "Erro ao criar.");
      return;
    }
    const page = (await res.json()) as { slug: string };
    router.push(`/t/${tenantSlug}/c/${clientSlug}/p/${page.slug}`);
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Título
        <Input className="mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="block text-sm font-medium">
        Slug (opcional)
        <Input
          className="mt-1 font-mono text-xs"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="gerado a partir do título se vazio"
        />
      </label>
      <label className="block text-sm font-medium">
        Página pai
        <select
          className="mt-1 w-full rounded border border-[#e1e1e1] bg-white px-3 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#141414]"
          value={parentSlug}
          onChange={(e) => setParentSlug(e.target.value)}
        >
          <option value="">— Raiz —</option>
          {parentOptions.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
      <MarkdownSplitEditor value={content} onChange={setContent} />
      <Button type="button" onClick={create} disabled={saving || !title.trim()}>
        {saving ? "Criando…" : "Criar página"}
      </Button>
      {msg && <p className="text-sm text-[#d13438]">{msg}</p>}
    </div>
  );
}
