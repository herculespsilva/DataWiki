"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProjectRestoreClient({
  tenantSlug,
  clientSlug,
  projectSlug,
  versions,
}: {
  tenantSlug: string;
  clientSlug: string;
  projectSlug: string;
  versions: number[];
}) {
  const router = useRouter();
  const [version, setVersion] = useState(String(versions[1] ?? versions[0] ?? ""));
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function restore() {
    setLoading(true);
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/projects/${projectSlug}/restore`,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: parseInt(version, 10),
          changeNote: note || undefined,
        }),
      },
    );
    setLoading(false);
    if (res.ok) {
      router.refresh();
      router.push(`/t/${tenantSlug}/c/${clientSlug}/projects/${projectSlug}`);
    }
  }

  if (versions.length < 2) return null;

  return (
    <div className="mt-8 rounded border border-[#ffb900] bg-[#fff4ce] p-4 dark:border-[#ffb900] dark:bg-[#3d3500]">
      <h2 className="text-sm font-semibold">Restaurar snapshot do projeto</h2>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-xs">
          Versão
          <select
            className="ml-2 rounded border border-[#e1e1e1] bg-white px-2 py-1 dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
          >
            {versions.map((v) => (
              <option key={v} value={v}>
                v{v}
              </option>
            ))}
          </select>
        </label>
        <Input
          className="max-w-xs"
          placeholder="Comentário (opcional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button type="button" variant="secondary" onClick={restore} disabled={loading}>
          {loading ? "Restaurando…" : "Restaurar"}
        </Button>
      </div>
    </div>
  );
}
