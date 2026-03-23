import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ClientShell } from "@/components/layout/client-shell";
import { getTenantPageContext } from "@/lib/tenant-page";
import { ProjectDetailClient } from "@/components/projects/project-detail-client";
import { ProjectAttachments } from "@/components/projects/project-attachments";
import { ProjectTimeEntries } from "@/components/projects/project-time-entries";

export default async function ProjectDetailPage({
  params,
}: {
  params: { tenantSlug: string; clientSlug: string; projectSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.clientSlug } },
  });
  if (!client) notFound();

  const project = await prisma.project.findUnique({
    where: { clientId_slug: { clientId: client.id, slug: params.projectSlug } },
    include: {
      template: {
        include: { sections: { orderBy: { sortOrder: "asc" } } },
      },
      values: true,
    },
  });
  if (!project) notFound();

  const sections = project.template.sections;
  const valueMap = new Map(project.values.map((v) => [v.sectionId, v]));

  const initialValues = sections.map((s) => {
    const ex = valueMap.get(s.id);
    const checklistRaw = ex?.checklist;
    let checklist: { label: string; done: boolean }[] | null = null;
    if (Array.isArray(checklistRaw)) {
      checklist = checklistRaw.map((x: unknown) => {
        if (x && typeof x === "object" && "label" in x) {
          const o = x as { label?: string; done?: boolean };
          return { label: String(o.label ?? ""), done: Boolean(o.done) };
        }
        return { label: "", done: false };
      });
    } else if (s.fieldType === "CHECKLIST") {
      checklist = [];
    }

    return {
      sectionId: s.id,
      markdown: ex?.markdown ?? (s.fieldType === "MARKDOWN" || s.fieldType === "LONG_TEXT" ? "" : null),
      textValue: ex?.textValue ?? (s.fieldType === "TEXT" ? "" : null),
      boolValue: ex?.boolValue ?? null,
      checklist,
      notes: ex?.notes ?? "",
      completed: ex?.completed ?? false,
    };
  });

  const canEdit = ["EDITOR", "ADMIN", "OWNER"].includes(ctx.role);

  return (
    <ClientShell
      tenantSlug={params.tenantSlug}
      clientSlug={params.clientSlug}
      sidebarTitle="Projetos"
      breadcrumb={[
        { label: ctx.tenant.name, href: `/t/${params.tenantSlug}` },
        { label: client.name, href: `/t/${params.tenantSlug}/c/${params.clientSlug}` },
        {
          label: "Projetos",
          href: `/t/${params.tenantSlug}/c/${params.clientSlug}/projects`,
        },
        { label: project.name },
      ]}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <p className="mt-1 text-sm text-[#8a8886]">
            Template:{" "}
            <Link
              href={`/t/${params.tenantSlug}/templates/${project.template.slug}`}
              className="text-[#0078d4] hover:underline"
            >
              {project.template.name}
            </Link>
            {" · "}Estrutura dinâmica do banco — alterações no template refletem aqui.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/t/${params.tenantSlug}/c/${params.clientSlug}/projects/${project.slug}/history`}
            className="rounded border border-[#e1e1e1] px-3 py-1.5 text-sm dark:border-[#3d3d3d]"
          >
            Histórico / diff
          </Link>
        </div>
      </div>

      <ProjectDetailClient
        tenantSlug={params.tenantSlug}
        clientSlug={params.clientSlug}
        projectSlug={project.slug}
        projectStatus={project.status}
        canEdit={canEdit}
        sections={sections}
        initialValues={initialValues}
      />

      <div className="mt-12 grid gap-10 border-t border-[#edebe9] pt-10 dark:border-[#3d3d3d] lg:grid-cols-2">
        <ProjectTimeEntries
          tenantSlug={params.tenantSlug}
          clientSlug={params.clientSlug}
          projectSlug={project.slug}
          canEdit={canEdit}
        />
        <ProjectAttachments
          tenantSlug={params.tenantSlug}
          clientSlug={params.clientSlug}
          projectSlug={project.slug}
          canEdit={canEdit}
        />
      </div>
    </ClientShell>
  );
}
