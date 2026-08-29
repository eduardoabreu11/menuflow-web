import { Edit, Trash2 } from "lucide-react";

import { Switch } from "@/components/ui/switch";

import type { Category } from "@/services/categoryService";

type CategoryTableProps = {
  categories: Category[];
  loading: boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggle: (category: Category) => void;
};

export default function CategoryTable({
  categories,
  loading,
  onEdit,
  onDelete,
  onToggle,
}: CategoryTableProps) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">
          Carregando categorias...
        </p>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">
          Nenhuma categoria cadastrada.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* MOBILE */}
      <div className="space-y-3 md:hidden">
        {categories.map((category) => {
          const isActive = category.is_active;
          const productsCount = category.products_count ?? 0;
          const sortOrder =
            category.sort_order === 0 ? "-" : category.sort_order;

          return (
            <article
              key={category.id}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              <div className="p-4">
                <div className="flex min-w-0 items-start gap-3">
                  {category.emoji && (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/40 text-2xl">
                      {category.emoji}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words text-[15px] font-semibold leading-5 text-card-foreground">
                        {category.name}
                      </h3>

                      <span className="shrink-0 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        Ordem {sortOrder}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {productsCount}{" "}
                      {productsCount === 1 ? "produto" : "produtos"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={isActive}
                      onCheckedChange={() => onToggle(category)}
                      aria-label={
                        isActive
                          ? "Inativar categoria"
                          : "Ativar categoria"
                      }
                    />

                    <span
                      className={
                        isActive
                          ? "rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                          : "rounded-lg bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600"
                      }
                    >
                      {isActive ? "Ativa" : "Inativa"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
                      aria-label="Editar categoria"
                      title="Editar categoria"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                    >
                      <Edit size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(category)}
                      aria-label="Excluir categoria"
                      title="Excluir categoria"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-500 transition hover:bg-red-500/20"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* DESKTOP / TABLET */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:block">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-b border-border text-left text-sm text-muted-foreground">
                <th className="px-5 py-4 font-medium">Ícone</th>
                <th className="px-5 py-4 font-medium">Nome</th>
                <th className="px-5 py-4 font-medium">Ordem</th>
                <th className="px-5 py-4 font-medium">Produtos</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => {
                const isActive = category.is_active;
                const productsCount = category.products_count ?? 0;

                return (
                  <tr
                    key={category.id}
                    className="border-b border-border text-sm transition-colors last:border-b-0 hover:bg-accent/50"
                  >
                    <td className="px-5 py-4">
                      {category.emoji ? (
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40 text-2xl">
                          {category.emoji}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Sem ícone
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 font-medium text-card-foreground">
                      <span className="break-words">{category.name}</span>
                    </td>

                    <td className="px-5 py-4 text-muted-foreground">
                      {category.sort_order === 0
                        ? "-"
                        : category.sort_order}
                    </td>

                    <td className="px-5 py-4 text-muted-foreground">
                      {productsCount}{" "}
                      {productsCount === 1 ? "produto" : "produtos"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={isActive}
                          onCheckedChange={() => onToggle(category)}
                          aria-label={
                            isActive
                              ? "Inativar categoria"
                              : "Ativar categoria"
                          }
                        />

                        <span
                          className={
                            isActive
                              ? "whitespace-nowrap rounded-lg bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                              : "whitespace-nowrap rounded-lg bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-600"
                          }
                        >
                          {isActive ? "Ativa" : "Inativa"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(category)}
                          aria-label="Editar categoria"
                          title="Editar categoria"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(category)}
                          aria-label="Excluir categoria"
                          title="Excluir categoria"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-500 transition hover:bg-red-500/20"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
