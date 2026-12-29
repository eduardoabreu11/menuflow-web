import { ReactNode } from "react";

type MasterDashboardCardProps = {
  title: string;
  value: string;
  icon: ReactNode;
  description?: string;
};

export function MasterDashboardCard({
  title,
  value,
  icon,
  description,
}: MasterDashboardCardProps) {
  return (
    <div className="sv-surface p-5 transition-all hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {title}
          </p>

          <h3 className="mt-1 sv-metric">
            {value}
          </h3>

          {description && (
            <p className="mt-2 text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
      </div>
    </div>
  );
}