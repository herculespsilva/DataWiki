import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { slugify } from "@/lib/utils";
import { WikiChangeType } from "@prisma/client";

async function clientOr404(tenantId: string, clientSlug: string) {
  return prisma.client.findUnique({
    where: { tenantId_slug: { tenantId, slug: clientSlug } },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const client = await clientOr404(g.tenant.id, params.clientSlug);
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const pages = await prisma.wikiPage.findMany({
    where: { clientId: client.id },
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
  });
  return Response.json(pages);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const client = await clientOr404(g.tenant.id, params.clientSlug);
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const body = (await req.json()) as {
    title?: string;
    slug?: string;
    parentId?: string | null;
    contentMarkdown?: string;
    tags?: string[];
  };

  if (!body.title?.trim()) {
    return Response.json({ error: "Título obrigatório." }, { status: 400 });
  }

  const slug = body.slug?.trim() || slugify(body.title);
  const existing = await prisma.wikiPage.findUnique({
    where: { clientId_slug: { clientId: client.id, slug } },
  });
  if (existing) {
    return Response.json({ error: "Slug já existe neste cliente." }, { status: 409 });
  }

  const maxOrder = await prisma.wikiPage.aggregate({
    where: { clientId: client.id, parentId: body.parentId ?? null },
    _max: { sortOrder: true },
  });

  const page = await prisma.wikiPage.create({
    data: {
      tenantId: g.tenant.id,
      clientId: client.id,
      parentId: body.parentId ?? null,
      title: body.title.trim(),
      slug,
      contentMarkdown: body.contentMarkdown ?? "",
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      tags: body.tags ?? [],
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
      title: page.title,
      contentMarkdown: page.contentMarkdown,
      changeType: WikiChangeType.CREATE,
      authorId: g.session.user.id,
      changeNote: "Criação",
    },
  });

  return Response.json(page);
}
