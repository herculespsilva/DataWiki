import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import { LoginForm } from "@/components/auth/login-form";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/t/demo");

  const hasAzure =
    Boolean(process.env.AZURE_AD_CLIENT_ID) &&
    Boolean(process.env.AZURE_AD_CLIENT_SECRET) &&
    Boolean(process.env.AZURE_AD_TENANT_ID);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f8] px-4 dark:bg-[#1a1a1a]">
      <div className="w-full max-w-md rounded-lg border border-[#edebe9] bg-white p-8 shadow-sm dark:border-[#3d3d3d] dark:bg-[#141414]">
        <h1 className="text-xl font-semibold text-[#323130] dark:text-[#f3f2f1]">
          DataWiki
        </h1>
        <p className="mt-2 text-sm text-[#605e5c] dark:text-[#c8c6c4]">
          Entre com sua conta Microsoft (SSO) ou use o modo desenvolvimento.
        </p>
        <div className="mt-6 space-y-4">
          {hasAzure ? (
            <a
              href="/api/auth/signin/azure-ad"
              className="flex w-full items-center justify-center rounded bg-[#0078d4] py-2.5 text-sm font-medium text-white hover:bg-[#106ebe]"
            >
              Continuar com Microsoft
            </a>
          ) : (
            <p className="rounded bg-[#fff4ce] px-3 py-2 text-xs text-[#323130] dark:bg-[#3d3500] dark:text-[#f3f2f1]">
              SSO Microsoft não configurado. Defina{" "}
              <code className="font-mono">AZURE_AD_*</code> no ambiente. Veja{" "}
              <code className="font-mono">.env.example</code>.
            </p>
          )}
          {process.env.NODE_ENV === "development" && <LoginForm />}
        </div>
        <Link
          href="/"
          className="mt-6 block text-center text-sm text-[#0078d4] hover:underline"
        >
          Voltar
        </Link>
      </div>
    </div>
  );
}
