import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantPageContext } from "@/lib/tenant-page";
import { AppHeader } from "@/components/layout/app-header";
import { TemplateEditor } from "@/components/templates/template-editor";

export default async function TemplateEditPage({
  params,
}: {
  params: { tenantSlug: string; templateSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const tpl = await prisma.projectTemplate.findUnique({
    where: { tenantId_slug: { tenantId: ctx.tenant.id, slug: params.templateSlug } },
    include: {
      sections: { orderBy: { sortOrder: "asc" } },
      _count: { select: { projects: true } },
    },
  });
  if (!tpl) notFound();

  const canAdmin = ["ADMIN", "OWNER"].includes(ctx.role);

  return (
    <div className="min-h-screen bg-[#faf9f8] dark:bg-[#1a1a1a]">
      <AppHeader tenantSlug={params.tenantSlug} />
      <main className="mx-auto max-w-[1000px] px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{tpl.name}</h1>
            <p className="mt-1 text-sm text-[#8a8886]">
              Slug: <code className="font-mono">{tpl.slug}</code> · {tpl._count.projects}{" "}
              projetos
            </p>
          </div>
          <Link
            href={`/t/${params.tenantSlug}/templates`}
            className="text-sm text-[#0078d4] hover:underline"
          >
            Voltar
          </Link>
        </div>

        {canAdmin ? (
          <TemplateEditor
            tenantSlug={params.tenantSlug}
            templateSlug={tpl.slug}
            initialName={tpl.name}
            initialDescription={tpl.description}
            initialSections={tpl.sections.map((s) => ({
              id: s.id,
              key: s.key,
              title: s.title,
              fieldType: s.fieldType,
              helpText: s.helpText,
            }))}
          />
        ) : (
          <div className="rounded border border-[#edebe9] bg-white p-6 dark:border-[#3d3d3d] dark:bg-[#141414]">
            <h2 className="font-semibold">Seções (somente leitura)</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-sm">
              {tpl.sections.map((s) => (
                <li key={s.id}>
                  {s.title}{" "}
                  <span className="text-[#8a8886]">
                    ({s.fieldType}) · {s.key}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </main>
    </div>
  );
}
