import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string; clientSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const servers = await prisma.server.findMany({
    where: { clientId: client.id },
    orderBy: { hostname: "asc" },
  });
  return Response.json(servers);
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

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const body = (await req.json()) as {
    hostname?: string;
    ipAddress?: string;
    role?: string;
    environment?: string;
    status?: string;
    notesMarkdown?: string;
    tags?: string[];
  };

  if (!body.hostname?.trim()) {
    return Response.json({ error: "Hostname obrigatório." }, { status: 400 });
  }

  const server = await prisma.server.create({
    data: {
      tenantId: g.tenant.id,
      clientId: client.id,
      hostname: body.hostname.trim(),
      ipAddress: body.ipAddress ?? null,
      role: body.role ?? null,
      environment: body.environment ?? null,
      status: body.status ?? null,
      notesMarkdown: body.notesMarkdown ?? "",
      tags: body.tags ?? [],
    },
  });

  return Response.json(server);
}
