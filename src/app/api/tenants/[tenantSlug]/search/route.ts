import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";

export async function GET(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const clientSlug = searchParams.get("clientSlug") ?? undefined;
  const tag = searchParams.get("tag") ?? undefined;
  const templateSlug = searchParams.get("template") ?? undefined;
  const environment = searchParams.get("environment") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const assignee = searchParams.get("assignee") ?? undefined;

  if (!q && !tag && !templateSlug && !environment && !status && !assignee) {
    return Response.json({
      wiki: [],
      clients: [],
      servers: [],
      projects: [],
    });
  }

  const tenantId = g.tenant.id;

  let clientIdFilter: string | undefined;
  if (clientSlug) {
    const c = await prisma.client.findUnique({
      where: { tenantId_slug: { tenantId, slug: clientSlug } },
    });
    clientIdFilter = c?.id;
  }

  const mode = searchParams.get("mode") ?? "all";

  const wiki =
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

  const clients =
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
              ? { environment: { contains: environment, mode: "insensitive" } }
              : {}),
            ...(status
              ? { status: { contains: status, mode: "insensitive" } }
              : {}),
          },
          take: 20,
          orderBy: { updatedAt: "desc" },
        });

  const servers =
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
                    { role: { contains: q, mode: "insensitive" } },
                  ],
                }
              : {}),
            ...(tag ? { tags: { has: tag } } : {}),
            ...(environment
              ? { environment: { contains: environment, mode: "insensitive" } }
              : {}),
            ...(status
              ? { status: { contains: status, mode: "insensitive" } }
              : {}),
          },
          take: 30,
          include: { client: { select: { slug: true, name: true } } },
        });

  let templateId: string | undefined;
  if (templateSlug) {
    const tpl = await prisma.projectTemplate.findUnique({
      where: { tenantId_slug: { tenantId, slug: templateSlug } },
    });
    templateId = tpl?.id;
  }

  const projects =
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

  return Response.json({ wiki, clients, servers, projects });
}
