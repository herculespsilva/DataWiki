import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { lineDiff } from "@/lib/text-diff";
import { ProjectRestoreClient } from "@/components/projects/project-restore-client";

export default async function ProjectHistoryPage({
  params,
  searchParams,
}: {
  params: { tenantSlug: string; clientSlug: string; projectSlug: string };
  searchParams: { v1?: string; v2?: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.projectSlug } },
  });
  if (!project) notFound();

  const versions = await prisma.projectVersion.findMany({
    where: { projectId: project.id },
    orderBy: { version: "desc" },
    include: { author: { select: { name: true, email: true } } },
  });

  const v1n = searchParams.v1 ? parseInt(searchParams.v1, 10) : null;
  const v2n = searchParams.v2 ? parseInt(searchParams.v2, 10) : null;

  type Snap = { name?: string; sections?: { title?: string; markdown?: string | null }[] };
  let diffBlock: React.ReactNode = null;

  if (v1n && v2n && !Number.isNaN(v1n) && !Number.isNaN(v2n)) {
    const a = versions.find((x) => x.version === v1n);
    const b = versions.find((x) => x.version === v2n);
    if (a && b) {
      const sa = a.snapshot as Snap;
      const sb = b.snapshot as Snap;
      const textA =
        `${sa.name ?? ""}\n\n` +
        (sa.sections ?? [])
          .map((s) => `## ${s.title ?? ""}\n${s.markdown ?? ""}`)
          .join("\n\n");
      const textB =
        `${sb.name ?? ""}\n\n` +
        (sb.sections ?? [])
          .map((s) => `## ${s.title ?? ""}\n${s.markdown ?? ""}`)
          .join("\n\n");
      const lines = lineDiff(textA, textB);
      diffBlock = (
        <div className="mt-6 rounded border border-[#edebe9] bg-[#faf9f8] p-4 font-mono text-xs dark:border-[#3d3d3d] dark:bg-[#0d0d0d]">
          <p className="mb-2 text-sm font-sans font-semibold">
            Diff agregado (v{v1n} → v{v2n}) — texto e Markdown das seções
          </p>
          <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap">
            {lines.map((l, i) => (
              <span
                key={i}
                className={
                  l.type === "add"
                    ? "block bg-[#dff6dd] text-[#107c10] dark:bg-[#1a3d1a]"
                    : l.type === "remove"
                      ? "block bg-[#fde7e9] text-[#a4262c] dark:bg-[#3d1a1c]"
                      : "block text-[#323130] dark:text-[#c8c6c4]"
                }
              >
                {l.type === "add" ? "+ " : l.type === "remove" ? "- " : "  "}
                {l.value || "\n"}
              </span>
            ))}
          </pre>
        </div>
      );
    }
  }

  const canEdit = ["EDITOR", "ADMIN", "OWNER"].includes(ctx.role);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Projetos"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        {
          label: "Projetos",
          href: `/t/${params.tenantSlug}/c/${params.clientSlug}/projects`,
        },
        {
          label: project.name,
          href: `/t/${params.tenantSlug}/c/${params.clientSlug}/projects/${project.slug}`,
        },
        { label: "Histórico" },
      ]}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Histórico — {project.name}</h1>
        <Link
          href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/${project.slug}`}
          className="text-sm text-[#0078d4] hover:underline"
        >
          Voltar
        </Link>
      </div>

      <p className="text-sm text-[#605e5c] dark:text-[#c8c6c4]">
        Use <code className="rounded bg-[#f3f2f1] px-1 dark:bg-[#2d2d2d]">?v1=&amp;v2=</code>{" "}
        na URL para diff entre versões.
      </p>

      {diffBlock}

      <ul className="mt-8 space-y-3 text-sm">
        {versions.map((v) => (
          <li
            key={v.id}
            className="rounded border border-[#edebe9] p-3 dark:border-[#3d3d3d]"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-semibold">v{v.version}</span>
              <span className="text-xs text-[#8a8886]">
                {format(v.createdAt, "PPpp", { locale: ptBR })}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#605e5c]">
              {v.author.email ?? v.author.name ?? v.authorId} · {v.changeType}
              {v.changeNote ? ` · ${v.changeNote}` : ""}
            </p>
          </li>
        ))}
      </ul>

      {canEdit && (
        <ProjectRestoreClient
          tenantSlug={params.tenantSlug}
          clientSlug={params.clientSlug}
          projectSlug={params.projectSlug}
          versions={versions.map((v) => v.version)}
        />
      )}
    </ClientShell>
  );
}
