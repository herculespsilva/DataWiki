import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { lineDiff } from "@/lib/text-diff";
import { WikiRestoreClient } from "@/components/wiki/wiki-restore-client";

export default async function WikiHistoryPage({
  params,
  searchParams,
}: {
  params: { tenantSlug: string; clientSlug: string; pageSlug: string };
  searchParams: { v1?: string; v2?: string };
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

  const versions = await prisma.wikiPageVersion.findMany({
    where: { wikiPageId: page.id },
    orderBy: { version: "desc" },
    include: { author: { select: { name: true, email: true } } },
  });

  const v1n = searchParams.v1 ? parseInt(searchParams.v1, 10) : null;
  const v2n = searchParams.v2 ? parseInt(searchParams.v2, 10) : null;
  let diffBlock: React.ReactNode = null;

  if (v1n && v2n && !Number.isNaN(v1n) && !Number.isNaN(v2n)) {
    const a = versions.find((x) => x.version === v1n);
    const b = versions.find((x) => x.version === v2n);
    if (a && b) {
      const lines = lineDiff(a.contentMarkdown, b.contentMarkdown);
      diffBlock = (
        <div className="mt-6 rounded border border-[#edebe9] bg-[#faf9f8] p-4 font-mono text-xs dark:border-[#3d3d3d] dark:bg-[#0d0d0d]">
          <p className="mb-2 text-sm font-sans font-semibold">
            Diff de conteúdo (v{v1n} → v{v2n})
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
      sidebarTitle="Documentação"
      currentWikiSlug={page.slug}
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        {
          label: page.title,
          href: `/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}`,
        },
        { label: "Histórico" },
      ]}
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Histórico — {page.title}</h1>
        <Link
          href={`/t/${params.tenantSlug}/c/${params.clientSlug}/p/${page.slug}`}
          className="text-sm text-[#0078d4] hover:underline"
        >
          Voltar à página
        </Link>
      </div>

      <p className="mb-4 text-sm text-[#605e5c] dark:text-[#c8c6c4]">
        Compare duas versões adicionando{" "}
        <code className="rounded bg-[#f3f2f1] px-1 dark:bg-[#2d2d2d]">
          ?v1=N&amp;v2=M
        </code>{" "}
        à URL.
      </p>

      {diffBlock}

      <ul className="mt-6 space-y-3 text-sm">
        {versions.map((v) => (
          <li
            key={v.id}
            className="rounded border border-[#edebe9] p-3 dark:border-[#3d3d3d]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">v{v.version}</span>
              <span className="text-xs text-[#8a8886]">
                {format(v.createdAt, "PPpp", { locale: ptBR })}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#605e5c]">
              {v.author.email ?? v.author.name ?? v.authorId} · {v.changeType}
              {v.changeNote ? ` · ${v.changeNote}` : ""}
            </p>
            {v.previousContent != null && (
              <details className="mt-2 text-xs">
                <summary className="cursor-pointer text-[#0078d4]">
                  Ver conteúdo anterior
                </summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded bg-[#f3f2f1] p-2 dark:bg-[#2d2d2d]">
                  {v.previousContent}
                </pre>
              </details>
            )}
          </li>
        ))}
      </ul>

      {canEdit && (
        <WikiRestoreClient
          tenantSlug={params.tenantSlug}
          clientSlug={params.clientSlug}
          pageSlug={params.pageSlug}
          versions={versions.map((v) => v.version)}
        />
      )}
    </ClientShell>
  );
}
