"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  AlertCircle,
  CircleCheck,
  Clock3,
  CreditCard,
  Eye,
  Loader2,
  RefreshCw,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";

import PageHeader from "@/components/PageHeader";
import { MasterMetricCard } from "./_components/masterMetricCard";

import {
  getRestaurants,
  type Restaurant,
} from "@/services/restaurantService";

import { getUsers, type User } from "@/services/userService";

import {
  getPayments,
  getSubscriptions,
  type Payment,
  type PaymentStatus,
  type Subscription,
} from "@/services/financeService";

const restaurantStatusLabels: Record<string, string> = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
};

const restaurantStatusStyles: Record<string, string> = {
  ACTIVE: "sv-master-tone-ok",
  BLOCKED: "sv-master-tone-danger",
  INACTIVE: "sv-master-tone-neutral",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR").format(date);
}

function getDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  return date.getTime();
}

function isPastDueDate(date: string) {
  const cleanDate = date.split("T")[0];
  const [year, month, day] = cleanDate.split("-").map(Number);

  if (!year || !month || !day) return false;

  const dueDate = new Date(year, month - 1, day);
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  return dueDate < today;
}

function getEffectivePaymentStatus(payment: Payment): PaymentStatus {
  if (payment.status === "PENDING" && isPastDueDate(payment.due_date)) {
    return "OVERDUE";
  }

  return payment.status;
}

function getCurrentMonthKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function getPaymentMonthKey(payment: Payment) {
  const cleanDate = payment.due_date.split("T")[0];

  if (!cleanDate) return "";

  const [year, month] = cleanDate.split("-");

  if (!year || !month) return "";

  return `${year}-${month}`;
}

