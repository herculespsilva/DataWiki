import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { MarkdownBody } from "@/components/markdown/markdown-body";
import { expandWikiLinks } from "@/lib/wiki-links";

export default async function WikiPageView({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string; pageSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const page = await prisma.wikiPage.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.pageSlug } },
  });
  if (!page) notFound();

  const wikiBase = `/t/${params.tenantSlug}/c/${params.clientSlug}/p`;
  const body = expandWikiLinks(page.contentMarkdown, wikiBase);

  const canEdit = ["EDITOR", "ADMIN", "OWNER"].includes(ctx.role);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Documentação"
      currentWikiSlug={page.slug}
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        { label: page.title },
      ]}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold">{page.title}</h1>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}/edit`}
              className="rounded bg-[#0078d4] px-3 py-1.5 text-sm text-white"
            >
              Editar
            </Link>
            <Link
              href={`/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}/history`}
              className="rounded border border-[#e1e1e1] px-3 py-1.5 text-sm dark:border-[#3d3d3d]"
            >
              Histórico
            </Link>
          </div>
        )}
      </div>
      <MarkdownBody content={body} />
    </ClientShell>
  );
}
