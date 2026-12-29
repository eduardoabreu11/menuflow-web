import Link from "next/link";

import {
  Link as LinkIcon,
} from "lucide-react";

import type { DashboardStats } from "@/services/dashboardService";

const steps = [
  { title: "Crie sua primeira categoria", description: "Organize os produtos do seu cardápio por categoria.", button: "Criar categoria", href: "/admin/categorias" },
  { title: "Adicione seu primeiro produto", description: "Inclua o nome, o preço e uma foto do produto.", button: "Adicionar produto", href: "/admin/produtos" },
];

export default function SetupSteps({ stats }: { stats: DashboardStats }) {
  const hasProducts = stats.products > 0;
  const readyToShare = stats.categories > 0 && stats.activeProducts > 0;
  if (readyToShare) {
    return (
      <section className="sv-surface sv-card mt-6 flex flex-col gap-4 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="sv-section-title">Compartilhe seu cardápio</h2>
        <Link href="/admin/link" className="sv-action">
          <LinkIcon size={18} aria-hidden="true" /> Ver link e QR Code
        </Link>
      </section>
    );
  }
  const step = stats.categories === 0 ? steps[0] : steps[1];
  return (
    <section className="sv-surface sv-card mt-6 flex flex-col gap-4 sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="sv-section-title">{hasProducts && stats.categories > 0 ? "Ative um produto" : step.title}</h2>
        <p className="mt-1 text-muted-foreground">
          {hasProducts && stats.categories > 0 ? "Seus produtos estão inativos. Ative um deles para exibi-lo no cardápio." : step.description}
        </p>
      </div>
      <Link href={step.href} className="sv-action">
        {hasProducts && stats.categories > 0 ? "Ver produtos" : step.button}
      </Link>
    </section>
  );
}
