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
    <div className="sv-surface p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="flex min-w-0 items-center gap-3 min-[420px]:flex-col min-[420px]:items-start sm:flex-row sm:items-center sm:gap-4">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-primary-foreground sm:h-12 sm:w-12 ${iconBg}`}
        >
          {icon}
        </div>

        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            {title}
          </p>

          <h2 className="mt-1 sv-metric">
            {value}
          </h2>

          <p className="mt-1.5 text-xs text-muted-foreground sm:mt-2">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
