import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";

async function getClient(tenantId: string, clientSlug: string) {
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

  const client = await getClient(g.tenant.id, params.clientSlug);
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });
  return Response.json(client);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const client = await getClient(g.tenant.id, params.clientSlug);
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const body = (await req.json()) as Partial<{
    name: string;
    bodyMarkdown: string;
    tags: string[];
    environment: string | null;
    status: string | null;
  }>;

  const updated = await prisma.client.update({
    where: { id: client.id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.bodyMarkdown !== undefined ? { bodyMarkdown: body.bodyMarkdown } : {}),
      ...(body.tags !== undefined ? { tags: body.tags } : {}),
      ...(body.environment !== undefined ? { environment: body.environment } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
    },
  });

  return Response.json(updated);
}
