import { forwardRef, type ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
          variant === "primary" &&
            "bg-primary text-white hover:bg-primary/90",
          variant === "secondary" &&
            "border border-line bg-white text-foreground hover:bg-canvas",
          variant === "ghost" &&
            "text-foreground hover:bg-canvas",
          variant === "danger" &&
            "bg-danger text-white hover:bg-danger/90",
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
