/**
 * Converte [[pagina]] e [[pagina|Título]] em links Markdown relativos à wiki do cliente.
 */
export function expandWikiLinks(
  markdown: string,
  wikiBasePath: string,
): string {
  const base = wikiBasePath.replace(/\/$/, "");
  return markdown.replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_m, slug: string, label?: string) => {
      const s = String(slug).trim();
      const text = (label ?? s).trim();
      return `[${text}](${base}/${encodeURIComponent(s)})`;
    },
  );
}
