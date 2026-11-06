import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Shared skeleton placeholders shown while a screen's data is loading.
// They mirror the shape of the real content so the layout doesn't jump.

const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-1/3", "w-3/5"];

/** Skeleton `<tr>` rows; drop inside any existing `<tbody>` / `<TableBody>`. */
export function TableRowsSkeleton({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-gray-100" aria-hidden="true">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-4 py-3">
              <Skeleton className={cn("h-4", WIDTHS[(r + c) % WIDTHS.length])} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** A standalone table placeholder (header + rows) in a white card. */
export function TableSkeleton({
  rows = 8,
  cols = 5,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("bg-white rounded-lg border border-gray-200 overflow-hidden", className)}
      role="status"
      aria-label="Loading"
    >
      <table className="w-full">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {Array.from({ length: cols }).map((_, c) => (
              <th key={c} className="px-4 py-3 text-left">
                <Skeleton className="h-3 w-20" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <TableRowsSkeleton rows={rows} cols={cols} />
        </tbody>
      </table>
    </div>
  );
}

/** Row of KPI / stat card placeholders. */
export function StatCardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  const cols: Record<number, string> = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
    4: "sm:grid-cols-2 lg:grid-cols-4",
    5: "sm:grid-cols-3 lg:grid-cols-5",
    6: "sm:grid-cols-3 lg:grid-cols-6",
  };
  return (
    <div
      className={cn("grid grid-cols-1 gap-4", cols[count] ?? "sm:grid-cols-2 lg:grid-cols-4", className)}
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

/** Grid of card placeholders (e.g. project / role cards, mobile lists). */
export function CardGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", className)}
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Stacked list placeholder (cards on mobile, simple lists). */
export function ListSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white p-3">
          <Skeleton className="h-9 w-9 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className={cn("h-4", WIDTHS[i % WIDTHS.length])} />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Labeled form-field placeholders. */
export function FormSkeleton({
  fields = 4,
  columns = 2,
  className,
}: {
  fields?: number;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const grid = { 1: "", 2: "md:grid-cols-2", 3: "md:grid-cols-3" }[columns];
  return (
    <div className={cn("grid grid-cols-1 gap-6", grid, className)} role="status" aria-label="Loading">
      {Array.from({ length: fields }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Chart / graph area placeholder. */
export function ChartSkeleton({ className }: { className?: string }) {
  const bars = ["h-1/3", "h-2/3", "h-1/2", "h-5/6", "h-2/5", "h-3/4", "h-1/2"];
  return (
    <div className={cn("flex h-64 items-end gap-3 px-2 pb-2", className)} role="status" aria-label="Loading">
      {bars.map((h, i) => (
        <Skeleton key={i} className={cn("flex-1 rounded-b-none", h)} />
      ))}
    </div>
  );
}

/** Page title + action buttons placeholder. */
export function PageHeaderSkeleton({ actions = 2 }: { actions?: number }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: actions }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-28" />
        ))}
      </div>
    </div>
  );
}

/** Profile page placeholder: avatar card + details card. */
export function ProfileSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading profile">
      <Skeleton className="h-8 w-32" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6 flex flex-col items-center">
          <Skeleton className="w-32 h-32 rounded-full" />
          <Skeleton className="mt-4 h-6 w-40" />
          <Skeleton className="mt-2 h-4 w-20" />
          <Skeleton className="mt-3 h-5 w-24 rounded-full" />
          <div className="mt-6 w-full space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>
        <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6">
          <Skeleton className="h-6 w-52 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className={cn("h-5", WIDTHS[i % WIDTHS.length])} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Generic full-page placeholder: header, optional stats, table. */
export function PageSkeleton({
  stats = 0,
  rows = 8,
  cols = 5,
}: {
  stats?: number;
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="space-y-6" role="status" aria-label="Loading">
      <PageHeaderSkeleton />
      {stats > 0 && <StatCardsSkeleton count={stats} />}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-40" />
        </div>
      </div>
      <TableSkeleton rows={rows} cols={cols} />
    </div>
  );
}
