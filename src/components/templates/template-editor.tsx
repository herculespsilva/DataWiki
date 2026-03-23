"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ProjectSectionFieldType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const FIELD_TYPES: ProjectSectionFieldType[] = [
  "MARKDOWN",
  "LONG_TEXT",
  "TEXT",
  "CHECKLIST",
  "BOOLEAN",
];

export function TemplateEditor({
  tenantSlug,
  templateSlug,
  initialName,
  initialDescription,
  initialSections,
}: {
  tenantSlug: string;
  templateSlug: string;
  initialName: string;
  initialDescription: string | null;
  initialSections: {
    id: string;
    key: string;
    title: string;
    fieldType: ProjectSectionFieldType;
    helpText: string | null;
  }[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [sections, setSections] = useState(initialSections);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch(
      `/api/tenants/${tenantSlug}/templates/${templateSlug}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || null,
          sections: sections.map((s) => ({
            id: s.id.startsWith("new-") ? undefined : s.id,
            key: s.key,
            title: s.title,
            fieldType: s.fieldType,
            helpText: s.helpText || null,
          })),
        }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setMsg((j as { error?: string }).error ?? "Erro ao salvar.");
      return;
    }
    setMsg("Salvo. Projetos passam a exibir a nova estrutura.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-[#edebe9] bg-white p-4 dark:border-[#3d3d3d] dark:bg-[#141414]">
        <label className="block text-sm font-medium">
          Nome
          <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="mt-3 block text-sm font-medium">
          Descrição
          <Textarea
            className="mt-1 min-h-[80px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
      </div>

      <div className="rounded border border-[#edebe9] bg-white p-4 dark:border-[#3d3d3d] dark:bg-[#141414]">
        <h2 className="font-semibold">Seções do template</h2>
        <p className="mt-1 text-xs text-[#8a8886]">
          Chave estável (<code className="font-mono">key</code>) ajuda em integrações. Seções
          removidas que ainda têm dados em projetos não são apagadas automaticamente.
        </p>
        <ul className="mt-4 space-y-4">
          {sections.map((s, idx) => (
            <li
              key={s.id}
              className="rounded border border-[#f3f2f1] p-3 dark:border-[#2d2d2d]"
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-xs font-medium">
                  Título
                  <Input
                    className="mt-1"
                    value={s.title}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = { ...s, title: e.target.value };
                      setSections(next);
                    }}
                  />
                </label>
                <label className="text-xs font-medium">
                  Key
                  <Input
                    className="mt-1 font-mono text-xs"
                    value={s.key}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = { ...s, key: e.target.value };
                      setSections(next);
                    }}
                  />
                </label>
                <label className="text-xs font-medium">
                  Tipo de campo
                  <select
                    className="mt-1 w-full rounded border border-[#e1e1e1] bg-white px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#141414]"
                    value={s.fieldType}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = {
                        ...s,
                        fieldType: e.target.value as ProjectSectionFieldType,
                      };
                      setSections(next);
                    }}
                  >
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium">
                  Texto de ajuda
                  <Input
                    className="mt-1"
                    value={s.helpText ?? ""}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = { ...s, helpText: e.target.value || null };
                      setSections(next);
                    }}
                  />
                </label>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 text-[#d13438]"
                onClick={() => setSections(sections.filter((_, i) => i !== idx))}
              >
                Remover da lista
              </Button>
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() =>
            setSections([
              ...sections,
              {
                id: `new-${Date.now()}`,
                key: "nova-secao",
                title: "Nova seção",
                fieldType: "MARKDOWN",
                helpText: null,
              },
            ])
          }
        >
          Adicionar seção
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={saving}>
          {saving ? "Salvando…" : "Salvar template"}
        </Button>
        {msg && <span className="text-sm text-[#107c10]">{msg}</span>}
      </div>
    </div>
  );
}
