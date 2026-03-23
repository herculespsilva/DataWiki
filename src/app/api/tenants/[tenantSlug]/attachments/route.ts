import { NextRequest } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { guardTenant } from "@/lib/api-helpers";
import { canEdit } from "@/lib/tenant-access";
import { randomUUID } from "crypto";

export async function POST(
  req: NextRequest,
  { params }: { params: { tenantSlug: string } },
) {
  const g = await guardTenant(params.tenantSlug, "EDITOR");
  if (g.error) return g.error;
  if (!canEdit(g.role)) {
    return Response.json({ error: "Sem permissão." }, { status: 403 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const clientSlug = String(form.get("clientSlug") ?? "");
  const wikiPageSlug = form.get("wikiPageSlug")
    ? String(form.get("wikiPageSlug"))
    : null;
  const projectSlug = form.get("projectSlug")
    ? String(form.get("projectSlug"))
    : null;
  const scope = String(form.get("scope") ?? "wiki");

  if (!(file instanceof File)) {
    return Response.json({ error: "Arquivo obrigatório." }, { status: 400 });
  }
  if (!clientSlug) {
    return Response.json({ error: "clientSlug obrigatório." }, { status: 400 });
  }

  const client = await prisma.client.findUnique({
    where: { tenantId_slug: { tenantId: g.tenant.id, slug: clientSlug } },
  });
  if (!client) return Response.json({ error: "Cliente não encontrado." }, { status: 404 });

  let wikiPageId: string | null = null;
  let projectId: string | null = null;
  let clientIdOnly: string | null = client.id;

  if (scope === "project" || projectSlug) {
    const slug = projectSlug ?? "";
    if (!slug) {
      return Response.json({ error: "projectSlug obrigatório." }, { status: 400 });
    }
    const proj = await prisma.project.findUnique({
      where: { clientId_slug: { clientId: client.id, slug } },
    });
    if (!proj) {
      return Response.json({ error: "Projeto não encontrado." }, { status: 404 });
    }
    projectId = proj.id;
    clientIdOnly = null;
  } else if (scope === "client") {
    wikiPageId = null;
    projectId = null;
    clientIdOnly = client.id;
  } else if (wikiPageSlug) {
    const page = await prisma.wikiPage.findUnique({
      where: { clientId_slug: { clientId: client.id, slug: wikiPageSlug } },
    });
    if (!page) {
      return Response.json({ error: "Página wiki não encontrada." }, { status: 404 });
    }
    wikiPageId = page.id;
    clientIdOnly = null;
  } else {
    return Response.json(
      { error: "Informe wikiPageSlug, projectSlug ou scope=client." },
      { status: 400 },
    );
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const key = `${randomUUID()}-${safeName}`;
  const dir = path.join(process.cwd(), "uploads", g.tenant.id);
  await mkdir(dir, { recursive: true });
  const fullPath = path.join(dir, key);
  await writeFile(fullPath, buf);

  const att = await prisma.attachment.create({
    data: {
      tenantId: g.tenant.id,
      clientId: clientIdOnly,
      wikiPageId,
      projectId,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: buf.length,
      storageKey: key,
      uploadedById: g.session.user.id,
    },
  });

  return Response.json({
    id: att.id,
    fileName: att.fileName,
    url: `/api/tenants/${params.tenantSlug}/attachments/${att.id}/download`,
  });
}
