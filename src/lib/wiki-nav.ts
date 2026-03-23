import type { WikiPage } from "@prisma/client";
import type { WikiNavItem } from "@/components/layout/wiki-shell";

type PageRow = Pick<WikiPage, "id" | "title" | "slug" | "parentId" | "sortOrder">;

function buildTree(
  pages: PageRow[],
  parentId: string | null,
  depth: number,
  baseHref: string,
): WikiNavItem[] {
  return pages
    .filter((p) => p.parentId === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title))
    .map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      href: `${baseHref}/p/${encodeURIComponent(p.slug)}`,
      depth,
      children: buildTree(pages, p.id, depth + 1, baseHref),
    }));
}

export function wikiPagesToNav(
  pages: PageRow[],
  tenantSlug: string,
  clientSlug: string,
): WikiNavItem[] {
  const base = `/t/${tenantSlug}/c/${clientSlug}`;
  return [
    {
      id: "home-wiki",
      title: "Página do cliente",
      slug: "__client__",
      href: base,
      depth: 0,
    },
    ...buildTree(pages, null, 0, base),
  ];
}
