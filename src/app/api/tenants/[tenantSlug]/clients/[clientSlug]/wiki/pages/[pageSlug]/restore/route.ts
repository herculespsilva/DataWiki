import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { WikiChangeType } from "@prisma/client";

export async function POST(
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

  const body = (await req.json()) as { version?: number; changeNote?: string };
  if (body.version === undefined) {
    return Response.json({ error: "Versão obrigatória." }, { status: 400 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const page = await prisma.wikiPage.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.pageSlug } },
  });
  if (!page) return Response.json({ error: "Página não encontrada." }, { status: 404 });

  const target = await prisma.wikiPageVersion.findUnique({
    where: {
      wikiPageId_version: { wikiPageId: page.id, version: body.version },
    },
  });
  if (!target) {
    return Response.json({ error: "Versão não encontrada." }, { status: 404 });
  }

  const prevTitle = page.title;
  const prevContent = page.contentMarkdown;

  const updated = await prisma.wikiPage.update({
    where: { id: page.id },
    data: {
      title: target.title,
      contentMarkdown: target.contentMarkdown,
    },
  });

  const lastV = await prisma.wikiPageVersion.findFirst({
    where: { wikiPageId: page.id },
    orderBy: { version: "desc" },
  });
  const nextV = (lastV?.version ?? 0) + 1;

  await prisma.wikiPageVersion.create({
    data: {
      wikiPageId: page.id,
      version: nextV,
      title: updated.title,
      contentMarkdown: updated.contentMarkdown,
      previousTitle: prevTitle,
      previousContent: prevContent,
      changeType: WikiChangeType.RESTORE,
      authorId: g.session.user.id,
      changeNote: body.changeNote ?? `Restaurado da v${body.version}`,
    },
  });

  return Response.json(updated);
}
