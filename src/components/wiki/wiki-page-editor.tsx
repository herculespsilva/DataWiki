"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkdownSplitEditor } from "@/components/markdown/markdown-split-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WikiPageEditor({
  tenantSlug,
  clientSlug,
  pageSlug,
  initialTitle,
  initialContent,
  parentOptions,
  initialParentSlug,
}: {
  tenantSlug: string;
  clientSlug: string;
  pageSlug: string;
  initialTitle: string;
  initialContent: string;
  parentOptions: { slug: string; title: string }[];
  initialParentSlug: string;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [parentSlug, setParentSlug] = useState(initialParentSlug);
  const [changeNote, setChangeNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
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
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/wiki/pages/${pageSlug}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          contentMarkdown: content,
          parentId,
          changeNote: changeNote || undefined,
        }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      setMsg("Erro ao salvar.");
      return;
    }
    router.refresh();
    router.push(`/t/${tenantSlug}/c/${clientSlug}/p/${pageSlug}`);
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Título
        <Input
          className="mt-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="block text-sm font-medium">
        Página pai (opcional)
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
      <label className="block text-sm font-medium">
        Comentário da alteração
        <Input
          className="mt-1"
          value={changeNote}
          onChange={(e) => setChangeNote(e.target.value)}
          placeholder="Ex.: Atualizado após mudança de IP"
        />
      </label>
      <MarkdownSplitEditor value={content} onChange={setContent} />
      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? "Salvando…" : "Salvar"}
        </Button>
        {msg && <span className="text-sm text-[#d13438]">{msg}</span>}
      </div>
    </div>
  );
}
