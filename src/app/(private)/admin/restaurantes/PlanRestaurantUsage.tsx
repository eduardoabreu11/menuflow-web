"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Store } from "lucide-react";
import { apiFetch } from "@/services/api";

type Subscription = { status?: string; plan_name?: string } | null;
type AvailablePlan = { name: string; max_restaurants: number | null };

export default function PlanRestaurantUsage({
  count,
  loading,
}: {
  count: number;
  loading: boolean;
}) {
  const [limit, setLimit] = useState<number | null>(null);
  const [planName, setPlanName] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [subscriptionResponse, plansResponse] = await Promise.all([
          apiFetch("/billing/my-subscription", { method: "GET" }),
          apiFetch("/billing/available-plans", { method: "GET" }),
        ]);
        if (!subscriptionResponse.ok || !plansResponse.ok) {
          throw new Error("Não foi possível consultar o limite do plano.");
        }
        const subscriptionPayload = (await subscriptionResponse.json()) as {
          subscription?: Subscription;
        };
        const plansPayload = (await plansResponse.json()) as AvailablePlan[];
        if (!active) return;
        const subscription = subscriptionPayload.subscription ?? null;
        const currentName = subscription?.plan_name ?? null;
        const plan = Array.isArray(plansPayload)
          ? plansPayload.find((item) => item.name === currentName)
          : undefined;
        setPlanName(currentName);
        setLimit(
          typeof plan?.max_restaurants === "number" &&
            Number.isFinite(plan.max_restaurants) &&
            plan.max_restaurants >= 0
            ? plan.max_restaurants
            : null,
        );
        setMessage(
          currentName && !plan
            ? "O limite deste plano não está disponível na lista de planos ativos."
            : "",
        );
      } catch {
        if (active) setMessage("Não foi possível consultar o limite do plano.");
      } finally {
        if (active) setChecking(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const hasLimit = limit !== null;
  const remaining = hasLimit ? Math.max(0, limit - count) : null;
  const percent = hasLimit
    ? limit === 0 ? 100 : Math.min(100, (count / limit) * 100)
    : 0;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Store size={20} />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Uso de restaurantes</h2>
            <p className="text-xs text-muted-foreground">
              {planName ?? "Consulte sua assinatura para saber o limite"}
            </p>
          </div>
        </div>
        <span className="text-sm font-semibold text-foreground">
          {loading || checking ? "Carregando..." : hasLimit ? `${count} de ${limit}` : `${count} cadastrados`}
        </span>
      </div>
      {hasLimit && !loading ? (
        <>
          <div
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Restaurantes utilizados"
            aria-valuemin={0}
            aria-valuemax={limit === 0 ? 1 : limit}
            aria-valuenow={Math.min(count, limit === 0 ? 1 : limit)}
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
            <span>{count} {count === 1 ? "restaurante utilizado" : "restaurantes utilizados"}</span>
            <span>{remaining} {remaining === 1 ? "vaga disponível" : "vagas disponíveis"}</span>
          </div>
          {remaining === 0 && (
            <p className="mt-3 text-sm text-amber-700">
              Limite atingido. Consulte a assinatura para conhecer outros planos.
            </p>
          )}
        </>
      ) : (
        !checking && <p className="mt-3 text-xs text-muted-foreground">{message || "Limite indisponível no momento."}</p>
      )}
      <Link
        href="/admin/assinatura"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <CreditCard size={15} /> Ver assinatura
      </Link>
    </section>
  );
}
