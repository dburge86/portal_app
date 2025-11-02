import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline";
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(({ className, variant = "default", ...props }, ref) => {
  const styles =
    variant === "default"
      ? "bg-secondary text-secondary-foreground"
      : variant === "secondary"
      ? "bg-accent text-foreground"
      : "border border-input";
  return <div ref={ref} className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs", styles, className)} {...props} />;
});
Badge.displayName = "Badge";

