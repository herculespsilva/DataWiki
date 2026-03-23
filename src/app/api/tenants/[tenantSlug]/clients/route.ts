import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { slugify } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const clients = await prisma.client.findMany({
    where: { tenantId: g.tenant.id },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { wikiPages: true, servers: true, projects: true } },
    },
  });
  return Response.json(clients);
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
    name?: string;
    slug?: string;
    bodyMarkdown?: string;
    tags?: string[];
    environment?: string;
    status?: string;
  };

  if (!body.name?.trim()) {
    return Response.json({ error: "Nome obrigatório." }, { status: 400 });
  }

  const slug = body.slug?.trim() || slugify(body.name);

  const client = await prisma.client.create({
    data: {
      tenantId: g.tenant.id,
      name: body.name.trim(),
      slug,
      bodyMarkdown: body.bodyMarkdown ?? `# ${body.name.trim()}\n`,
      tags: body.tags ?? [],
      environment: body.environment ?? null,
      status: body.status ?? null,
    },
  });

  return Response.json(client);
}
