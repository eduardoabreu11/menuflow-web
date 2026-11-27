"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2 } from "lucide-react";

import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAuth } from "@/context/AuthContext";

import {
  createRestaurant,
  saveSelectedRestaurant,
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

export default function NewRestaurantPage() {
  const router = useRouter();

  const {
    user,
    loading: authLoading,
  } = useAuth();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const [feedback, setFeedback] =
    useState<FeedbackState>(INITIAL_FEEDBACK);

  const sessionExpired =
    !authLoading && !user;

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

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    try {
      if (authLoading || !user) {
        return;
      }

      if (!name.trim()) {
        showFeedback(
          "warning",
          "Nome obrigatório",
          "Informe o nome do restaurante.",
        );
        return;
      }

      if (!slug.trim()) {
        showFeedback(
          "warning",
          "Endereço do cardápio obrigatório",
          "Informe o endereço que será usado no link do cardápio.",
        );
        return;
      }

      setLoading(true);

      const restaurant = await createRestaurant({
        owner_user_id: user.id,
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim() || undefined,
      });

      saveSelectedRestaurant(restaurant);
      router.push("/admin");
    } catch (error) {
      console.error(error);

      showFeedback(
        "error",
        "Não foi possível criar",
        error instanceof Error
          ? error.message
          : "Erro ao criar restaurante.",
      );
    } finally {
      setLoading(false);
    }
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
      <section className="mx-auto w-full max-w-2xl">
        <div className="mb-8">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Criar restaurante
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            Cadastre seu restaurante para começar a montar seu cardápio digital.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
        >
          <div>
            <Label htmlFor="restaurant-name">
              Nome do restaurante *
            </Label>

            <Input
              id="restaurant-name"
              value={name}
              onChange={(event) => {
                const value = event.target.value;

                setName(value);
                setSlug(generateSlug(value));
              }}
              placeholder="Ex: Pizzaria do João"
              disabled={loading}
              className="mt-2 h-11 rounded-xl"
            />
          </div>

          <div>
            <Label htmlFor="restaurant-slug">
              Endereço do cardápio *
            </Label>

            <Input
              id="restaurant-slug"
              value={slug}
              onChange={(event) =>
                setSlug(generateSlug(event.target.value))
              }
              placeholder="pizzaria-do-joao"
              disabled={loading}
              className="mt-2 h-11 rounded-xl"
            />

            <p className="mt-2 text-xs text-muted-foreground">
              Seu cardápio ficará em:
            </p>

            <p className="mt-1 text-sm font-semibold text-primary">
              Link exclusivo por ID disponível após criar o restaurante (slug: {slug || "seu-restaurante"})
            </p>
          </div>

          <div>
            <Label htmlFor="restaurant-description">
              Descrição
            </Label>

            <textarea
              id="restaurant-description"
              rows={4}
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Conte um pouco sobre seu restaurante..."
              disabled={loading}
              className="mt-2 w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
              className="h-11 rounded-xl px-5"
            >
              Voltar
            </Button>

            <Button
              type="submit"
              disabled={loading || sessionExpired}
              className="h-11 rounded-xl px-5"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                "Criar restaurante"
              )}
            </Button>
          </div>
        </form>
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