import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";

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

  const versions = await prisma.projectVersion.findMany({
    where: { projectId: project.id },
    orderBy: { version: "desc" },
    include: { author: { select: { id: true, name: true, email: true } } },
  });

  return Response.json(versions);
}
