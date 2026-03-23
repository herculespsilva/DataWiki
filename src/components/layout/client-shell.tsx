import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantPageContext } from "@/lib/tenant-page";
import { WikiShell } from "@/components/layout/wiki-shell";
import { wikiPagesToNav } from "@/lib/wiki-nav";
import { canEdit } from "@/lib/tenant-access";

export async function ClientShell({
  tenantSlug,
  clientSlug,
  breadcrumb,
  sidebarTitle,
  currentWikiSlug,
  searchDefault,
  children,
}: {
  tenantSlug: string;
  clientSlug: string;
  breadcrumb: { label: string; href?: string }[];
  sidebarTitle: string;
  currentWikiSlug?: string;
  searchDefault?: string;
  children: React.ReactNode;
}) {
  const ctx = await getTenantPageContext(tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: clientSlug } },
  });
  if (!client) {
    return (
      <div className="p-8 text-center text-sm text-[#d13438]">Cliente não encontrado.</div>
    );
  }

  const pages = await prisma.wikiPage.findMany({
    where: { clientId: client.id },
    select: { id: true, title: true, slug: true, parentId: true, sortOrder: true },
  });

  const navItems = wikiPagesToNav(pages, tenantSlug, clientSlug);

  return (
    <WikiShell
      tenantSlug={tenantSlug}
      clientSlug={clientSlug}
      clientName={client.name}
      breadcrumb={breadcrumb}
      sidebarTitle={sidebarTitle}
      navItems={navItems}
      currentWikiSlug={currentWikiSlug}
      searchDefault={searchDefault}
    >
      {children}
    </WikiShell>
  );
}

export async function clientEditAllowed(tenantSlug: string, clientSlug: string) {
  const ctx = await getTenantPageContext(tenantSlug);
  if (!ctx) return { ok: false as const };
  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: clientSlug } },
  });
  if (!client) return { ok: false as const };
  return {
    ok: true as const,
    ctx,
    client,
    canEdit: canEdit(ctx.role),
  };
}
