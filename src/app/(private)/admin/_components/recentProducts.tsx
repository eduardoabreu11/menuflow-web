"use client";

import Link from "next/link";

import ProductTable, {
  type ProductTableItem,
} from "@/components/ProductTable";

import type { RecentProduct } from "@/services/dashboardService";

type RecentProductsProps = {
  products: RecentProduct[];
  loading: boolean;
  onEditProduct: (product: ProductTableItem) => void;
  onDeleteProduct: (product: ProductTableItem) => void;
  onToggleProduct: (product: ProductTableItem) => void;
};

export default function RecentProducts({
  products,
  loading,
  onEditProduct,
  onDeleteProduct,
  onToggleProduct,
}: RecentProductsProps) {
  function formatPrice(price: number | string) {
    return Number(price).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  return (
    <section className="mt-6 min-w-0 sm:mt-8">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="sv-section-title">
          Últimos produtos cadastrados
        </h2>

        <Link
          href="/admin/produtos"
          className="sv-action sv-action-outline w-full sm:w-auto"
        >
          Ver todos
        </Link>
      </div>

      <div className="min-w-0 rounded-2xl">
        <ProductTable
          products={products}
          loading={loading}
          showViewButton
          showToggle
          formatPrice={formatPrice}
          onEdit={onEditProduct}
          onDelete={onDeleteProduct}
          onToggle={onToggleProduct}
        />
      </div>
    </section>
  );
}
