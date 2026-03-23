"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ProjectSectionFieldType } from "@prisma/client";
import { MarkdownSplitEditor } from "@/components/markdown/markdown-split-editor";
import { MarkdownBody } from "@/components/markdown/markdown-body";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Section = {
  id: string;
  key: string;
  title: string;
  fieldType: ProjectSectionFieldType;
  helpText: string | null;
  sortOrder: number;
};

type ValueRow = {
  sectionId: string;
  markdown: string | null;
  textValue: string | null;
  boolValue: boolean | null;
  checklist: { label: string; done: boolean }[] | null;
  notes: string | null;
  completed: boolean;
};

export function ProjectDetailClient({
  tenantSlug,
  clientSlug,
  projectSlug,
  projectStatus,
  canEdit,
  sections,
  initialValues,
}: {
  tenantSlug: string;
  clientSlug: string;
  projectSlug: string;
  projectStatus: string;
  canEdit: boolean;
  sections: Section[];
  initialValues: ValueRow[];
}) {
  const router = useRouter();
  const [status, setStatus] = useState(projectStatus);
  const [changeNote, setChangeNote] = useState("");
  const [values, setValues] = useState<ValueRow[]>(() => {
    const map = new Map(initialValues.map((v) => [v.sectionId, { ...v }]));
    return sections.map((s) => {
      const existing = map.get(s.id);
      return (
        existing ?? {
          sectionId: s.id,
          markdown: "",
          textValue: "",
          boolValue: null,
          checklist: s.fieldType === "CHECKLIST" ? [] : null,
          notes: "",
          completed: false,
        }
      );
    });
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const valueBySection = useMemo(() => {
    const m = new Map<string, ValueRow>();
    for (const v of values) m.set(v.sectionId, v);
    return m;
  }, [values]);

  function setVal(sectionId: string, patch: Partial<ValueRow>) {
    setValues((prev) =>
      prev.map((v) => (v.sectionId === sectionId ? { ...v, ...patch } : v)),
    );
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/projects/${projectSlug}`,
      {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          changeNote: changeNote || undefined,
          values: values.map((v) => ({
            sectionId: v.sectionId,
            markdown: v.markdown,
            textValue: v.textValue,
            boolValue: v.boolValue,
            checklist: v.checklist,
            notes: v.notes,
            completed: v.completed,
          })),
        }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      setMsg("Erro ao salvar.");
      return;
    }
    setMsg("Salvo.");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {canEdit && (
        <div className="flex flex-wrap items-end gap-3 rounded border border-[#edebe9] p-4 dark:border-[#3d3d3d]">
          <label className="text-sm">
            Status do projeto
            <Input
              className="mt-1 w-48"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
          </label>
          <label className="text-sm">
            Comentário da alteração
            <Input
              className="mt-1 w-64"
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
            />
          </label>
          <Button type="button" onClick={save} disabled={saving}>
            {saving ? "Salvando…" : "Salvar alterações"}
          </Button>
          {msg && <span className="text-sm text-[#107c10]">{msg}</span>}
        </div>
      )}

      {sections.map((sec) => {
        const v = valueBySection.get(sec.id);
        if (!v) return null;

        return (
          <section
            key={sec.id}
            className="border-b border-[#edebe9] pb-8 last:border-0 dark:border-[#3d3d3d]"
          >
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">{sec.title}</h2>
              <label className="flex items-center gap-2 text-sm text-[#605e5c]">
                <input
                  type="checkbox"
                  checked={v.completed}
                  disabled={!canEdit}
                  onChange={(e) => setVal(sec.id, { completed: e.target.checked })}
                />
                Concluído
              </label>
            </div>
            {sec.helpText && (
              <p className="mb-3 text-xs text-[#8a8886]">{sec.helpText}</p>
            )}

            {sec.fieldType === "MARKDOWN" || sec.fieldType === "LONG_TEXT" ? (
              canEdit ? (
                <MarkdownSplitEditor
                  value={v.markdown ?? ""}
                  onChange={(md) => setVal(sec.id, { markdown: md })}
                />
              ) : (
                <MarkdownBody content={v.markdown ?? ""} />
              )
            ) : null}

            {sec.fieldType === "TEXT" && (
              canEdit ? (
                <Input
                  value={v.textValue ?? ""}
                  onChange={(e) => setVal(sec.id, { textValue: e.target.value })}
                />
              ) : (
                <p className="text-sm">{v.textValue || "—"}</p>
              )
            )}

            {sec.fieldType === "BOOLEAN" && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(v.boolValue)}
                  disabled={!canEdit}
                  onChange={(e) => setVal(sec.id, { boolValue: e.target.checked })}
                />
                Sim / aplicável
              </label>
            )}

            {sec.fieldType === "CHECKLIST" && (
              <ChecklistEditor
                items={v.checklist ?? []}
                disabled={!canEdit}
                onChange={(items) => setVal(sec.id, { checklist: items })}
              />
            )}

            <label className="mt-4 block text-sm font-medium text-[#605e5c]">
              Anotações
              {canEdit ? (
                <textarea
                  className="mt-1 w-full rounded border border-[#e1e1e1] bg-white px-3 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#141414]"
                  rows={2}
                  value={v.notes ?? ""}
                  onChange={(e) => setVal(sec.id, { notes: e.target.value })}
                />
              ) : (
                <p className="mt-1 text-sm text-[#323130] dark:text-[#f3f2f1]">
                  {v.notes || "—"}
                </p>
              )}
            </label>
          </section>
        );
      })}
    </div>
  );
}

function ChecklistEditor({
  items,
  disabled,
  onChange,
}: {
  items: { label: string; done: boolean }[];
  disabled: boolean;
  onChange: (items: { label: string; done: boolean }[]) => void;
}) {
  return (
    <div className="space-y-2">
      {items.map((it, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={it.done}
            disabled={disabled}
            onChange={(e) => {
              const next = [...items];
              next[idx] = { ...it, done: e.target.checked };
              onChange(next);
            }}
          />
          {disabled ? (
            <span className="text-sm">{it.label}</span>
          ) : (
            <Input
              value={it.label}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...it, label: e.target.value };
                onChange(next);
              }}
            />
          )}
        </div>
      ))}
      {!disabled && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange([...items, { label: "Novo item", done: false }])}
        >
          Adicionar item
        </Button>
      )}
    </div>
  );
}
