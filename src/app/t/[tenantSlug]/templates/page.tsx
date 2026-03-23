import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantPageContext } from "@/lib/tenant-page";
import { AppHeader } from "@/components/layout/app-header";

export default async function TemplatesIndex({
  params,
}: {
  params: { tenantSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const templates = await prisma.projectTemplate.findMany({
    where: { tenantId: ctx.tenant.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { sections: true, projects: true } } },
  });

  const canAdmin = ["ADMIN", "OWNER"].includes(ctx.role);

  return (
    <div className="min-h-screen bg-[#faf9f8] dark:bg-[#1a1a1a]">
      <AppHeader tenantSlug={params.tenantSlug} />
      <main className="mx-auto max-w-[900px] px-4 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Templates de projeto</h1>
            <p className="mt-1 text-sm text-[#605e5c] dark:text-[#c8c6c4]">
              A estrutura é armazenada no PostgreSQL. Projetos existentes leem as seções do
              template em tempo real; novas seções recebem linhas de valor automaticamente.
            </p>
          </div>
          <Link
            href={`/t/${params.tenantSlug}`}
            className="text-sm text-[#0078d4] hover:underline"
          >
            Clientes
          </Link>
        </div>

        <ul className="space-y-3">
          {templates.map((t) => (
            <li
              key={t.id}
              className="rounded-lg border border-[#edebe9] bg-white p-4 dark:border-[#3d3d3d] dark:bg-[#141414]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/t/${params.tenantSlug}/templates/${t.slug}`}
                    className="text-lg font-medium text-[#0078d4] hover:underline"
                  >
                    {t.name}
                  </Link>
                  <p className="text-xs text-[#8a8886]">
                    {t._count.sections} seções · {t._count.projects} projetos vinculados
                  </p>
                </div>
                {canAdmin && (
                  <Link
                    href={`/t/${params.tenantSlug}/templates/${t.slug}`}
                    className="text-sm text-[#0078d4] hover:underline"
                  >
                    Editar
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
        {!canAdmin && (
          <p className="mt-6 text-sm text-[#8a8886]">
            Apenas administradores podem alterar templates.
          </p>
        )}
      </main>
    </div>
  );
}
