import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";

export async function GET(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const { searchParams } = new URL(req.url);
  const clientSlug = searchParams.get("clientSlug");
  const projectSlug = searchParams.get("projectSlug");

  let clientId: string | undefined;
  if (clientSlug) {
    const c = await prisma.client.findUnique({
      where: { tenantId_slug: { tenantId: g.tenant.id, slug: clientSlug } },
    });
    clientId = c?.id;
  }

  let projectId: string | undefined;
  if (projectSlug && clientId) {
    const p = await prisma.project.findUnique({
      where: { clientId_slug: { clientId, slug: projectSlug } },
    });
    projectId = p?.id;
  }

  const tickets = await prisma.ticket.findMany({
    where: {
      tenantId: g.tenant.id,
      ...(clientId ? { clientId } : {}),
      ...(projectId ? { projectId } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return Response.json(tickets);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const body = (await req.json()) as {
    title?: string;
    externalId?: string;
    status?: string;
    clientSlug?: string;
    serverId?: string | null;
    projectSlug?: string;
  };

  if (!body.title?.trim()) {
    return Response.json({ error: "Título obrigatório." }, { status: 400 });
  }

  let clientId: string | null = null;
  if (body.clientSlug) {
    const c = await prisma.client.findUnique({
      where: { tenantId_slug: { tenantId: g.tenant.id, slug: body.clientSlug } },
    });
    clientId = c?.id ?? null;
  }

  let projectId: string | null = null;
  if (body.projectSlug && clientId) {
    const p = await prisma.project.findUnique({
      where: { clientId_slug: { clientId, slug: body.projectSlug } },
    });
    projectId = p?.id ?? null;
  }

  const ticket = await prisma.ticket.create({
    data: {
      tenantId: g.tenant.id,
      title: body.title.trim(),
      externalId: body.externalId ?? null,
      status: body.status ?? "aberto",
      clientId,
      serverId: body.serverId ?? null,
      projectId,
    },
  });

  return Response.json(ticket);
}
