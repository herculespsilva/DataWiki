import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { requireTenantAccess } from "@/lib/tenant-access";
import type { Tenant, TenantRole } from "@prisma/client";

export type TenantPageContext = {
  session: NonNullable<Awaited<ReturnType<typeof getServerSession>>>;
  tenant: Tenant;
  role: TenantRole;
};

export async function getTenantPageContext(
  tenantSlug: string,
): Promise<TenantPageContext | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const access = await requireTenantAccess(session.user.id, tenantSlug);
  if (!access.ok) return null;
  return { session, tenant: access.tenant, role: access.role };
}