export default function MasterPage() {
  const router = useRouter();

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboardData() {
    try {
      setLoading(true);
      setError("");

      const [
        restaurantsData,
        usersData,
        paymentsData,
        subscriptionsData,
      ] = await Promise.all([
        getRestaurants(),
        getUsers(),
        getPayments(),
        getSubscriptions(),
      ]);

      setRestaurants(restaurantsData);
      setUsers(usersData);
      setPayments(paymentsData);
      setSubscriptions(subscriptionsData);
    } catch (err) {
      console.error(err);

      const message =
        err instanceof Error
          ? err.message
          : "Erro ao carregar dashboard master";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      void loadDashboardData();
    });
  }, []);

  function getOwnerById(ownerUserId: string) {
    return users.find((user) => user.id === ownerUserId) ?? null;
  }

  function getOwnerName(ownerUserId: string) {
    const owner = getOwnerById(ownerUserId);

    return owner?.name ?? "Dono não encontrado";
  }

  const metrics = useMemo(() => {
    const activeRestaurants = restaurants.filter(
      (restaurant) => restaurant.status === "ACTIVE",
    ).length;

    const blockedRestaurants = restaurants.filter(
      (restaurant) => restaurant.status === "BLOCKED",
    ).length;

    const inactiveRestaurants = restaurants.filter(
      (restaurant) => restaurant.status === "INACTIVE",
    ).length;

    const activeSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === "ACTIVE",
    ).length;

    const canceledSubscriptions = subscriptions.filter(
      (subscription) => subscription.status === "CANCELED",
    ).length;

    const monthlyRecurringRevenue = subscriptions
      .filter((subscription) => subscription.status === "ACTIVE")
      .reduce((total, subscription) => total + subscription.monthly_price, 0);

    const currentMonthKey = getCurrentMonthKey();

    const currentMonthPayments = payments.filter((payment) => {
      if (payment.status === "CANCELED") return false;

      return getPaymentMonthKey(payment) === currentMonthKey;
    });

    const receivedThisMonth = currentMonthPayments
      .filter((payment) => payment.status === "PAID")
      .reduce((total, payment) => total + payment.amount, 0);

    const expectedThisMonth = currentMonthPayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    const pendingPayments = payments.filter(
      (payment) => getEffectivePaymentStatus(payment) === "PENDING",
    );

    const overduePayments = payments.filter(
      (payment) => getEffectivePaymentStatus(payment) === "OVERDUE",
    );

    const pendingAmount = pendingPayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    const overdueAmount = overduePayments.reduce(
      (total, payment) => total + payment.amount,
      0,
    );

    return {
      totalRestaurants: restaurants.length,
      activeRestaurants,
      blockedRestaurants,
      inactiveRestaurants,
      activeSubscriptions,
      canceledSubscriptions,
      monthlyRecurringRevenue,
      expectedThisMonth,
      receivedThisMonth,
      pendingPaymentsCount: pendingPayments.length,
      overduePaymentsCount: overduePayments.length,
      pendingAmount,
      overdueAmount,
    };
  }, [restaurants, subscriptions, payments]);

  const latestRestaurants = useMemo(() => {
    return [...restaurants]
      .sort((a, b) => getDateTime(b.created_at) - getDateTime(a.created_at))
      .slice(0, 5);
  }, [restaurants]);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Acompanhe restaurantes, assinaturas e cobranças."
        actions={
          <button
          type="button"
          onClick={loadDashboardData}
          disabled={loading}
          className="sv-action sv-action-outline"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <RefreshCw size={16} />
          )}
          Atualizar
        </button>
        }
      />

      {error && (
        <div role="alert" className="sv-notice-danger flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <strong>Erro ao carregar dashboard.</strong>

            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="mb-6 flex items-center gap-2 sv-surface p-4 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          Carregando dados reais da plataforma...
        </div>
      )}

      <div className="sv-master-metrics grid gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-4">
        <MasterMetricCard
          title="Total de restaurantes"
          value={String(metrics.totalRestaurants)}
          description={`${metrics.activeRestaurants} ${metrics.activeRestaurants === 1 ? "ativo" : "ativos"}, ${metrics.blockedRestaurants} ${metrics.blockedRestaurants === 1 ? "bloqueado" : "bloqueados"}`}
          icon={<Store size={24} />}
        />

        <MasterMetricCard
          title="Assinaturas ativas"
          value={String(metrics.activeSubscriptions)}
          description={`${metrics.canceledSubscriptions} ${metrics.canceledSubscriptions === 1 ? "cancelada" : "canceladas"}`}
          icon={<CreditCard size={24} />}
        />

        <MasterMetricCard
          title="Receita recorrente mensal"
          value={formatCurrency(metrics.monthlyRecurringRevenue)}
          description="Assinaturas ativas"
          icon={<Wallet size={24} />}
        />

        <MasterMetricCard
          title="Pendências"
          value={String(
            metrics.pendingPaymentsCount + metrics.overduePaymentsCount,
          )}
          description={`${metrics.overduePaymentsCount} ${metrics.overduePaymentsCount === 1 ? "fatura atrasada" : "faturas atrasadas"}`}
          icon={<Clock3 size={24} />}
        />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="sv-surface">
          <div className="border-b border-border p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="sv-section-title">
                  Últimos restaurantes
                </h2>

                <p className="text-sm text-muted-foreground">
                  Restaurantes cadastrados mais recentemente.
                </p>
              </div>

              <button
                type="button"
                onClick={() => router.push("/master/restaurantes")}
                className="sv-action sv-action-outline"
              >
                Ver todos
              </button>
            </div>
          </div>

          <div className="sv-master-table-scroll" role="region" aria-label="Últimos restaurantes" tabIndex={0}>
            <table role="table" className="sv-records w-full text-left text-sm" data-columns="5">
              <thead role="rowgroup" className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr role="row">
                  <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Restaurante</th>
                  <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Dono</th>
                  <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Status</th>
                  <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Criado em</th>
                  <th role="columnheader" scope="col" className="px-5 py-4 font-medium">Ação</th>
                </tr>
              </thead>

              <tbody role="rowgroup" className="divide-y divide-border">
                {latestRestaurants.map((restaurant) => (
                  <tr role="row" key={restaurant.id} className="hover:bg-muted/30">
                    <td role="cell" data-label="Restaurante" className="px-5 py-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {restaurant.name}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          /{restaurant.slug}
                        </p>
                      </div>
                    </td>

                    <td role="cell" data-label="Dono" className="px-5 py-4 text-muted-foreground">
                      {getOwnerName(restaurant.owner_user_id)}
                    </td>

                    <td role="cell" data-label="Status" className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          restaurantStatusStyles[restaurant.status] ??
                          "sv-master-tone-neutral"
                        }`}
                      >
                        {restaurantStatusLabels[restaurant.status] ??
                          restaurant.status}
                      </span>
                    </td>

                    <td role="cell" data-label="Criado em" className="px-5 py-4 text-muted-foreground">
                      {formatDate(restaurant.created_at)}
                    </td>

                    <td role="cell" data-label="Ação" data-actions className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/master/restaurantes/${restaurant.id}`)
                        }
                        className="sv-action sv-action-outline"
                      >
                        <Eye size={14} />
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}

                {!loading && latestRestaurants.length === 0 && (
                  <tr role="row">
                    <td role="cell"
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-muted-foreground"
                    >
                      Nenhum restaurante cadastrado ainda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="sv-surface sv-card">
          <div className="mb-5">
            <h2 className="sv-section-title">
              Resumo rápido
            </h2>

            <p className="text-sm text-muted-foreground">
              Situação operacional e financeira da plataforma.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Restaurantes ativos
                </p>

                <p className="text-xs text-muted-foreground">
                  Operando normalmente
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <CircleCheck size={18} />
                {metrics.activeRestaurants}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Restaurantes bloqueados
                </p>

                <p className="text-xs text-muted-foreground">
                  Exigem atenção do master
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm font-semibold text-sv-danger-text">
                <XCircle size={18} />
                {metrics.blockedRestaurants}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Recebido no mês
                </p>

                <p className="text-xs text-muted-foreground">
                  Faturas pagas no mês atual
                </p>
              </div>

              <span className="text-sm font-semibold text-foreground">
                {formatCurrency(metrics.receivedThisMonth)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Previsto no mês
                </p>

                <p className="text-xs text-muted-foreground">
                  Soma das faturas do mês atual
                </p>
              </div>

              <span className="text-sm font-semibold text-foreground">
                {formatCurrency(metrics.expectedThisMonth)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Valor pendente
                </p>

                <p className="text-xs text-muted-foreground">
                  Faturas pendentes ainda não vencidas
                </p>
              </div>

              <span className="text-sm font-semibold text-foreground">
                {formatCurrency(metrics.pendingAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-background p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Valor atrasado
                </p>

                <p className="text-xs text-muted-foreground">
                  Faturas vencidas e não pagas
                </p>
              </div>

              <span className="text-sm font-semibold text-sv-danger-text">
                {formatCurrency(metrics.overdueAmount)}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => router.push("/master/financeiro")}
              className="sv-action"
            >
              Abrir financeiro
            </button>

            <button
              type="button"
              onClick={() => router.push("/master/restaurantes")}
              className="sv-action sv-action-outline"
            >
              Gerenciar restaurantes
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
