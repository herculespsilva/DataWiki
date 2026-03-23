import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";

export async function GET(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const { searchParams } = new URL(req.url);
  const clientSlug = searchParams.get("clientSlug");
  const wikiPageSlug = searchParams.get("wikiPageSlug");
  const projectSlug = searchParams.get("projectSlug");

  if (!clientSlug) {
    return Response.json({ error: "clientSlug obrigatório." }, { status: 400 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  let where: Prisma.AttachmentWhereInput = {
    tenantId: g.tenant.id,
    OR: [
      { clientId: client.id },
      { wikiPage: { clientId: client.id } },
      { project: { clientId: client.id } },
    ],
  };

  if (wikiPageSlug) {
    const page = await prisma.wikiPage.findUnique({
      where: { clientId_slug: { clientId: client.id, slug: wikiPageSlug } },
    });
    if (!page) {
      return Response.json({ error: "Página não encontrada." }, { status: 404 });
    }
    where = { tenantId: g.tenant.id, wikiPageId: page.id };
  } else if (projectSlug) {
    const proj = await prisma.project.findUnique({
      where: { clientId_slug: { clientId: client.id, slug: projectSlug } },
    });
    if (!proj) {
      return Response.json({ error: "Projeto não encontrado." }, { status: 404 });
    }
    where = { tenantId: g.tenant.id, projectId: proj.id };
  }

  const list = await prisma.attachment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { uploadedBy: { select: { name: true, email: true } } },
  });

  return Response.json(
    list.map((a) => ({
      id: a.id,
      fileName: a.fileName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      createdAt: a.createdAt,
      uploadedBy: a.uploadedBy,
      url: `/api/tenants/${params.tenantSlug}/attachments/${a.id}/download`,
    })),
  );
}
