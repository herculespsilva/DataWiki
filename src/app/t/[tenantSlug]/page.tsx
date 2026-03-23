import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTenantPageContext } from "@/lib/tenant-page";
import { AppHeader } from "@/components/layout/app-header";

export default async function TenantHomePage({
  params,
}: {
  params: { tenantSlug: string };
}) {
  const ctx = await getTenantPageContext(params.tenantSlug);
  if (!ctx) redirect("/login");

  const clients = await prisma.client.findMany({
    where: { tenantId: ctx.tenant.id },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { wikiPages: true, servers: true, projects: true } },
    },
  });

  return (
    <div className="min-h-screen bg-[#faf9f8] dark:bg-[#1a1a1a]">
      <AppHeader tenantSlug={params.tenantSlug} />
    <main className="mx-auto max-w-[1200px] px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#323130] dark:text-[#f3f2f1]">
          {ctx.tenant.name}
        </h1>
        <p className="mt-1 text-sm text-[#605e5c] dark:text-[#c8c6c4]">
          Selecione um cliente para abrir o dashboard e a wiki.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {clients.map((c) => (
          <Link
            key={c.id}
            href={`/t/${params.tenantSlug}/c/${c.slug}`}
            className="rounded-lg border border-[#edebe9] bg-white p-5 shadow-sm transition hover:border-[#0078d4] dark:border-[#3d3d3d] dark:bg-[#141414]"
          >
            <h2 className="font-semibold text-[#323130] dark:text-[#f3f2f1]">{c.name}</h2>
            <p className="mt-2 text-xs text-[#8a8886]">
              {c._count.wikiPages} páginas · {c._count.servers} servidores ·{" "}
              {c._count.projects} projetos
            </p>
            {c.status && (
              <span className="mt-3 inline-block rounded bg-[#f3f2f1] px-2 py-0.5 text-xs dark:bg-[#2d2d2d]">
                {c.status}
              </span>
            )}
          </Link>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-4 text-sm">
        <Link
          href={`/t/${params.tenantSlug}/templates`}
          className="text-[#0078d4] hover:underline"
        >
          Templates de projeto
        </Link>
        <Link href={`/t/${params.tenantSlug}/search`} className="text-[#0078d4] hover:underline">
          Busca avançada
        </Link>
      </div>
    </main>
    </div>
  );
}
