"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import {
  ArrowRight, CheckCircle2, Ellipsis, ExternalLink, Loader2, MapPin,
  Pencil, Plus, RefreshCw, Store, Trash2,
} from "lucide-react";

import { LoadingState } from "@/components/LoadingState";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/context/FeedbackContext";
import {
  clearSelectedRestaurant, deleteRestaurant, getMyRestaurants,
  getSelectedRestaurant, saveSelectedRestaurant, type Restaurant,
} from "@/services/restaurantService";
import AdminSidebar from "../_components/adminSidebar";
import PageHeader from "@/components/PageHeader";
import PlanRestaurantUsage from "./PlanRestaurantUsage";

const statusLabels = { ACTIVE: "Ativo", BLOCKED: "Bloqueado", INACTIVE: "Inativo" };

type RestaurantRowProps = {
  restaurant: Restaurant;
  selected: boolean;
  busy: boolean;
  deleting: boolean;
  onManage: (restaurant: Restaurant) => void;
  onDelete: (restaurant: Restaurant) => Promise<void>;
};

function RestaurantRow({ restaurant, selected, busy, deleting, onManage, onDelete }: RestaurantRowProps) {
  const { name, address, id, slug, status } = restaurant;
  return (
    <li className={`sv-surface relative flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between xl:pr-20 ${
      selected ? "border-primary/50" : "border-border"
    }`}>
      <div className="flex min-w-0 items-start gap-3 pr-11 xl:pr-0">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
          selected ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
        }`}>
          <Store size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <h2 className="break-words text-base font-semibold leading-snug [overflow-wrap:anywhere]">{name}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className={`rounded-full px-2.5 py-1 ${
              status === "ACTIVE" ? "bg-accent text-accent-foreground" :
              status === "BLOCKED" ? "bg-red-100 text-sv-danger-text" : "bg-muted text-muted-foreground"
            }`}>{statusLabels[status] ?? "Indisponível"}</span>
            {selected && (
              <span className="inline-flex items-center gap-1 text-foreground">
                <CheckCircle2 size={14} className="text-primary" aria-hidden="true" /> Selecionado
              </span>
            )}
          </div>
          {address?.trim() && (
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground [overflow-wrap:anywhere]">
              <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> {address}
            </p>
          )}
        </div>
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 sm:flex sm:flex-wrap xl:shrink-0">
        <Button asChild variant="outline" className="px-2 sm:px-3">
          <Link href={`/admin/restaurantes/editar/${id}`} aria-label={`Editar ${name}`}>
            <Pencil aria-hidden="true" /> Editar
          </Link>
        </Button>
        <Button asChild variant="outline" className="px-2 sm:px-3">
          <Link href={`/cardapio/${id}/${slug}`} target="_blank" rel="noopener noreferrer"
            aria-label={`Ver cardápio de ${name} em nova aba`}>
            <ExternalLink aria-hidden="true" /> Ver cardápio
          </Link>
        </Button>
        <Button type="button" disabled={busy} onClick={() => onManage(restaurant)}
          className="col-span-2">
          {selected ? "Gerenciar" : "Selecionar"} <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <Button type="button" variant="ghost" size="icon" disabled={busy}
            className="absolute right-3 top-3 size-10 sm:right-4 sm:top-4 xl:top-1/2 xl:-translate-y-1/2"
            aria-label={deleting ? `Excluindo ${name}` : `Mais ações para ${name}`}>
            {deleting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Ellipsis aria-hidden="true" />}
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={6}
            className="z-[70] rounded-xl border border-border bg-card p-1 shadow-lg">
            <DropdownMenu.Item onSelect={() => void onDelete(restaurant)}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive outline-none data-[highlighted]:bg-sv-danger-soft">
              <Trash2 size={16} aria-hidden="true" /> Excluir restaurante
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </li>
  );
}

export default function MeusRestaurantesPage() {
  const { confirmAction, error: showError } = useFeedback();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const request = useRef(0);

  const loadRestaurants = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    setError("");
    try {
      const data = await getMyRestaurants();
      if (current !== request.current) return;
      setRestaurants(data);
      setSelectedId(getSelectedRestaurant()?.id ?? null);
    } catch (err) {
      if (current === request.current) {
        setError(err instanceof Error && err.message ? err.message : "Não foi possível carregar seus restaurantes.");
      }
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRestaurants();
    return () => { request.current++; };
  }, [loadRestaurants]);

  async function handleDelete(restaurant: Restaurant) {
    if (loading || deletingId) return;
    const confirmed = await confirmAction({
      title: "Excluir restaurante?",
      description: `"${restaurant.name}" será arquivado e deixará de ocupar uma vaga do plano. Isso não cancela sua assinatura.`,
      confirmText: "Excluir restaurante",
      type: "danger",
    });
    if (!confirmed) return;
    setDeletingId(restaurant.id);
    try {
      await deleteRestaurant(restaurant.id);
      const updated = restaurants.filter((item) => item.id !== restaurant.id);
      setRestaurants(updated);
      if (getSelectedRestaurant()?.id === restaurant.id) {
        if (updated.length) saveSelectedRestaurant(updated[0]);
        else clearSelectedRestaurant();
        setSelectedId(updated[0]?.id ?? null);
      }
    } catch (err) {
      showError("Não foi possível excluir o restaurante", err instanceof Error ? err.message : "Tente novamente.");
    } finally {
      setDeletingId(null);
    }
  }

  function selectRestaurant(restaurant: Restaurant) {
    saveSelectedRestaurant(restaurant);
    window.location.assign("/admin");
  }

  const busy = loading || deletingId !== null;
  return (
    <div className="sv-panel">
      <AdminSidebar key={selectedId ?? "none"} />
      <main className="sv-page">
        <div className="sv-content">
          <PageHeader
            title="Meus Restaurantes"
            actions={
              <>
                <Button type="button" variant="outline" disabled={busy}
                onClick={() => void loadRestaurants()} className="px-2 sm:px-3">
                <RefreshCw className={loading ? "animate-spin" : ""} aria-hidden="true" /> Atualizar
              </Button>
              <Button asChild className="px-2 sm:px-3">
                <Link href="/admin/restaurantes/novo"><Plus aria-hidden="true" /> Novo restaurante</Link>
              </Button>
              </>
            }
          />
          {loading ? (
            <LoadingState title="Carregando restaurantes..." />
          ) : error ? (
            <div className="sv-surface space-y-3 p-6 text-center">
              <p role="alert" className="text-sm text-sv-danger-text">{error}</p>
              <Button type="button" variant="outline" onClick={() => void loadRestaurants()}>Tentar novamente</Button>
            </div>
          ) : restaurants.length === 0 ? (
            <div className="sv-surface p-8 text-center">
              <Store className="mx-auto mb-3 size-9 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">Você ainda não tem restaurantes cadastrados.</p>
            </div>
          ) : (
            <ul className="mb-6 space-y-3" aria-label="Restaurantes cadastrados">
              {restaurants.map((restaurant) => (
                <RestaurantRow key={restaurant.id} restaurant={restaurant}
                  selected={selectedId === restaurant.id} busy={busy} deleting={deletingId === restaurant.id}
                  onManage={selectRestaurant} onDelete={handleDelete} />
              ))}
            </ul>
          )}
          {deletingId && <p role="status" className="text-sm text-muted-foreground">Excluindo restaurante...</p>}
          <div hidden={loading || !!error}>
            <PlanRestaurantUsage count={restaurants.length} loading={loading} />
          </div>
        </div>
      </main>
    </div>
  );
}
