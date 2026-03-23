import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/app-header";
import { getTenantPageContext } from "@/lib/tenant-page";
import { prisma } from "@/lib/prisma";

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: { tenantSlug: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const mode =
    typeof searchParams.mode === "string" ? searchParams.mode : "all";
  const clientSlug =
    typeof searchParams.client === "string" ? searchParams.client : "";
  const tag = typeof searchParams.tag === "string" ? searchParams.tag : "";
  const template =
    typeof searchParams.template === "string" ? searchParams.template : "";
  const environment =
    typeof searchParams.environment === "string" ? searchParams.environment : "";
  const status = typeof searchParams.status === "string" ? searchParams.status : "";
  const assignee =
    typeof searchParams.assignee === "string" ? searchParams.assignee : "";

  const clients = await prisma.client.findMany({
    where: { tenantId: ctx.tenant.id },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  const templates = await prisma.projectTemplate.findMany({
    where: { tenantId: ctx.tenant.id },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  const data: {
    wiki: unknown[];
    clients: unknown[];
    servers: unknown[];
    projects: unknown[];
  } = { wiki: [], clients: [], servers: [], projects: [] };

  const tenantId = ctx.tenant.id;
  let clientIdFilter: string | undefined;
  if (clientSlug) {
    const c = await prisma.client.findUnique({
      where: { tenantId_slug: { tenantId, slug: clientSlug } },
    });
    clientIdFilter = c?.id;
  }
  let templateId: string | undefined;
  if (template) {
    const tpl = await prisma.projectTemplate.findUnique({
      where: { tenantId_slug: { tenantId, slug: template } },
    });
    templateId = tpl?.id;
  }

  if (q || tag || template || environment || status || assignee) {
    data.wiki =
      mode === "projects" || mode === "servers"
        ? []
        : await prisma.wikiPage.findMany({
            where: {
              tenantId,
              ...(clientIdFilter ? { clientId: clientIdFilter } : {}),
              ...(q
                ? {
                    OR: [
                      { title: { contains: q, mode: "insensitive" } },
                      { contentMarkdown: { contains: q, mode: "insensitive" } },
                    ],
                  }
                : {}),
              ...(tag ? { tags: { has: tag } } : {}),
            },
            take: 40,
            include: { client: { select: { name: true, slug: true } } },
            orderBy: { updatedAt: "desc" },
          });

    data.clients =
      mode === "wiki" || mode === "projects" || mode === "servers"
        ? []
        : await prisma.client.findMany({
            where: {
              tenantId,
              ...(q
                ? {
                    OR: [
                      { name: { contains: q, mode: "insensitive" } },
                      { bodyMarkdown: { contains: q, mode: "insensitive" } },
                    ],
                  }
                : {}),
              ...(tag ? { tags: { has: tag } } : {}),
              ...(environment
                ? {
                    environment: {
                      contains: environment,
                      mode: "insensitive",
                    },
                  }
                : {}),
              ...(status
                ? { status: { contains: status, mode: "insensitive" } }
                : {}),
            },
            take: 20,
            orderBy: { updatedAt: "desc" },
          });

    data.servers =
      mode === "wiki" || mode === "projects" || mode === "clients"
        ? []
        : await prisma.server.findMany({
            where: {
              tenantId,
              ...(clientIdFilter ? { clientId: clientIdFilter } : {}),
              ...(q
                ? {
                    OR: [
                      { hostname: { contains: q, mode: "insensitive" } },
                      { notesMarkdown: { contains: q, mode: "insensitive" } },
                    ],
                  }
                : {}),
              ...(tag ? { tags: { has: tag } } : {}),
              ...(environment
                ? {
                    environment: {
                      contains: environment,
                      mode: "insensitive",
                    },
                  }
                : {}),
              ...(status
                ? { status: { contains: status, mode: "insensitive" } }
                : {}),
            },
            take: 30,
            include: { client: { select: { slug: true, name: true } } },
          });

    data.projects =
      mode === "wiki" || mode === "servers" || mode === "clients"
        ? []
        : await prisma.project.findMany({
            where: {
              tenantId,
              ...(clientIdFilter ? { clientId: clientIdFilter } : {}),
              ...(templateId ? { templateId } : {}),
              ...(q
                ? {
                    OR: [
                      { name: { contains: q, mode: "insensitive" } },
                      { slug: { contains: q, mode: "insensitive" } },
                    ],
                  }
                : {}),
              ...(tag ? { tags: { has: tag } } : {}),
              ...(status
                ? { status: { contains: status, mode: "insensitive" } }
                : {}),
              ...(assignee ? { assigneeUserId: assignee } : {}),
            },
            take: 30,
            include: {
              client: { select: { slug: true, name: true } },
              template: { select: { name: true, slug: true } },
            },
          });
  }

  return (
    <div className="min-h-screen bg-[#faf9f8] dark:bg-[#1a1a1a]">
      <AppHeader tenantSlug={params.tenantSlug} defaultSearch={q} />
      <main className="mx-auto max-w-[1000px] px-4 py-8">
        <h1 className="text-xl font-semibold">Busca e filtros</h1>
        <form
          method="get"
          className="mt-6 space-y-4 rounded-lg border border-[#edebe9] bg-white p-4 dark:border-[#3d3d3d] dark:bg-[#141414]"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-[#605e5c]">
              Texto
              <input
                name="q"
                defaultValue={q}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              />
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Escopo
              <select
                name="mode"
                defaultValue={mode}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              >
                <option value="all">Tudo</option>
                <option value="wiki">Somente wiki</option>
                <option value="clients">Somente clientes</option>
                <option value="servers">Somente servidores</option>
                <option value="projects">Somente projetos</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Cliente
              <select
                name="client"
                defaultValue={clientSlug}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              >
                <option value="">Todos</option>
                {clients.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Template (projetos)
              <select
                name="template"
                defaultValue={template}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              >
                <option value="">Qualquer</option>
                {templates.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Tag
              <input
                name="tag"
                defaultValue={tag}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              />
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Ambiente
              <input
                name="environment"
                defaultValue={environment}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              />
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Status
              <input
                name="status"
                defaultValue={status}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              />
            </label>
            <label className="text-xs font-medium text-[#605e5c]">
              Responsável (user id)
              <input
                name="assignee"
                defaultValue={assignee}
                className="mt-1 w-full rounded border border-[#e1e1e1] px-2 py-2 text-sm dark:border-[#3d3d3d] dark:bg-[#1a1a1a]"
              />
            </label>
          </div>
          <button
            type="submit"
            className="rounded bg-[#0078d4] px-4 py-2 text-sm font-medium text-white"
          >
            Buscar
          </button>
        </form>

        <div className="mt-10 space-y-8">
          <section>
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">
              Wiki ({data.wiki.length})
            </h2>
            <ul className="mt-2 space-y-2 text-sm">
              {(data.wiki as { id: string; title: string; slug: string; client: { slug: string } }[]).map(
                (w) => (
                  <li key={w.id}>
                    <Link
                      href={`/t/${params.tenantSlug}/c/${w.client.slug}/p/${w.slug}`}
                      className="text-[#0078d4] hover:underline"
                    >
                      {w.title}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </section>
          <section>
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">
              Clientes ({data.clients.length})
            </h2>
            <ul className="mt-2 space-y-2 text-sm">
              {(data.clients as { id: string; name: string; slug: string }[]).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/t/${params.tenantSlug}/c/${c.slug}`}
                    className="text-[#0078d4] hover:underline"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">
              Servidores ({data.servers.length})
            </h2>
            <ul className="mt-2 space-y-2 text-sm">
              {(
                data.servers as {
                  id: string;
                  hostname: string;
                  client: { slug: string };
                }[]
              ).map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/t/${params.tenantSlug}/c/${s.client.slug}/servers`}
                    className="text-[#0078d4] hover:underline"
                  >
                    {s.hostname}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="text-sm font-semibold uppercase text-[#8a8886]">
              Projetos ({data.projects.length})
            </h2>
            <ul className="mt-2 space-y-2 text-sm">
              {(
                data.projects as {
                  id: string;
                  name: string;
                  slug: string;
                  client: { slug: string };
                }[]
              ).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/t/${params.tenantSlug}/c/${p.client.slug}/projects/${p.slug}`}
                    className="text-[#0078d4] hover:underline"
                  >
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
