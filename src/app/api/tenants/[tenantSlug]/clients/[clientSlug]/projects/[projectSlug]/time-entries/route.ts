import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(
  _req: NextRequest,
  {
    params,
  }: { params: { tenantSlug: string; clientSlug: string; projectSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.projectSlug } },
  });
  if (!project) return Response.json({ error: "Projeto não encontrado." }, { status: 404 });

  const entries = await prisma.timeEntry.findMany({
    where: { projectId: project.id },
    orderBy: { workedDate: "desc" },
    include: { user: { select: { name: true, email: true } } },
  });

  return Response.json(entries);
}

export async function POST(
  req: NextRequest,
  {
    params,
  }: { params: { tenantSlug: string; clientSlug: string; projectSlug: string } },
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

  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.projectSlug } },
  });
  if (!project) return Response.json({ error: "Projeto não encontrado." }, { status: 404 });

  const body = (await req.json()) as {
    hours?: number;
    workedDate?: string;
    description?: string;
  };

  if (body.hours === undefined || !body.workedDate) {
    return Response.json({ error: "hours e workedDate obrigatórios." }, { status: 400 });
  }

  const entry = await prisma.timeEntry.create({
    data: {
      tenantId: g.tenant.id,
      projectId: project.id,
      userId: g.session.user.id,
      hours: new Decimal(body.hours),
      workedDate: new Date(body.workedDate),
      description: body.description ?? null,
    },
    include: { user: { select: { name: true, email: true } } },
  });

  return Response.json(entry);
}
