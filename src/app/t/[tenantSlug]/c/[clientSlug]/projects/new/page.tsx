import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { NewProjectForm } from "@/components/projects/new-project-form";

export default async function NewProjectPage({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");
  if (!["EDITOR", "ADMIN", "OWNER"].includes(ctx.role)) {
    redirect(`/t/${params.tenantSlug}/c/${params.clientSlug}/projects`);
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const templates = await prisma.projectTemplate.findMany({
    where: { tenantId: ctx.tenant.id },
    orderBy: { name: "asc" },
    select: { name: true, slug: true, description: true },
  });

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
        { label: "Novo" },
      ]}
    >
      <h1 className="mb-6 text-xl font-semibold">Novo projeto</h1>
      <NewProjectForm
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        templates={templates}
      />
      <Link
        href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects`}
        className="mt-6 inline-block text-sm text-[#0078d4] hover:underline"
      >
        Cancelar
      </Link>
    </ClientShell>
  );
}
