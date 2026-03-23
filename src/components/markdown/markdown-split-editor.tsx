"use client";

import { useMemo, useState } from "react";
import { MarkdownBody } from "@/components/markdown/markdown-body";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function MarkdownSplitEditor({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const [tab, setTab] = useState<"split" | "edit" | "preview">("split");

  const preview = useMemo(() => value, [value]);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["split", "Dividido"],
            ["edit", "Markdown"],
            ["preview", "Preview"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium",
              tab === k
                ? "bg-[#0078d4] text-white"
                : "bg-[#f3f2f1] text-[#323130] dark:bg-[#2d2d2d] dark:text-[#f3f2f1]",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "grid min-h-[420px] gap-4",
          tab === "split" ? "lg:grid-cols-2" : "grid-cols-1",
        )}
      >
        {(tab === "split" || tab === "edit") && (
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="min-h-[420px] font-mono text-[13px] leading-relaxed"
            spellCheck={false}
          />
        )}
        {(tab === "split" || tab === "preview") && (
          <div className="overflow-auto rounded border border-[#e1e1e1] bg-white p-4 dark:border-[#3d3d3d] dark:bg-[#1a1a1a]">
            <MarkdownBody content={preview} />
          </div>
        )}
      </div>
    </div>
  );
}
