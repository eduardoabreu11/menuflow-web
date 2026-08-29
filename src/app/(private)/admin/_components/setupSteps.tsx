import Link from "next/link";

import {
  FolderOpen,
  Link as LinkIcon,
  ShoppingBag,
} from "lucide-react";

const steps = [
  {
    number: 1,
    title: "Crie suas categorias",
    description: "Organize seu cardápio criando categorias.",
    button: "Criar categorias",
    href: "/admin/categorias",
    icon: FolderOpen,
  },
  {
    number: 2,
    title: "Adicione seus produtos",
    description: "Adicione fotos, preços e descrições.",
    button: "Adicionar produtos",
    href: "/admin/produtos",
    icon: ShoppingBag,
  },
  {
    number: 3,
    title: "Compartilhe o link",
    description: "Gere o link ou QR Code para seus clientes.",
    button: "Ver link e QR Code",
    href: "/admin/link",
    icon: LinkIcon,
  },
];

export default function SetupSteps() {
  return (
    <section className="mt-6 min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:mt-8 sm:p-6">
      <div>
        <h2 className="text-xl font-bold text-card-foreground sm:text-2xl">
          Comece aqui
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Siga os passos para ter seu cardápio online em poucos minutos.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3 sm:mt-6">
        {steps.map((step) => {
          const Icon = step.icon;

          return (
            <div
              key={step.number}
              className="flex min-w-0 flex-col rounded-2xl border border-border bg-background p-4 sm:p-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {step.number}
                </div>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary sm:h-12 sm:w-12">
                  <Icon size={22} />
                </div>
              </div>

              <div className="mt-4 flex flex-1 flex-col">
                <h3 className="font-semibold text-card-foreground">
                  {step.title}
                </h3>

                <p className="mt-1 flex-1 text-sm leading-5 text-muted-foreground">
                  {step.description}
                </p>

                <Link
                  href={step.href}
                  className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-primary px-4 text-center text-sm font-medium text-primary-foreground transition hover:opacity-90 sm:w-auto sm:self-start"
                >
                  {step.button}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
