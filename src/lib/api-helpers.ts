import { getServerSession } from "next-auth";
import type { TenantRole } from "@prisma/client";
import { authOptions } from "@/lib/auth-options";
import { requireTenantAccess } from "@/lib/tenant-access";

export async function guardTenant(
  tenantSlug: string,
  minRole: TenantRole = "VIEWER",
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      error: Response.json({ error: "Não autenticado." }, { status: 401 }),
    };
  }
  const access = await requireTenantAccess(session.user.id, tenantSlug, minRole);
  if (!access.ok) {
    return {
      error: Response.json({ error: access.error }, { status: access.status }),
    };
  }
  return { session, tenant: access.tenant, role: access.role };
}
