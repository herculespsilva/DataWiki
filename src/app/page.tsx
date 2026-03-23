import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

const btnClass =
  "inline-flex items-center justify-center rounded bg-[#0078d4] px-4 py-2 text-sm font-medium text-white hover:bg-[#106ebe] dark:bg-[#479ef5] dark:hover:bg-[#6ca9f5]";

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  return (
    <div className="min-h-screen bg-[#faf9f8] text-[#323130] dark:bg-[#1a1a1a] dark:text-[#f3f2f1]">
      <header className="border-b border-[#edebe9] bg-white dark:border-[#3d3d3d] dark:bg-[#141414]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <span className="text-lg font-semibold text-[#0078d4]">DataWiki</span>
          <div className="flex gap-3">
            {session ? (
              <Link href="/t/demo" className={btnClass}>
                Entrar no workspace
              </Link>
            ) : (
              <Link href="/login" className={btnClass}>
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">
          Documentação técnica corporativa
        </h1>
        <p className="mt-4 text-[#605e5c] dark:text-[#c8c6c4]">
          Plataforma inspirada em wikis Microsoft / Azure DevOps: clientes, páginas em
          árvore, Markdown rico, templates de projeto dinâmicos no PostgreSQL, histórico com
          autor e diff, busca e SSO com conta Microsoft (Entra ID).
        </p>
        <ul className="mt-8 list-disc space-y-2 pl-6 text-sm text-[#323130] dark:text-[#f3f2f1]">
          <li>Multi-tenant com papéis (OWNER, ADMIN, EDITOR, VIEWER)</li>
          <li>Versionamento por página wiki e por projeto (restauração)</li>
          <li>Projetos vinculados a templates: alterar o template reflete na UI de todos</li>
          <li>Servidores, tickets, horas lançadas e anexos por contexto</li>
        </ul>
      </main>
    </div>
  );
}
