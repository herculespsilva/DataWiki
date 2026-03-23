import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { slugify } from "@/lib/utils";
import { ProjectChangeType } from "@prisma/client";
import { buildProjectSnapshot, snapshotToJson } from "@/lib/project-snapshot";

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

  const projects = await prisma.project.findMany({
    where: { clientId: client.id },
    orderBy: { updatedAt: "desc" },
    include: {
      template: { select: { name: true, slug: true } },
      _count: { select: { timeEntries: true, tickets: true } },
    },
  });

  return Response.json(projects);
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
    name?: string;
    slug?: string;
    templateSlug?: string;
    status?: string;
    tags?: string[];
  };

  if (!body.name?.trim() || !body.templateSlug?.trim()) {
    return Response.json(
      { error: "Nome e templateSlug são obrigatórios." },
      { status: 400 },
    );
  }

  const template = await prisma.projectTemplate.findUnique({
    where: {
      tenantId_slug: { tenantId: g.tenant.id, slug: body.templateSlug.trim() },
    },
    include: { sections: { orderBy: { sortOrder: "asc" } } },
  });
  if (!template) {
    return Response.json({ error: "Template não encontrado." }, { status: 404 });
  }

  const slug = body.slug?.trim() || slugify(body.name);
  const existing = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug } },
  });
  if (existing) {
    return Response.json({ error: "Slug de projeto já existe." }, { status: 409 });
  }

  const project = await prisma.project.create({
    data: {
      tenantId: g.tenant.id,
      clientId: client.id,
      templateId: template.id,
      name: body.name.trim(),
      slug,
      status: body.status ?? "ativo",
      tags: body.tags ?? [],
      values: {
        create: template.sections.map((sec) => ({
          sectionId: sec.id,
          completed: false,
        })),
      },
    },
    include: {
      values: { include: { section: true } },
    },
  });

  const snap = buildProjectSnapshot(project);
  await prisma.projectVersion.create({
    data: {
      projectId: project.id,
      version: 1,
      snapshot: snapshotToJson(snap),
      changeType: ProjectChangeType.CREATE,
      authorId: g.session.user.id,
      changeNote: "Criação do projeto",
    },
  });

  return Response.json(project);
}
