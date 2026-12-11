import { formatIDR } from "@/lib/format";
import type { SalesPoint } from "@/lib/repositories/analytics";

export function SalesChart({
  data,
  title,
  description,
  compact = false,
}: {
  data: SalesPoint[];
  title: string;
  description?: string;
  compact?: boolean;
}) {
  const max = Math.max(1, ...data.map((point) => point.revenue));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{title}</p>
          {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Total {formatIDR(data.reduce((total, point) => total + point.revenue, 0))}
        </p>
      </div>

      <div
        className={
          compact
            ? "mt-4 flex h-28 items-end gap-1 overflow-x-auto pb-1"
            : "mt-4 flex h-40 items-end gap-2"
        }
        role="img"
        aria-label={`Grafik ${title}`}
      >
        {data.map((point) => (
          <div
            key={point.key}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
            title={`${point.label}: ${formatIDR(point.revenue)} (${point.orders} order)`}
          >
            <div
              className="w-full origin-bottom rounded-t-sm bg-primary/80 transition-colors hover:bg-primary"
              style={{
                height: `${Math.max(point.revenue > 0 ? 4 : 1, (point.revenue / max) * 100)}%`,
              }}
            />
            <span className="w-full truncate text-center text-[0.6rem] text-muted-foreground">
              {compact && Number(point.key) % 3 !== 0 ? "" : point.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
