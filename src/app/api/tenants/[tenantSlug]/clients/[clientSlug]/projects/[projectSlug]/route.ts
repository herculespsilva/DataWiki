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

async function loadProject(tenantId: string, clientSlug: string, projectSlug: string) {
  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId, slug: clientSlug } },
  });
  if (!client) return { error: "Cliente não encontrado." as const };
  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: projectSlug } },
    include: {
      template: { include: { sections: { orderBy: { sortOrder: "asc" } } } },
      values: { include: { section: true } },
    },
  });
  if (!project) return { error: "Projeto não encontrado." as const };
  return { client, project };
}

export async function GET(
  _req: NextRequest,
  {
    params,
  }: { params: { tenantSlug: string; clientSlug: string; projectSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const r = await loadProject(g.tenant.id, params.clientSlug, params.projectSlug);
  if ("error" in r) {
    return Response.json({ error: r.error }, { status: 404 });
  }
  return Response.json(r.project);
}

export async function PATCH(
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

  const r = await loadProject(g.tenant.id, params.clientSlug, params.projectSlug);
  if ("error" in r) {
    return Response.json({ error: r.error }, { status: 404 });
  }

  const body = (await req.json()) as {
    name?: string;
    status?: string;
    assigneeUserId?: string | null;
    tags?: string[];
    changeNote?: string;
    values?: {
      sectionId: string;
      markdown?: string | null;
      textValue?: string | null;
      boolValue?: boolean | null;
      checklist?: unknown;
      notes?: string | null;
      completed?: boolean;
    }[];
  };

  const beforeSnap = buildProjectSnapshot(r.project);

  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id: r.project.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.assigneeUserId !== undefined
          ? { assigneeUserId: body.assigneeUserId }
          : {}),
        ...(body.tags !== undefined ? { tags: body.tags } : {}),
      },
    });

    if (body.values) {
      for (const v of body.values) {
        const sec = r.project.template.sections.find((s) => s.id === v.sectionId);
        if (!sec) continue;

        const existing = r.project.values.find((x) => x.sectionId === v.sectionId);
        const nextMarkdown =
          sec.fieldType === ProjectSectionFieldType.MARKDOWN ||
          sec.fieldType === ProjectSectionFieldType.LONG_TEXT
            ? (v.markdown !== undefined ? v.markdown : existing?.markdown ?? null)
            : null;
        const nextText =
          sec.fieldType === ProjectSectionFieldType.TEXT
            ? (v.textValue !== undefined ? v.textValue : existing?.textValue ?? null)
            : null;
        const nextBool =
          sec.fieldType === ProjectSectionFieldType.BOOLEAN
            ? (v.boolValue !== undefined ? v.boolValue : existing?.boolValue ?? null)
            : null;
        const nextCheck =
          sec.fieldType === ProjectSectionFieldType.CHECKLIST
            ? (v.checklist !== undefined
                ? (v.checklist as object | null)
                : (existing?.checklist as object | null) ?? null)
            : null;
        const nextCompleted =
          v.completed !== undefined ? v.completed : existing?.completed ?? false;
        const nextNotes =
          v.notes !== undefined ? v.notes : existing?.notes ?? null;

        const checklistVal =
          nextCheck == null
            ? Prisma.DbNull
            : (nextCheck as Prisma.InputJsonValue);

        await tx.projectSectionValue.upsert({
          where: {
            projectId_sectionId: {
              projectId: r.project.id,
              sectionId: v.sectionId,
            },
          },
          create: {
            projectId: r.project.id,
            sectionId: v.sectionId,
            markdown: nextMarkdown,
            textValue: nextText,
            boolValue: nextBool,
            checklist: checklistVal,
            completed: nextCompleted,
            notes: nextNotes,
          },
          update: {
            markdown: nextMarkdown,
            textValue: nextText,
            boolValue: nextBool,
            checklist: checklistVal,
            completed: nextCompleted,
            notes: nextNotes,
          },
        });
      }
    }
  });

  const full = await prisma.project.findUnique({
    where: { id: r.project.id },
    include: {
      template: { include: { sections: { orderBy: { sortOrder: "asc" } } } },
      values: { include: { section: true } },
    },
  });
  if (!full) {
    return Response.json({ error: "Erro ao recarregar projeto." }, { status: 500 });
  }

  const afterSnap = buildProjectSnapshot(full);
  const lastV = await prisma.projectVersion.findFirst({
    where: { projectId: full.id },
    orderBy: { version: "desc" },
  });
  const nextV = (lastV?.version ?? 0) + 1;

  await prisma.projectVersion.create({
    data: {
      projectId: full.id,
      version: nextV,
      snapshot: snapshotToJson(afterSnap),
      changeType: ProjectChangeType.UPDATE,
      authorId: g.session.user.id,
      changeNote: body.changeNote ?? null,
    },
  });

  return Response.json({
    project: full,
    diff: { before: beforeSnap, after: afterSnap },
  });
}
