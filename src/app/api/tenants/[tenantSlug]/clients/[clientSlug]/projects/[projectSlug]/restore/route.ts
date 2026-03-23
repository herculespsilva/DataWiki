import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import {
  Prisma,
  ProjectChangeType,
  ProjectSectionFieldType,
} from "@prisma/client";
import { buildProjectSnapshot, snapshotToJson } from "@/lib/project-snapshot";
import type { ProjectSnapshot } from "@/lib/project-snapshot";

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

  const body = (await req.json()) as { version?: number; changeNote?: string };
  if (body.version === undefined) {
    return Response.json({ error: "Versão obrigatória." }, { status: 400 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: params.clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.projectSlug } },
    include: {
      template: { include: { sections: true } },
      values: true,
    },
  });
  if (!project) return Response.json({ error: "Projeto não encontrado." }, { status: 404 });

  const target = await prisma.projectVersion.findUnique({
    where: {
      projectId_version: { projectId: project.id, version: body.version },
    },
  });
  if (!target) {
    return Response.json({ error: "Versão não encontrada." }, { status: 404 });
  }

  const snap = target.snapshot as unknown as ProjectSnapshot;

  const projectBefore = await prisma.project.findUnique({
    where: { id: project.id },
    include: {
      values: { include: { section: true } },
    },
  });
  if (!projectBefore) {
    return Response.json({ error: "Projeto não encontrado." }, { status: 404 });
  }
  const beforeSnap = buildProjectSnapshot(projectBefore);

  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id: project.id },
      data: {
        name: snap.name,
        slug: snap.slug,
        status: snap.status,
        assigneeUserId: snap.assigneeUserId,
        tags: snap.tags,
      },
    });

    const sectionByKey = new Map(
      project.template.sections.map((s) => [s.key, s]),
    );

    for (const row of snap.sections) {
      const sec =
        project.template.sections.find((s) => s.id === row.sectionId) ??
        (row.key ? sectionByKey.get(row.key) : undefined);
      if (!sec) continue;

      const data: Record<string, unknown> = {
        completed: row.completed,
        notes: row.notes,
        markdown: null,
        textValue: null,
        boolValue: null,
        checklist: null,
      };

      switch (sec.fieldType) {
        case ProjectSectionFieldType.MARKDOWN:
        case ProjectSectionFieldType.LONG_TEXT:
          data.markdown = row.markdown;
          break;
        case ProjectSectionFieldType.TEXT:
          data.textValue = row.textValue;
          break;
        case ProjectSectionFieldType.BOOLEAN:
          data.boolValue = row.boolValue;
          break;
        case ProjectSectionFieldType.CHECKLIST:
          data.checklist = row.checklist;
          break;
      }

      const checklistVal =
        data.checklist == null
          ? Prisma.DbNull
          : (data.checklist as Prisma.InputJsonValue);

      await tx.projectSectionValue.upsert({
        where: {
          projectId_sectionId: { projectId: project.id, sectionId: sec.id },
        },
        create: {
          projectId: project.id,
          sectionId: sec.id,
          markdown: data.markdown as string | null,
          textValue: data.textValue as string | null,
          boolValue: data.boolValue as boolean | null,
          checklist: checklistVal,
          notes: data.notes as string | null,
          completed: row.completed,
        },
        update: {
          markdown: data.markdown as string | null,
          textValue: data.textValue as string | null,
          boolValue: data.boolValue as boolean | null,
          checklist: checklistVal,
          notes: data.notes as string | null,
          completed: row.completed,
        },
      });
    }
  });

  const full = await prisma.project.findUnique({
    where: { id: project.id },
    include: {
      template: { include: { sections: { orderBy: { sortOrder: "asc" } } } },
      values: { include: { section: true } },
    },
  });
  if (!full) {
    return Response.json({ error: "Erro ao recarregar." }, { status: 500 });
  }

  const afterSnap = buildProjectSnapshot(full);
  const lastV = await prisma.projectVersion.findFirst({
    where: { projectId: project.id },
    orderBy: { version: "desc" },
  });
  const nextV = (lastV?.version ?? 0) + 1;

  await prisma.projectVersion.create({
    data: {
      projectId: project.id,
      version: nextV,
      snapshot: snapshotToJson(afterSnap),
      changeType: ProjectChangeType.RESTORE,
      authorId: g.session.user.id,
      changeNote: body.changeNote ?? `Restaurado da v${body.version}`,
    },
  });

  return Response.json({ project: full, diff: { before: beforeSnap, after: afterSnap } });
}
