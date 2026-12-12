"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, getApiErrorMessage } from "@/services/api";

type Plan = {
  id: string; name: string; description: string | null; monthly_price: string | number;
  benefits: string[]; max_restaurants: number | null;
  max_products: number | null; max_categories: number | null; max_users: number | null;
};
const currency = (amount: string | number) => Number(amount).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
type Subscription = { id: string; status: string; plan_name: string | null; monthly_price: string | number | null; next_billing_date: string | null } | null;
type PendingCheckout = { session_id: string; plan_id: string; amount: string | number; expires_at: string; checkout_url: string } | null;

function openAsaasCheckout(raw: string) {
  const target = new URL(raw);
  if (target.protocol !== "https:" || !["sandbox.asaas.com", "asaas.com", "www.asaas.com"].includes(target.hostname)) {
    throw new Error("Endereço de pagamento inválido");
  }
  window.location.assign(target.toString());
}

export default function CheckoutAssinatura({ restaurantId }: { restaurantId: string }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription>(null);
  const [pending, setPending] = useState<PendingCheckout>(null);
  const [planId, setPlanId] = useState("");
  const selectedPlan = plans.find(p => p.id === planId);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [plansRes, subRes, checkoutRes] = await Promise.all([
        apiFetch("/billing/available-plans", { method: "GET", cache: "no-store" }),
        apiFetch("/billing/my-subscription", { method: "GET", cache: "no-store" }),
        apiFetch("/billing/pending-checkout", { method: "GET", cache: "no-store" }),
      ]);
      if (!plansRes.ok) throw new Error(await getApiErrorMessage(plansRes, "Não foi possível consultar planos"));
      if (!subRes.ok) throw new Error(await getApiErrorMessage(subRes, "Não foi possível consultar assinatura"));
      if (!checkoutRes.ok) throw new Error(await getApiErrorMessage(checkoutRes, "Não foi possível consultar checkout pendente"));
      const available = await plansRes.json() as Plan[];
      const current = await subRes.json() as {subscription: Subscription};
      const checkout = await checkoutRes.json() as {checkout: PendingCheckout};
      setPlans(available);
      setSubscription(current.subscription);
      setPending(checkout.checkout);
      setPlanId((before) => available.some(p => p.id === before) ? before : available[0]?.id ?? "");
    } catch(e) {
      setError(e instanceof Error ? e.message : "Erro ao consultar assinatura");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function startCheckout() {
    if (!planId || !restaurantId || submitting || pending || subscription) return;
    setSubmitting(true); setError("");
    try {
      const response = await apiFetch("/billing/checkout", {
        method: "POST", body: JSON.stringify({ restaurant_id: restaurantId, plan_id: planId }),
      });
      if (!response.ok) throw new Error(await getApiErrorMessage(response, "Não foi possível iniciar pagamento"));
      const data = await response.json() as {checkout_url?: string};
      if (!data.checkout_url) throw new Error("Asaas não retornou link de pagamento");
      openAsaasCheckout(data.checkout_url);
    } catch(e) {
      setError(e instanceof Error ? e.message : "Erro ao iniciar pagamento");
      setSubmitting(false);
    }
  }

  async function cancelCheckout() {
    if (!pending || submitting) return;
    if (!window.confirm("Cancelar o checkout pendente? Você poderá escolher outro plano em seguida.")) return;
    setSubmitting(true); setError("");
    try {
      const response = await apiFetch("/billing/pending-checkout/cancel", {method: "POST"});
      if (!response.ok) throw new Error(await getApiErrorMessage(response, "Não foi possível cancelar checkout no Asaas"));
      await load();
    } catch(e) {
      setError(e instanceof Error ? e.message : "Erro ao cancelar checkout");
    } finally { setSubmitting(false); }
  }

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-label="Contratação da assinatura">
      <h2 className="text-lg font-semibold">Contratar assinatura</h2>
      {loading ? <p className="mt-3 text-sm text-muted-foreground">Consultando assinatura e checkout...</p>
        : subscription ? <div className="mt-3 text-sm"><p>Assinatura cadastrada: <strong>{subscription.plan_name || "Serviu"}</strong> ({subscription.status}).</p><p className="mt-2 text-muted-foreground">Para alterar uma assinatura já contratada, use o suporte. Cancelar checkout é diferente de cancelar assinatura.</p></div>
        : pending ? <div className="mt-4 space-y-3 text-sm">
          <p>Você tem um <strong>checkout aguardando pagamento</strong>. Pode continuar ou cancelá-lo para escolher outro plano.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={submitting} onClick={() => { try {openAsaasCheckout(pending.checkout_url);} catch(e) {setError(e instanceof Error ? e.message : "Link inválido");} }} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">Continuar pagamento</button>
            <button type="button" disabled={submitting} onClick={() => void cancelCheckout()} className="rounded-lg border border-border px-5 py-3 font-semibold disabled:opacity-50">{submitting ? "Cancelando..." : "Cancelar checkout"}</button>
          </div>
        </div> : <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">Escolha um plano mensal e conclua o pagamento no Asaas Sandbox.</p>
          {plans.length === 0 ? <p className="text-sm">Nenhum plano ativo disponível no momento.</p> : <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Escolha seu plano">
              {plans.map(p => (
                <button key={p.id} type="button" role="radio" aria-checked={planId === p.id}
                  onClick={() => setPlanId(p.id)}
                  className={`flex h-full flex-col rounded-xl border p-5 text-left transition hover:border-primary ${planId === p.id ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
                  <span className="font-bold text-lg">{p.name}</span>
                  <span className="mt-2 text-2xl font-bold">{currency(p.monthly_price)}<span className="text-sm font-normal text-muted-foreground">/mês</span></span>
                  {p.description && <span className="mt-2 text-sm text-muted-foreground">{p.description}</span>}
                  <span className="mt-4 text-sm font-semibold">Incluído neste plano</span>
                  {p.benefits?.length ? (
                    <ul className="mt-2 space-y-1 text-sm">
                      {p.benefits.map((item, i) => <li key={i}>✓ {item}</li>)}
                    </ul>
                  ) : <span className="mt-2 text-sm text-muted-foreground">Benefícios não informados pelo administrador.</span>}
                  <span className="mt-4 text-sm font-semibold text-primary">{planId === p.id ? "✓ Selecionado" : "Selecionar plano"}</span>
                </button>
              ))}
            </div>
            {selectedPlan && <p className="text-sm text-muted-foreground">Selecionado: <strong>{selectedPlan.name}</strong> — {currency(selectedPlan.monthly_price)}/mês</p>}
            <button type="button" disabled={!planId || submitting} onClick={() => void startCheckout()} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">{submitting ? "Abrindo checkout..." : "Contratar plano selecionado"}</button>
          </>}
        </div>}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error} <button type="button" className="underline" onClick={() => void load()}>Atualizar</button></p>}
    </section>
  );
}
