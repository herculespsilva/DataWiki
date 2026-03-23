import { NextRequest } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  { params }: { params: { tenantSlug: string; attachmentId: string } },
) {
  const g = await guardTenant(params.tenantSlug);
  if (g.error) return g.error;

  const att = await prisma.attachment.findFirst({
    where: { id: params.attachmentId, tenantId: g.tenant.id },
  });
  if (!att) {
    return Response.json({ error: "Anexo não encontrado." }, { status: 404 });
  }

  const fullPath = path.join(process.cwd(), "uploads", g.tenant.id, att.storageKey);
  let buf: Buffer;
  try {
    buf = await readFile(fullPath);
  } catch {
    return Response.json({ error: "Arquivo ausente no armazenamento." }, { status: 404 });
  }

  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": att.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(att.fileName)}"`,
    },
  });
}
