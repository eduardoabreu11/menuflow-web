"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronRight, Loader2, Plus } from "lucide-react";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

import {
  getMyRestaurants,
  saveSelectedRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

type FeedbackType = "success" | "error" | "warning" | "info" | "danger";

type FeedbackState = {
  open: boolean;
  type: FeedbackType;
  title: string;
  description: string;
};

const INITIAL_FEEDBACK: FeedbackState = {
  open: false,
  type: "info",
  title: "",
  description: "",
};

export default function SelectRestaurantPage() {
  const router = useRouter();

  const {
    loading: authLoading,
    isAuthenticated,
  } = useAuth();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] =
    useState<FeedbackState>(INITIAL_FEEDBACK);

  const sessionExpired =
    !authLoading && !isAuthenticated;

  function showFeedback(
    type: FeedbackType,
    title: string,
    description: string,
  ) {
    setFeedback({
      open: true,
      type,
      title,
      description,
    });
  }

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      return;
    }

    let isMounted = true;

    async function loadRestaurants() {
      try {
        const data = await getMyRestaurants();

        if (!isMounted) return;

        if (data.length === 0) {
          router.replace("/admin/restaurantes/novo");
          return;
        }

        setRestaurants(data);
      } catch (error) {
        console.error(error);

        if (!isMounted) return;

        const message =
          error instanceof Error
            ? error.message
            : "Não foi possível carregar seus restaurantes.";

        showFeedback(
          "error",
          "Não foi possível carregar",
          message,
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadRestaurants();

    return () => {
      isMounted = false;
    };
  }, [authLoading, isAuthenticated, router]);

  function handleSelectRestaurant(restaurant: Restaurant) {
    saveSelectedRestaurant(restaurant);
    router.push("/admin");
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          Verificando sua sessão...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 sm:px-6">
      <section className="mx-auto w-full max-w-4xl">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <Building2 className="h-6 w-6" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Escolha um restaurante
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
              Selecione qual restaurante deseja gerenciar agora.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => router.push("/admin/restaurantes/novo")}
            className="h-11 rounded-xl px-5"
          >
            <Plus className="h-4 w-4" />
            Inserir restaurante
          </Button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
          {loading && !sessionExpired ? (
            <div className="flex min-h-40 items-center justify-center">
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                Carregando restaurantes...
              </div>
            </div>
          ) : restaurants.length === 0 && !sessionExpired ? (
            <div className="flex min-h-40 items-center justify-center text-center">
              <div>
                <p className="font-medium text-foreground">
                  Nenhum restaurante encontrado.
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Cadastre seu primeiro restaurante para começar.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              {restaurants.map((restaurant) => (
                <button
                  key={restaurant.id}
                  type="button"
                  onClick={() => handleSelectRestaurant(restaurant)}
                  className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-left transition hover:border-primary/40 hover:bg-brand-soft/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-lg font-semibold text-foreground">
                        {restaurant.name}
                      </h2>

                      <span
                        className={
                          restaurant.status === "ACTIVE"
                            ? "rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-soft-foreground"
                            : "rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"
                        }
                      >
                        {restaurant.status === "ACTIVE"
                          ? "Ativo"
                          : "Bloqueado"}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {restaurant.address || "Sem endereço cadastrado"}
                    </p>

                    <p className="mt-1 truncate text-xs font-medium text-primary">
                      /cardapio/{restaurant.id}/{restaurant.slug}
                    </p>
                  </div>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <ChevronRight className="h-5 w-5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={sessionExpired}
        onOpenChange={(open) => {
          if (!open) {
            router.replace("/admin/login");
          }
        }}
        type="warning"
        title="Sessão encerrada"
        description="Sua sessão expirou ou não foi carregada. Entre novamente para continuar."
        closeText="Entrar novamente"
      />

      <ConfirmDialog
        open={feedback.open}
        onOpenChange={(open) =>
          setFeedback((current) => ({
            ...current,
            open,
          }))
        }
        type={feedback.type}
        title={feedback.title}
        description={feedback.description}
        closeText="Entendi"
      />
    </main>
  );
}