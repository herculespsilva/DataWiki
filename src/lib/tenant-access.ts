import type { TenantRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const roleOrder: Record<TenantRole, number> = {
  VIEWER: 0,
  EDITOR: 1,
  ADMIN: 2,
  OWNER: 3,
};

export async function requireTenantAccess(
  userId: string,
  tenantSlug: string,
  minRole: TenantRole = "VIEWER",
) {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: tenantSlug },
    include: {
      members: { where: { userId } },
    },
  });

  if (!tenant || tenant.members.length === 0) {
    return { ok: false as const, status: 403 as const, error: "Sem acesso ao tenant." };
  }

  const role = tenant.members[0]!.role;
  if (roleOrder[role] < roleOrder[minRole]) {
    return { ok: false as const, status: 403 as const, error: "Permissão insuficiente." };
  }

  return { ok: true as const, tenant, role };
}

export function canEdit(role: TenantRole) {
  return roleOrder[role] >= roleOrder.EDITOR;
}

export function canAdmin(role: TenantRole) {
  return roleOrder[role] >= roleOrder.ADMIN;
}
