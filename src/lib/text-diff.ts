import { diffLines } from "diff";

export type DiffLine = { type: "add" | "remove" | "same"; value: string };

export function lineDiff(before: string, after: string): DiffLine[] {
  const parts = diffLines(before || "", after || "");
  const out: DiffLine[] = [];
  for (const p of parts) {
    const type = p.added ? "add" : p.removed ? "remove" : "same";
    const lines = p.value.split("\n");
    const last = lines.pop();
    for (const line of lines) {
      out.push({ type, value: line + "\n" });
    }
    if (last !== undefined && last.length > 0) {
      out.push({ type, value: last });
    }
  }
  return out;
}
