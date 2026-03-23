"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MarkdownSplitEditor } from "@/components/markdown/markdown-split-editor";
import { Button } from "@/components/ui/button";

export function ClientOverviewEditor({
  tenantSlug,
  clientSlug,
  canEdit,
  initialMarkdown,
}: {
  tenantSlug: string;
  clientSlug: string;
  canEdit: boolean;
  initialMarkdown: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [md, setMd] = useState(initialMarkdown);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bodyMarkdown: md }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      setMsg("Falha ao salvar.");
      return;
    }
    setMsg("Salvo.");
    router.refresh();
  }

  if (!canEdit) return null;

  return (
    <div className="rounded-lg border border-dashed border-[#c8c6c4] p-4 dark:border-[#605e5c]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">Editar página principal (Markdown)</span>
        <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(!open)}>
          {open ? "Fechar editor" : "Abrir editor"}
        </Button>
      </div>
      {open && (
        <div className="mt-4">
          <MarkdownSplitEditor value={md} onChange={setMd} />
          <div className="mt-3 flex items-center gap-3">
            <Button type="button" onClick={save} disabled={saving}>
              {saving ? "Salvando…" : "Salvar visão do cliente"}
            </Button>
            {msg && <span className="text-sm text-[#107c10]">{msg}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
