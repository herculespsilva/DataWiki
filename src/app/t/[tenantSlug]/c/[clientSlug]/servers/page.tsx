import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { ServersClient } from "@/components/servers/servers-client";

export default async function ServersPage({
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

  const servers = await prisma.server.findMany({
    where: { clientId: client.id },
    orderBy: { hostname: "asc" },
  });

  const canEdit = ["EDITOR", "ADMIN", "OWNER"].includes(ctx.role);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Servidores"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        { label: "Servidores" },
      ]}
    >
      <h1 className="mb-6 text-2xl font-semibold">Servidores</h1>
      <ServersClient
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        initialServers={servers}
        canEdit={canEdit}
      />
      <Link
        href={`/t/${params.tenantSlug}/c/${params.clientSlug}`}
        className="mt-8 inline-block text-sm text-[#0078d4] hover:underline"
      >
        Voltar ao cliente
      </Link>
    </ClientShell>
  );
}
