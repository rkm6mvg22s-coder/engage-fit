import { Card } from "@/components/ui/card";
import type { GainStatusSummary } from "@/lib/types";

export function StatusInsights({ status }: { status: GainStatusSummary }) {
  return (
    <Card className="space-y-4">
      <div>
        <p className="text-sm text-muted">增重状态判断</p>
        <p className="mt-2 text-lg font-semibold text-foreground">
          用清晰文字告诉你今天和最近的状态
        </p>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl bg-canvas p-4">
          <p className="text-sm text-muted">热量状态</p>
          <p className="mt-1 text-base font-semibold text-foreground">
            {status.calorieMessage}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas p-4">
          <p className="text-sm text-muted">蛋白状态</p>
          <p className="mt-1 text-base font-semibold text-foreground">
            {status.proteinMessage}
          </p>
        </div>
        <div className="rounded-2xl bg-canvas p-4">
          <p className="text-sm text-muted">体重趋势</p>
          <p className="mt-1 text-base font-semibold text-foreground">
            {status.weightMessage}
          </p>
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-foreground">今日提示</p>
        <div className="mt-3 space-y-2">
          {status.tips.length > 0 ? (
            status.tips.map((tip) => (
              <div
                key={tip}
                className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground"
              >
                {tip}
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-foreground">
              今天的关键记录都比较完整，继续保持。
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
