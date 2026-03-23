import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full rounded border border-[#e1e1e1] bg-white px-3 py-2 text-sm text-[#323130] shadow-sm placeholder:text-[#8a8886] focus:border-[#0078d4] focus:outline-none focus:ring-1 focus:ring-[#0078d4] dark:border-[#3d3d3d] dark:bg-[#141414] dark:text-[#f3f2f1]",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
