import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0078d4] disabled:pointer-events-none disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-sm",
        variant === "primary" &&
          "bg-[#0078d4] text-white hover:bg-[#106ebe] dark:bg-[#479ef5] dark:hover:bg-[#6ca9f5]",
        variant === "secondary" &&
          "border border-[#e1e1e1] bg-white text-[#323130] hover:bg-[#f3f2f1] dark:border-[#3d3d3d] dark:bg-[#1f1f1f] dark:text-[#f3f2f1] dark:hover:bg-[#2d2d2d]",
        variant === "ghost" &&
          "text-[#323130] hover:bg-[#f3f2f1] dark:text-[#f3f2f1] dark:hover:bg-[#2d2d2d]",
        variant === "danger" &&
          "bg-[#d13438] text-white hover:bg-[#a4262c]",
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = "Button";
