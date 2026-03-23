import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { WikiNewPageForm } from "@/components/wiki/wiki-new-page-form";

export default async function WikiNewPage({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");
  if (!["EDITOR", "ADMIN", "OWNER"].includes(ctx.role)) {
    redirect(`/t/${params.tenantSlug}/c/${params.clientSlug}`);
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const pages = await prisma.wikiPage.findMany({
    where: { clientId: client.id },
    select: { slug: true, title: true },
    orderBy: { title: "asc" },
  });

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Documentação"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        { label: "Nova página" },
      ]}
    >
      <h1 className="mb-6 text-xl font-semibold">Nova página wiki</h1>
      <WikiNewPageForm
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        parentOptions={pages}
      />
      <Link
        href={`/t/${params.tenantSlug}/c/${params.clientSlug}`}
        className="mt-6 inline-block text-sm text-[#0078d4] hover:underline"
      >
        Voltar
      </Link>
    </ClientShell>
  );
}
