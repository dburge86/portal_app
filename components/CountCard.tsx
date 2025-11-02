import { cn } from "@/lib/utils";

export function CountCard({
  label,
  value,
  className
}: {
  label: string;
  value: number | string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border p-4", className)}>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}

