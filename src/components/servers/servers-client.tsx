"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownBody } from "@/components/markdown/markdown-body";

type ServerRow = {
  id: string;
  hostname: string;
  ipAddress: string | null;
  role: string | null;
  environment: string | null;
  status: string | null;
  notesMarkdown: string;
  tags: string[];
};

export function ServersClient({
  tenantSlug,
  clientSlug,
  initialServers,
  canEdit,
}: {
  tenantSlug: string;
  clientSlug: string;
  initialServers: ServerRow[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [servers, setServers] = useState(initialServers);
  const [hostname, setHostname] = useState("");
  const [ip, setIp] = useState("");
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const res = await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/servers`,
      { credentials: "include" },
    );
    if (res.ok) setServers(await res.json());
  }

  async function add() {
    setLoading(true);
    await fetch(`/api/tenants/${tenantSlug}/clients/${clientSlug}/servers`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hostname, ipAddress: ip || undefined }),
    });
    setLoading(false);
    setHostname("");
    setIp("");
    refresh();
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Remover servidor?")) return;
    await fetch(
      `/api/tenants/${tenantSlug}/clients/${clientSlug}/servers/${id}`,
      { method: "DELETE", credentials: "include" },
    );
    refresh();
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {canEdit && (
        <div className="flex flex-wrap items-end gap-2 rounded border border-[#edebe9] p-4 dark:border-[#3d3d3d]">
          <label className="text-sm">
            Hostname
            <Input className="mt-1 w-56" value={hostname} onChange={(e) => setHostname(e.target.value)} />
          </label>
          <label className="text-sm">
            IP
            <Input className="mt-1 w-40" value={ip} onChange={(e) => setIp(e.target.value)} />
          </label>
          <Button type="button" onClick={add} disabled={loading || !hostname.trim()}>
            Adicionar
          </Button>
        </div>
      )}

      <ul className="space-y-6">
        {servers.map((s) => (
          <li
            key={s.id}
            className="rounded border border-[#edebe9] p-4 dark:border-[#3d3d3d]"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-mono font-semibold">{s.hostname}</h2>
                <p className="text-xs text-[#8a8886]">
                  {s.ipAddress ?? "—"} · {s.role ?? "função não informada"} ·{" "}
                  {s.environment ?? "ambiente —"} · {s.status ?? "status —"}
                </p>
                {s.tags.length > 0 && (
                  <p className="mt-1 text-xs text-[#0078d4]">{s.tags.join(", ")}</p>
                )}
              </div>
              {canEdit && (
                <Button type="button" variant="ghost" size="sm" onClick={() => remove(s.id)}>
                  Excluir
                </Button>
              )}
            </div>
            {s.notesMarkdown && (
              <div className="mt-3 border-t border-[#edebe9] pt-3 dark:border-[#3d3d3d]">
                <MarkdownBody content={s.notesMarkdown} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
