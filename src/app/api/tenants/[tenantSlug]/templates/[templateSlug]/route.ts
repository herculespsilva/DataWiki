import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canAdmin } from "@/lib/tenant-access";
import { ProjectSectionFieldType } from "@prisma/client";

async function getTpl(tenantId: string, templateSlug: string) {
  return prisma.projectTemplate.findUnique({
    where: { tenantId_slug: { tenantId, slug: templateSlug } },
    include: { sections: { orderBy: { sortOrder: "asc" } } },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string; templateSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const tpl = await getTpl(g.tenant.id, params.templateSlug);
  if (!tpl) return Response.json({ error: "Template não encontrado." }, { status: 404 });
  return Response.json(tpl);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { tenantSlug: string; templateSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "ADMIN");
  if (g.error) return g.error;
  if (!canAdmin(g.role)) {
    return Response.json({ error: "Apenas administradores." }, { status: 403 });
  }

  const tpl = await getTpl(g.tenant.id, params.templateSlug);
  if (!tpl) return Response.json({ error: "Template não encontrado." }, { status: 404 });

  const body = (await req.json()) as {
    name?: string;
    description?: string | null;
    sections?: {
      id?: string;
      key: string;
      title: string;
      fieldType?: ProjectSectionFieldType;
      helpText?: string | null;
    }[];
  };

  await prisma.$transaction(async (tx) => {
    await tx.projectTemplate.update({
      where: { id: tpl.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
      },
    });

    if (body.sections) {
      const incomingIds = new Set(
        body.sections.map((s) => s.id).filter(Boolean) as string[],
      );
      for (let i = 0; i < body.sections.length; i++) {
        const s = body.sections[i];
        if (s.id) {
          await tx.projectTemplateSection.updateMany({
            where: { id: s.id, templateId: tpl.id },
            data: {
              key: s.key,
              title: s.title,
              sortOrder: i,
              fieldType: s.fieldType ?? ProjectSectionFieldType.MARKDOWN,
              helpText: s.helpText ?? null,
            },
          });
        } else {
          const created = await tx.projectTemplateSection.create({
            data: {
              templateId: tpl.id,
              key: s.key,
              title: s.title,
              sortOrder: i,
              fieldType: s.fieldType ?? ProjectSectionFieldType.MARKDOWN,
              helpText: s.helpText ?? null,
            },
          });
          for (const proj of await tx.project.findMany({
            where: { templateId: tpl.id },
            select: { id: true },
          })) {
            await tx.projectSectionValue.upsert({
              where: {
                projectId_sectionId: {
                  projectId: proj.id,
                  sectionId: created.id,
                },
              },
              create: {
                projectId: proj.id,
                sectionId: created.id,
                completed: false,
              },
              update: {},
            });
          }
        }
      }
      const removable = tpl.sections.filter((sec) => !incomingIds.has(sec.id));
      for (const sec of removable) {
        const used = await tx.projectSectionValue.count({
          where: { sectionId: sec.id },
        });
        if (used === 0) {
          await tx.projectTemplateSection.delete({ where: { id: sec.id } });
        }
      }
    }
  });

  const updated = await getTpl(g.tenant.id, params.templateSlug);
  return Response.json(updated);
}
