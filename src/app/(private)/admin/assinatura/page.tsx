"use client";
import HistoricoFinanceiro from "./HistoricoFinanceiro";


import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  AlertCircle,
  Calendar,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Receipt,
  ShieldCheck,
} from "lucide-react";

import AdminSidebar from "../_components/adminSidebar";
import CheckoutAssinatura from "./CheckoutAssinatura";
import { apiFetch } from "@/services/api";

import { Button } from "@/components/ui/button";

import {
  getSelectedRestaurant,
  type Restaurant,
} from "@/services/restaurantService";

type OwnerSubscription = {
  id: string;
  status: string;
  plan_name: string | null;
  monthly_price: string | number | null;
  next_billing_date: string | null;
};

function getPlanStatusInfo(subscription: OwnerSubscription | null, error: boolean) {
  if (error) return {
    label: "Não foi possível consultar", description: "Tente atualizar a página para consultar sua assinatura.",
    badgeClass: "bg-orange-100 text-orange-700", cardClass: "border-orange-500/20 bg-orange-500/10",
  };
  if (!subscription) return {
    label: "Aguardando contratação", description: "Escolha um plano e confirme o pagamento para liberar as funcionalidades.",
    badgeClass: "bg-orange-100 text-orange-700", cardClass: "border-orange-500/20 bg-orange-500/10",
  };
  if (subscription.status === "ACTIVE") return {
    label: "Ativo", description: "Sua assinatura está ativa. O acesso às funcionalidades também respeita eventuais bloqueios financeiros ou administrativos.",
    badgeClass: "bg-emerald-100 text-emerald-700", cardClass: "border-emerald-500/20 bg-emerald-500/10",
  };
  return {
    label: subscription.status === "PAUSED" ? "Suspenso" : subscription.status === "OVERDUE" ? "Em atraso" : subscription.status,
    description: "Consulte a situação financeira e regularize sua assinatura, se necessário.",
    badgeClass: "bg-red-100 text-red-700", cardClass: "border-red-500/20 bg-red-500/10",
  };
}
export default function AssinaturaPage() {
  const router = useRouter();
  const [financeSummary, setFinanceSummary] = useState<{ total: number; paid: number; pending: number } | null>(null);

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [subscription, setSubscription] = useState<OwnerSubscription | null>(null);
  const [subscriptionError, setSubscriptionError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSubscription() {
      try {
        const response = await apiFetch("/billing/my-subscription", { method: "GET", cache: "no-store" });
        if (!response.ok) throw new Error("Consulta da assinatura falhou");
        const data = await response.json() as { subscription: OwnerSubscription | null };
        if (!cancelled) { setSubscription(data.subscription ?? null); setSubscriptionError(false); }
      } catch {
        if (!cancelled) setSubscriptionError(true);
      }
    }
    void loadSubscription();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
  const selectedRestaurant = getSelectedRestaurant();

  if (!selectedRestaurant) {
    router.push("/admin/restaurantes/selecionar");
    return;
  }

  queueMicrotask(() => {
    setRestaurant(selectedRestaurant);
  });
}, [router]);

  const statusInfo = useMemo(() => {
    return getPlanStatusInfo(subscription, subscriptionError);
  }, [subscription, subscriptionError]);

  const cardapioLink = useMemo(() => {
    if (!restaurant) return "";

    if (typeof window === "undefined") {
      return `/cardapio/${restaurant.id}/${restaurant.slug}`;
    }

    return `${window.location.origin}/cardapio/${restaurant.id}/${restaurant.slug}`;
  }, [subscription, subscriptionError]);

  function handleOpenCardapio() {
    if (!cardapioLink) return;

    window.open(cardapioLink, "_blank");
  }

  function handleWhatsAppSupport() {
    const message = encodeURIComponent(
      `Olá, preciso de ajuda com a assinatura do restaurante ${restaurant?.name ?? ""}.`,
    );

    window.open(`https://wa.me/?text=${message}`, "_blank");
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <AdminSidebar />

        <main className="min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Assinatura
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Carregando restaurante...
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AdminSidebar />

      <main className="min-w-0 min-h-screen px-4 pb-8 pt-20 sm:px-6 lg:ml-64 lg:px-8 lg:pt-8">
        <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Assinatura
          </h1>

          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Veja o status do seu acesso ao Serviu e as informações do seu plano.
          </p>
        </div>

        {restaurant.status === "BLOCKED" && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700 sm:mb-6 sm:p-5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <div>
              <strong>Restaurante bloqueado.</strong>

              <p className="mt-1">
                O cardápio pode ficar limitado até a regularização da
                assinatura. Entre em contato com o suporte para resolver.
              </p>
            </div>
          </div>
        )}

        <CheckoutAssinatura restaurantId={restaurant.id} />

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CreditCard size={20} />
            </div>

            <p className="text-sm text-muted-foreground">Plano atual</p>

            <h3 className="mt-2 text-xl font-bold text-foreground">
              {subscription?.plan_name ?? "Nenhum plano contratado"}
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {subscription ? `Mensalidade: ${subscription.monthly_price == null ? "não informada" : Number(subscription.monthly_price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` : "Contrate um plano para liberar as funcionalidades."}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck size={20} />
            </div>

            <p className="text-sm text-muted-foreground">Situação do plano</p>

            <h3 className="mt-2">
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${statusInfo.badgeClass}`}
              >
                {statusInfo.label}
              </span>
            </h3>

            <p className="mt-3 text-sm text-muted-foreground">
              {statusInfo.description}
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Calendar size={20} />
            </div>

            <p className="text-sm text-muted-foreground">Cobranças</p>

            <h3 className="mt-2 text-lg font-semibold text-foreground">
              Gerenciadas pelo Serviu
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              Vencimentos e pagamentos são acompanhados pela plataforma.
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Receipt size={20} />
            </div>

            <p className="text-sm text-muted-foreground">Histórico</p>

            <h3 className="mt-2 text-lg font-semibold text-foreground">
              {financeSummary ? `${financeSummary.total} cobrança(s)` : "Aguardando dados"}
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {financeSummary ? `${financeSummary.paid} paga(s) · ${financeSummary.pending} pendente(s) ou vencida(s)` : "Consulte os pagamentos no histórico abaixo."}
            </p>
          </div>
        </div>

        <div className={`mt-6 rounded-2xl border p-4 sm:mt-8 sm:p-6 ${statusInfo.cardClass}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h2 className="break-words text-lg font-semibold text-foreground">
                Restaurante: {restaurant.name}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                O acesso ao cardápio depende do status financeiro e operacional
                do restaurante.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
              <Button
                type="button"
                variant="outline"
                onClick={handleOpenCardapio}
                className="w-full border-border bg-card text-foreground hover:bg-accent lg:w-auto"
              >
                <ExternalLink size={16} />
                Abrir cardápio
              </Button>

              <Button
                type="button"
                onClick={handleWhatsAppSupport}
                className="w-full bg-primary text-primary-foreground hover:opacity-90 lg:w-auto"
              >
                <MessageCircle size={16} />
                Falar com suporte
              </Button>
            </div>
          </div>
        </div>

                <HistoricoFinanceiro onSummaryChange={setFinanceSummary} />

        <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:mt-8 sm:p-6">
          <h2 className="mb-2 text-lg font-semibold text-foreground">
            Gerenciar assinatura
          </h2>

          <p className="mb-5 text-sm text-muted-foreground">
            Para alterar plano, forma de pagamento, regularizar acesso ou
            cancelar assinatura, fale com o suporte.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-center">
            <Button
              type="button"
              onClick={handleWhatsAppSupport}
              className="w-full bg-primary text-primary-foreground hover:opacity-90"
            >
              <MessageCircle size={16} />
              Falar com suporte
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/admin/link")}
              className="w-full border-border bg-background text-foreground hover:bg-accent"
            >
              <ExternalLink size={16} />
              Ver Link & QR Code
            </Button>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
}