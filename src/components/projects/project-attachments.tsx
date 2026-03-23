"use client";

import { useCallback, useEffect, useState } from "react";

type Att = {
  id: string;
  fileName: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
  uploadedBy: { email: string | null; name: string | null };
};

export function ProjectAttachments({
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
  const [list, setList] = useState<Att[]>([]);

  const load = useCallback(async () => {
    const u = new URL(
      `/api/tenants/${tenantSlug}/attachments/list`,
      window.location.origin,
    );
    u.searchParams.set("clientSlug", clientSlug);
    u.searchParams.set("projectSlug", projectSlug);
    const res = await fetch(u.toString(), { credentials: "include" });
    if (res.ok) setList(await res.json());
  }, [tenantSlug, clientSlug, projectSlug]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("clientSlug", clientSlug);
    fd.append("scope", "project");
    fd.append("projectSlug", projectSlug);
    const res = await fetch(`/api/tenants/${tenantSlug}/attachments`, {
      method: "POST",
      credentials: "include",
      body: fd,
    });
    if (res.ok) load();
    e.target.value = "";
  }

  return (
    <div>
      <h2 className="text-sm font-semibold uppercase text-[#8a8886]">Anexos</h2>
      {canEdit && (
        <div className="mt-3">
          <label className="inline-block cursor-pointer rounded border border-[#e1e1e1] bg-white px-3 py-1.5 text-sm dark:border-[#3d3d3d] dark:bg-[#1f1f1f]">
            <input type="file" className="hidden" onChange={onFile} />
            Enviar arquivo
          </label>
        </div>
      )}
      <ul className="mt-4 space-y-2 text-sm">
        {list.map((a) => (
          <li key={a.id}>
            <a href={a.url} className="text-[#0078d4] hover:underline">
              {a.fileName}
            </a>
            <span className="ml-2 text-xs text-[#8a8886]">
              {(a.sizeBytes / 1024).toFixed(1)} KB · {a.uploadedBy.email ?? ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
