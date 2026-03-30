export function LoadingBlock({ label = "加载中..." }: { label?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted shadow-soft">
      {label}
    </div>
  );
}
