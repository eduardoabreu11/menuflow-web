import type { ReactNode } from "react";

type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
};

export default function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="sv-page-header">
      <div className="min-w-0">
        <h1 className="sv-page-title">{title}</h1>
        {description && <p className="sv-page-description">{description}</p>}
      </div>
      {actions && <div className="sv-page-actions">{actions}</div>}
    </header>
  );
}
