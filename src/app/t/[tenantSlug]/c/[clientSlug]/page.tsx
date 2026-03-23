import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { MarkdownBody } from "@/components/markdown/markdown-body";
import { expandWikiLinks } from "@/lib/wiki-links";
import { ClientOverviewEditor } from "@/components/client/client-overview-editor";

export default async function ClientDashboardPage({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
    include: {
      projects: {
        orderBy: { updatedAt: "desc" },
        take: 8,
        include: { template: { select: { name: true, slug: true } } },
      },
      servers: { orderBy: { hostname: "asc" }, take: 6 },
      _count: { select: { wikiPages: true, tickets: true } },
    },
  });

  if (!client) {
    return (
      <div className="p-8 text-center text-sm text-[#d13438]">Cliente não encontrado.</div>
    );
  }

  const wikiBase = `/t/${params.tenantSlug}/c/${params.clientSlug}`;
  const body = expandWikiLinks(client.bodyMarkdown, `${wikiBase}/p`);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Documentação"
      currentWikiSlug="__client__"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name },
      ]}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#323130] dark:text-[#f3f2f1]">
            {client.name}
          </h1>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#605e5c] dark:text-[#c8c6c4]">
            {client.environment && (
              <span className="rounded bg-[#f3f2f1] px-2 py-0.5 dark:bg-[#2d2d2d]">
                {client.environment}
              </span>
            )}
            {client.status && (
              <span className="rounded bg-[#f3f2f1] px-2 py-0.5 dark:bg-[#2d2d2d]">
                {client.status}
              </span>
            )}
            <span>
              {client._count.wikiPages} páginas · {client.servers.length} servidores listados ·{" "}
              {client.projects.length} projetos recentes
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/t/${params.tenantSlug}/c/${params.clientSlug}/p/new`}
            className="rounded border border-[#e1e1e1] px-3 py-1.5 text-sm dark:border-[#3d3d3d]"
          >
            Nova subpágina
          </Link>
          <Link
            href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/new`}
            className="rounded bg-[#0078d4] px-3 py-1.5 text-sm text-white"
          >
            Novo projeto
          </Link>
        </div>
      </div>

      <ClientOverviewEditor
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        canEdit={["EDITOR", "ADMIN", "OWNER"].includes(ctx.role)}
        initialMarkdown={client.bodyMarkdown}
      />

      <div className="mt-8 border-t border-[#edebe9] pt-8 dark:border-[#3d3d3d]">
        <h2 className="text-lg font-semibold">Conteúdo principal</h2>
        <div className="mt-4">
          <MarkdownBody content={body} />
        </div>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">Projetos</h2>
            <Link
              href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects`}
              className="text-xs text-[#0078d4] hover:underline"
            >
              Ver todos
            </Link>
          </div>
          <ul className="space-y-2 text-sm">
            {client.projects.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/${p.slug}`}
                  className="font-medium text-[#0078d4] hover:underline"
                >
                  {p.name}
                </Link>
                <span className="ml-2 text-[#8a8886]">({p.template.name})</span>
              </li>
            ))}
            {client.projects.length === 0 && (
              <li className="text-[#8a8886]">Nenhum projeto ainda.</li>
            )}
          </ul>
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">Servidores</h2>
            <Link
              href={`/t/${params.tenantSlug}/c/${params.clientSlug}/servers`}
              className="text-xs text-[#0078d4] hover:underline"
            >
              Gerir
            </Link>
          </div>
          <ul className="space-y-2 text-sm">
            {client.servers.map((s) => (
              <li key={s.id} className="flex justify-between gap-2">
                <span className="font-mono text-[#323130] dark:text-[#f3f2f1]">
                  {s.hostname}
                </span>
                <span className="text-[#8a8886]">{s.status ?? "—"}</span>
              </li>
            ))}
            {client.servers.length === 0 && (
              <li className="text-[#8a8886]">Nenhum servidor cadastrado.</li>
            )}
          </ul>
        </section>
      </div>
    </ClientShell>
  );
}
