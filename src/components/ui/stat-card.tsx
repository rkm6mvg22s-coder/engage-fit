import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  description,
  tone = "default"
}: {
  title: string;
  value: string;
  description?: string;
  tone?: "default" | "success" | "warning";
}) {
  return (
    <Card
      className={cn(
        "space-y-2",
        tone === "success" && "border-success/30 bg-success/5",
        tone === "warning" && "border-warning/30 bg-warning/5"
      )}
    >
      <p className="text-sm text-muted">{title}</p>
      <p className="font-display text-3xl font-semibold text-foreground">
        {value}
      </p>
      {description ? <p className="text-sm text-muted">{description}</p> : null}
    </Card>
  );
}
