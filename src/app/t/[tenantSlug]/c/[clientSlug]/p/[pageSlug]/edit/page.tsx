import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { WikiPageEditor } from "@/components/wiki/wiki-page-editor";

export default async function WikiPageEdit({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string; pageSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");
  if (!["EDITOR", "ADMIN", "OWNER"].includes(ctx.role)) {
    redirect(
      `/t/${params.tenantSlug}/c/${params.clientSlug}/p/${params.pageSlug}`,
    );
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const page = await prisma.wikiPage.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.pageSlug } },
  });
  if (!page) notFound();

  let initialParentSlug = "";
  if (page.parentId) {
    const parent = await prisma.wikiPage.findUnique({
      where: { id: page.parentId },
      select: { slug: true },
    });
    initialParentSlug = parent?.slug ?? "";
  }

  const pages = await prisma.wikiPage.findMany({
    where: { clientId: client.id, NOT: { id: page.id } },
    select: { id: true, title: true, slug: true },
    orderBy: { title: "asc" },
  });

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Documentação"
      currentWikiSlug={page.slug}
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        {
          label: page.title,
          href: `/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}`,
        },
        { label: "Editar" },
      ]}
    >
      <h1 className="mb-6 text-xl font-semibold">Editar: {page.title}</h1>
      <WikiPageEditor
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        pageSlug={page.slug}
        initialTitle={page.title}
        initialContent={page.contentMarkdown}
        parentOptions={pages.map((p) => ({ slug: p.slug, title: p.title }))}
        initialParentSlug={initialParentSlug}
      />
      <p className="mt-4 text-xs text-[#8a8886]">
        Links internos: use{" "}
        <code className="rounded bg-[#f3f2f1] px-1 dark:bg-[#2d2d2d]">
          [[slug-da-pagina|Título opcional]]
        </code>
        . Callouts: bloco com primeira linha{" "}
        <code className="rounded bg-[#f3f2f1] px-1 dark:bg-[#2d2d2d]">[!NOTE]</code> etc.
      </p>
      <Link
        href={`/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}`}
        className="mt-6 inline-block text-sm text-[#0078d4] hover:underline"
      >
        Cancelar
      </Link>
    </ClientShell>
  );
}
