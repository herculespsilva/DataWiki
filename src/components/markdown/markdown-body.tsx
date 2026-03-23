"use client";

import React, { Children, isValidElement } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import { cn } from "@/lib/utils";

function textFromChildren(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textFromChildren).join("");
  if (isValidElement(node) && node.props && "children" in node.props)
    return textFromChildren(
      (node.props as { children?: React.ReactNode }).children,
    );
  return "";
}

const calloutStyles: Record<string, string> = {
  NOTE: "border-l-[#0078d4] bg-[#eff6fc] dark:bg-[#1a2f4a] dark:border-[#479ef5]",
  TIP: "border-l-[#107c10] bg-[#dff6dd] dark:bg-[#1a3d1a] dark:border-[#54b054]",
  WARNING: "border-l-[#ffb900] bg-[#fff4ce] dark:bg-[#3d3500] dark:border-[#ffb900]",
  IMPORTANT: "border-l-[#8764b8] bg-[#f3f2f1] dark:bg-[#2d2640] dark:border-[#a68bd4]",
  CAUTION: "border-l-[#d13438] bg-[#fde7e9] dark:bg-[#3d1a1c] dark:border-[#f1707b]",
};

function Callout({
  kind,
  children,
}: {
  kind: string;
  children: React.ReactNode;
}) {
  const k = kind.toUpperCase();
  const style = calloutStyles[k] ?? calloutStyles.NOTE;
  return (
    <div
      className={cn(
        "my-4 rounded-r border-l-4 px-4 py-3 text-sm text-[#323130] dark:text-[#f3f2f1]",
        style,
      )}
    >
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-80">
        {k}
      </div>
      <div className="prose-p:my-1 prose-p:text-inherit dark:prose-invert">{children}</div>
    </div>
  );
}

export function MarkdownBody({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "prose prose-sm max-w-none dark:prose-invert prose-headings:scroll-mt-24 prose-a:text-[#0078d4] prose-code:rounded prose-code:bg-[#f3f2f1] prose-code:px-1 prose-code:py-0.5 prose-code:text-[#c7254e] prose-code:before:content-none prose-code:after:content-none dark:prose-code:bg-[#2d2d2d] dark:prose-code:text-[#f5b5c8] prose-pre:bg-[#1e1e1e] prose-table:text-sm",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeSlug,
          [
            rehypeAutolinkHeadings,
            { behavior: "wrap", properties: { className: "anchor-link" } },
          ],
        ]}
        components={{
          blockquote({ children }) {
            const parts = Children.toArray(children);
            const first = parts[0];
            const firstLine = textFromChildren(first).trim();
            const m = firstLine.match(/^\[!([A-Z]+)\]\s*$/i);
            if (m && parts.length > 1) {
              const rest = parts.slice(1);
              return (
                <Callout kind={m[1]}>
                  <div className="prose-p:my-1">{rest}</div>
                </Callout>
              );
            }
            const raw = textFromChildren(children).trim();
            const inline = raw.match(/^\[!([A-Z]+)\]\s+([\s\S]+)/i);
            if (inline) {
              return (
                <Callout kind={inline[1]}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {inline[2].trim()}
                  </ReactMarkdown>
                </Callout>
              );
            }
            return (
              <blockquote className="border-l-4 border-[#e1e1e1] pl-4 italic dark:border-[#3d3d3d]">
                {children}
              </blockquote>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
