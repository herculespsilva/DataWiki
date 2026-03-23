import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";

export default async function ProjectsListPage({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const projects = await prisma.project.findMany({
    where: { clientId: client.id },
    orderBy: { updatedAt: "desc" },
    include: { template: { select: { name: true, slug: true } } },
  });

  const canEdit = ["EDITOR", "ADMIN", "OWNER"].includes(ctx.role);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Projetos"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        { label: "Projetos" },
      ]}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Projetos</h1>
        {canEdit && (
          <Link
            href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/new`}
            className="rounded bg-[#0078d4] px-3 py-1.5 text-sm text-white"
          >
            Novo projeto
          </Link>
        )}
      </div>
      <ul className="divide-y divide-[#edebe9] dark:divide-[#3d3d3d]">
        {projects.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div>
              <Link
                href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/${p.slug}`}
                className="font-medium text-[#0078d4] hover:underline"
              >
                {p.name}
              </Link>
              <p className="text-xs text-[#8a8886]">
                Template: {p.template.name} · Status: {p.status}
              </p>
            </div>
            <span className="text-xs text-[#605e5c]">
              Atualizado {p.updatedAt.toLocaleDateString("pt-BR")}
            </span>
          </li>
        ))}
      </ul>
      {projects.length === 0 && (
        <p className="text-sm text-[#8a8886]">Nenhum projeto neste cliente.</p>
      )}
    </ClientShell>
  );
}
