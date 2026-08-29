import type { ReactNode } from "react";

interface DashboardCardProps {
  title: string;
  value: number;
  description: string;
  icon: ReactNode;
  iconBg: string;
}

export default function DashboardCard({
  title,
  value,
  description,
  icon,
  iconBg,
}: DashboardCardProps) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white sm:h-12 sm:w-12 ${iconBg}`}
        >
          {icon}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">
            {title}
          </p>

          <h2 className="mt-1 text-2xl font-bold leading-none text-card-foreground sm:text-3xl">
            {value}
          </h2>

          <p className="mt-1.5 truncate text-xs text-muted-foreground sm:mt-2">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
