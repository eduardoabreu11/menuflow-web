
"use client";

import { useFeedback } from "@/context/FeedbackContext";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PlanRestaurantUsage from "./PlanRestaurantUsage";
import { useRouter } from "next/navigation";
import {
  Store,
  Plus,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ArrowRight,
  CreditCard,
  RefreshCw,
} from "lucide-react";

import {
  getMyRestaurants,
  deleteRestaurant,
  clearSelectedRestaurant,
  getSelectedRestaurant,
  saveSelectedRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

export default function MeusRestaurantesPage() {
  const { confirmAction } = useFeedback();
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getMyRestaurants();

      setRestaurants(data);
      setSelectedId(getSelectedRestaurant()?.id ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar seus restaurantes."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRestaurants();
  }, [loadRestaurants]);

  async function handleDelete(restaurant: Restaurant) {
    if (deletingId) return;
    if (!(await confirmAction({title:"Excluir restaurante?", description:`Excluir "${restaurant.name}" da sua lista? O restaurante será arquivado e deixará de consumir uma vaga do plano. A assinatura não será cancelada.`, confirmText:"Excluir restaurante", type:"danger"}))) return;
    setDeletingId(restaurant.id);
    try {
      await deleteRestaurant(restaurant.id);
      const updated = restaurants.filter(r => r.id !== restaurant.id);
      setRestaurants(updated);
      if (getSelectedRestaurant()?.id === restaurant.id) {
        if (updated.length) {
          saveSelectedRestaurant(updated[0]);
          setSelectedId(updated[0].id);
        } else {
          clearSelectedRestaurant();
          setSelectedId(null);
        }
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Erro ao excluir restaurante.");
    } finally {
      setDeletingId(null);
    }
  }

  function selectRestaurant(restaurant: Restaurant) {
    saveSelectedRestaurant(restaurant);
    setSelectedId(restaurant.id);

    // Recarrega o painel com o restaurante escolhido.
    window.location.assign("/admin");
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 p-4 pb-12 md:p-8">
      {/* CABEÇALHO */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Meus Restaurantes
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Gerencie seus estabelecimentos em um só lugar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadRestaurants()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Atualizar
          </button>

          <Link
            href="/admin/restaurantes/novo"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus size={17} />
            Novo restaurante
          </Link>
        </div>
      </div>

      {/* RESUMO */}
      <PlanRestaurantUsage count={restaurants.length} loading={loading} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Store size={20} />
          </div>

          <p className="text-sm text-muted-foreground">
            Restaurantes cadastrados
          </p>

          <p className="mt-1 text-3xl font-bold">
            {loading ? "..." : restaurants.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CreditCard size={20} />
          </div>

          <p className="text-sm text-muted-foreground">
            Limite de restaurantes
          </p>

          <p className="mt-1 text-sm font-semibold">
            Conforme seu plano contratado
          </p>

          <Link
            href="/admin/assinatura"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            Consultar assinatura
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* LISTAGEM */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-5">
          <h2 className="text-lg font-semibold">
            Seus estabelecimentos
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Selecione um restaurante para gerenciar seu cardápio.
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            Carregando restaurantes...
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadRestaurants()}
              className="mt-4 text-sm font-medium text-primary hover:underline"
            >
              Tentar novamente
            </button>
          </div>
        ) : restaurants.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <Store className="h-10 w-10 text-muted-foreground" />

            <h3 className="font-semibold">
              Nenhum restaurante cadastrado
            </h3>

            <p className="text-sm text-muted-foreground">
              Cadastre seu primeiro estabelecimento.
            </p>

            <Link
              href="/admin/restaurantes/novo"
              className="mt-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Criar restaurante
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {restaurants.map((restaurant) => {
              const selected = selectedId === restaurant.id;
              const active = restaurant.status === "ACTIVE";

              return (
                <div
                  key={restaurant.id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-muted/30 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Store size={23} />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-foreground">
                          {restaurant.name}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            active
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {active ? "Ativo" : "Bloqueado"}
                        </span>

                        {selected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                            <CheckCircle2 size={12} />
                            Selecionado
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {restaurant.address || "Endereço não informado"}
                      </p>

                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        Slug: {restaurant.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:justify-end">                    <button
                      type="button"
                      onClick={() => void handleDelete(restaurant)}
                      disabled={deletingId !== null}
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === restaurant.id ? "Excluindo..." : "Excluir"}
                    </button>

                    <Link
                      href={`/admin/restaurantes/editar/${restaurant.id}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                    >
                      Editar
                    </Link>
                    <Link
                      href={`/cardapio/${restaurant.id}/${restaurant.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                    >
                      <ExternalLink size={15} />
                      Ver cardápio
                    </Link>

                    <button
                      type="button"
                      onClick={() => selectRestaurant(restaurant)}
                      className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                    >
                      {selected ? "Gerenciar" : "Selecionar"}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* INFORMAÇÃO DO PLANO */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">
            Precisa cadastrar outro restaurante?
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            A quantidade permitida depende do plano contratado.
            Se o limite for atingido, a API impedirá o novo cadastro.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/admin/assinatura")}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
        >
          Ver meu plano
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
