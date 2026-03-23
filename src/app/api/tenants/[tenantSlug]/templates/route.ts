import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canAdmin } from "@/lib/tenant-access";
import { slugify } from "@/lib/utils";
import { ProjectSectionFieldType } from "@prisma/client";

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const templates = await prisma.projectTemplate.findMany({
    where: { tenantId: g.tenant.id },
    orderBy: { name: "asc" },
    include: {
      sections: { orderBy: { sortOrder: "asc" } },
      _count: { select: { projects: true } },
    },
  });
  return Response.json(templates);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "ADMIN");
  if (g.error) return g.error;
  if (!canAdmin(g.role)) {
    return Response.json({ error: "Apenas administradores podem criar templates." }, { status: 403 });
  }

  const body = (await req.json()) as {
    name?: string;
    slug?: string;
    description?: string;
    sections?: { key: string; title: string; fieldType?: ProjectSectionFieldType; helpText?: string }[];
  };

  if (!body.name?.trim()) {
    return Response.json({ error: "Nome obrigatório." }, { status: 400 });
  }

  const slug = body.slug?.trim() || slugify(body.name);

  const tpl = await prisma.projectTemplate.create({
    data: {
      tenantId: g.tenant.id,
      name: body.name.trim(),
      slug,
      description: body.description ?? null,
      sections: {
        create: (body.sections ?? []).map((s, i) => ({
          key: s.key,
          title: s.title,
          sortOrder: i,
          fieldType: s.fieldType ?? ProjectSectionFieldType.MARKDOWN,
          helpText: s.helpText ?? null,
        })),
      },
    },
    include: { sections: true },
  });

  return Response.json(tpl);
}
