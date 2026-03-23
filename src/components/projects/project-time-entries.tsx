"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Entry = {
  id: string;
  hours: string;
  workedDate: string;
  description: string | null;
  user: { name: string | null; email: string | null };
};

export function ProjectTimeEntries({
  tenantSlug,
  clientSlug,
  projectSlug,
  canEdit,
}: {
  tenantSlug: string;
  clientSlug: string;
  projectSlug: string;
  canEdit: boolean;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [hours, setHours] = useState("1");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [desc, setDesc] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/projects/${projectSlug}/time-entries`,
      { credentials: "include" },
    );
    if (res.ok) setEntries(await res.json());
  }, [tenantSlug, clientSlug, projectSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  async function add() {
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/projects/${projectSlug}/time-entries`,
      {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hours: parseFloat(hours),
          workedDate: date,
          description: desc || undefined,
        }),
      },
    );
    if (res.ok) {
      setDesc("");
      load();
    }
  }

  return (
    <div>
      <h2 className="text-sm font-semibold uppercase text-[#8a8886]">Horas lançadas</h2>
      {canEdit && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs">
            Horas
            <Input className="mt-1 w-20" value={hours} onChange={(e) => setHours(e.target.value)} />
          </label>
          <label className="text-xs">
            Data
            <Input
              type="date"
              className="mt-1 w-40"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <Input
            className="max-w-xs"
            placeholder="Descrição"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
          <Button type="button" size="sm" onClick={add}>
            Lançar
          </Button>
        </div>
      )}
      <ul className="mt-4 space-y-2 text-sm">
        {entries.map((e) => (
          <li key={e.id} className="flex justify-between gap-2 border-b border-[#edebe9] pb-2 dark:border-[#3d3d3d]">
            <span>
              {e.hours} h · {e.user.email ?? e.user.name}
              {e.description && (
                <span className="block text-xs text-[#8a8886]">{e.description}</span>
              )}
            </span>
            <span className="text-xs text-[#8a8886]">
              {new Date(e.workedDate).toLocaleDateString("pt-BR")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
