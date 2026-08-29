import NextImage from "next/image";
import Link from "next/link";
import { Edit, Eye, Trash2 } from "lucide-react";

import { Switch } from "@/components/ui/switch";

import type { RecentProduct } from "@/services/dashboardService";
import type { Product } from "@/services/productService";

export type ProductTableItem = Product | RecentProduct;

type ProductTableProps = {
  products: ProductTableItem[];
  loading: boolean;
  getCategoryName?: (categoryId: string) => string;
  formatPrice: (price: string | number) => string;
  showViewButton?: boolean;
  showToggle?: boolean;
  onEdit: (product: ProductTableItem) => void;
  onDelete: (product: ProductTableItem) => void;
  onToggle?: (product: ProductTableItem) => void;
};

export default function ProductTable({
  products,
  loading,
  getCategoryName,
  formatPrice,
  showViewButton = false,
  showToggle = true,
  onEdit,
  onDelete,
  onToggle,
}: ProductTableProps) {
  function getProductCategory(product: ProductTableItem) {
    if ("category_name" in product) {
      const categoryName = product.category_name || "Sem categoria";
      const categoryEmoji = product.category_emoji?.trim();

      return categoryEmoji
        ? `${categoryEmoji} ${categoryName}`
        : categoryName;
    }

    return getCategoryName?.(product.category_id) || "Sem categoria";
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">
          Carregando produtos...
        </p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-sm">
        <p className="text-sm text-muted-foreground">
          Nenhum produto encontrado.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* MOBILE + TABLET */}
      <div className="space-y-3 lg:hidden">
        {products.map((product) => {
          const isActive = product.is_active;
          const category = getProductCategory(product);

          return (
            <article
              key={product.id}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
            >
              <div className="p-4">
                <div className="flex min-w-0 gap-3">
                  <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                    {product.image_url ? (
                      <NextImage
                        src={product.image_url}
                        alt={product.name}
                        fill
                        sizes="76px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="text-2xl">🍽️</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="min-w-0 break-words text-[15px] font-semibold leading-5 text-card-foreground">
                        {product.name}
                      </h3>

                      <p className="shrink-0 whitespace-nowrap text-sm font-bold text-card-foreground">
                        {formatPrice(product.price)}
                      </p>
                    </div>

                    <p className="mt-1 truncate text-xs font-medium text-primary">
                      {category}
                    </p>

                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {product.description || "Sem descrição"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <div className="flex items-center gap-2">
                    {showToggle && onToggle && (
                      <Switch
                        checked={isActive}
                        onCheckedChange={() => onToggle(product)}
                        aria-label={
                          isActive ? "Inativar produto" : "Ativar produto"
                        }
                      />
                    )}

                    <span
                      className={
                        isActive
                          ? "rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                          : "rounded-lg bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-600"
                      }
                    >
                      {isActive ? "Ativo" : "Inativo"}
                    </span>
                  </div>

                  <div className="ml-auto flex items-center gap-1.5">
                    {showViewButton && (
                      <Link
                        href="/admin/produtos"
                        aria-label="Ver produto"
                        title="Ver produto"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                      >
                        <Eye size={16} />
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      aria-label="Editar produto"
                      title="Editar produto"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                    >
                      <Edit size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      aria-label="Excluir produto"
                      title="Excluir produto"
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

      {/* DESKTOP */}
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:block">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse">
            <thead>
              <tr className="border-b border-border text-left text-sm text-muted-foreground">
                <th className="px-5 py-4 font-medium">Foto</th>
                <th className="px-5 py-4 font-medium">Produto</th>
                <th className="px-5 py-4 font-medium">Categoria</th>
                <th className="px-5 py-4 font-medium">Preço</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 text-right font-medium">Ações</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => {
                const isActive = product.is_active;

                return (
                  <tr
                    key={product.id}
                    className="border-b border-border text-sm transition-colors last:border-b-0 hover:bg-accent/50"
                  >
                    <td className="px-5 py-4">
                      <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                        {product.image_url ? (
                          <NextImage
                            src={product.image_url}
                            alt={product.name}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="text-xl">🍽️</span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="max-w-[280px]">
                        <p className="font-semibold text-card-foreground">
                          {product.name}
                        </p>

                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                          {product.description || "Sem descrição"}
                        </p>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="whitespace-nowrap text-muted-foreground">
                        {getProductCategory(product)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-card-foreground">
                      {formatPrice(product.price)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {showToggle && onToggle && (
                          <Switch
                            checked={isActive}
                            onCheckedChange={() => onToggle(product)}
                            aria-label={
                              isActive
                                ? "Inativar produto"
                                : "Ativar produto"
                            }
                          />
                        )}

                        <span
                          className={
                            isActive
                              ? "whitespace-nowrap rounded-lg bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                              : "whitespace-nowrap rounded-lg bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-600"
                          }
                        >
                          {isActive ? "Ativo" : "Inativo"}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {showViewButton && (
                          <Link
                            href="/admin/produtos"
                            aria-label="Ver produto"
                            title="Ver produto"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                          >
                            <Eye size={16} />
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          aria-label="Editar produto"
                          title="Editar produto"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition hover:bg-accent hover:text-foreground"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDelete(product)}
                          aria-label="Excluir produto"
                          title="Excluir produto"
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
