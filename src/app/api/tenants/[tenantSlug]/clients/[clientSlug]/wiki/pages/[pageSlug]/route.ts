import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { WikiChangeType } from "@prisma/client";

async function loadPage(tenantId: string, clientSlug: string, pageSlug: string) {
  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId, slug: clientSlug } },
  });
  if (!client) return { error: "Cliente não encontrado." as const };
  const page = await prisma.wikiPage.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: pageSlug } },
  });
  if (!page) return { error: "Página não encontrada." as const };
  return { client, page };
}

export async function GET(
  _req: NextRequest,
  {
    params,
  }: { params: { tenantSlug: string; clientSlug: string; pageSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const r = await loadPage(g.tenant.id, params.clientSlug, params.pageSlug);
  if ("error" in r) {
    return Response.json({ error: r.error }, { status: 404 });
  }
  return Response.json(r.page);
}

export async function PATCH(
  req: NextRequest,
  {
    params,
  }: { params: { tenantSlug: string; clientSlug: string; pageSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const r = await loadPage(g.tenant.id, params.clientSlug, params.pageSlug);
  if ("error" in r) {
    return Response.json({ error: r.error }, { status: 404 });
  }

  const body = (await req.json()) as Partial<{
    title: string;
    contentMarkdown: string;
    parentId: string | null;
    sortOrder: number;
    tags: string[];
    changeNote: string;
  }>;

  const prevTitle = r.page.title;
  const prevContent = r.page.contentMarkdown;

  const updated = await prisma.wikiPage.update({
    where: { id: r.page.id },
    data: {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.contentMarkdown !== undefined
        ? { contentMarkdown: body.contentMarkdown }
        : {}),
      ...(body.parentId !== undefined ? { parentId: body.parentId } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      ...(body.tags !== undefined ? { tags: body.tags } : {}),
    },
  });

  const lastV = await prisma.wikiPageVersion.findFirst({
    where: { wikiPageId: updated.id },
    orderBy: { version: "desc" },
  });
  const nextV = (lastV?.version ?? 0) + 1;

  await prisma.wikiPageVersion.create({
    data: {
      wikiPageId: updated.id,
      version: nextV,
      title: updated.title,
      contentMarkdown: updated.contentMarkdown,
      previousTitle: prevTitle,
      previousContent: prevContent,
      changeType: WikiChangeType.UPDATE,
      authorId: g.session.user.id,
      changeNote: body.changeNote ?? null,
    },
  });

  return Response.json(updated);
}
