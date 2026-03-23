import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string; serverId: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const server = await prisma.server.findFirst({
    where: { id: params.serverId, clientId: client.id },
  });
  if (!server) return Response.json({ error: "Servidor não encontrado." }, { status: 404 });

  const body = (await req.json()) as Partial<{
    hostname: string;
    ipAddress: string | null;
    role: string | null;
    environment: string | null;
    status: string | null;
    notesMarkdown: string;
    tags: string[];
  }>;

  const updated = await prisma.server.update({
    where: { id: server.id },
    data: {
      ...(body.hostname !== undefined ? { hostname: body.hostname } : {}),
      ...(body.ipAddress !== undefined ? { ipAddress: body.ipAddress } : {}),
      ...(body.role !== undefined ? { role: body.role } : {}),
      ...(body.environment !== undefined ? { environment: body.environment } : {}),
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.notesMarkdown !== undefined ? { notesMarkdown: body.notesMarkdown } : {}),
      ...(body.tags !== undefined ? { tags: body.tags } : {}),
    },
  });

  return Response.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string; serverId: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const server = await prisma.server.findFirst({
    where: { id: params.serverId, clientId: client.id },
  });
  if (!server) return Response.json({ error: "Servidor não encontrado." }, { status: 404 });

  await prisma.server.delete({ where: { id: server.id } });
  return Response.json({ ok: true });
}
