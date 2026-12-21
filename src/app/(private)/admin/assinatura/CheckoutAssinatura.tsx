"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import AlterarPagamento from "./AlterarPagamento";
import { apiFetch, getApiErrorMessage } from "@/services/api";

type Plan = {
  id: string; name: string; description: string | null; monthly_price: string | number;
  benefits: string[]; max_restaurants: number | null;
  max_products: number | null; max_categories: number | null; max_users: number | null;
};
const currency = (amount: string | number) => Number(amount).toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
export type Subscription = { id: string; status: string; plan_name: string | null; monthly_price: string | number | null; next_billing_date: string | null } | null;
type PendingCheckout = { session_id: string; plan_id: string; amount: string | number; expires_at: string; checkout_url: string } | null;

type PixAvailability = { enabled: boolean; is_pix: boolean; has_current_payment: boolean };
type PixPayment = {payment_id:string; subscription_id:string; amount:string|number; due_date:string; status:string; can_cancel?:boolean; qr_code:{encoded_image:string;payload:string;expiration_date:string|null}|null};
const unavailable: PixAvailability = {enabled:false,is_pix:false,has_current_payment:false};
const formatDue = (date:string) => date.slice(0,10).split("-").reverse().join("/");

function openAsaasCheckout(raw: string) {
  const target = new URL(raw);
  if (target.protocol !== "https:" || !["sandbox.asaas.com", "asaas.com", "www.asaas.com"].includes(target.hostname)) {
    throw new Error("Endereço de pagamento inválido");
  }
  window.location.assign(target.toString());
}

export default function CheckoutAssinatura({ restaurantId, onSubscriptionChange }: { restaurantId: string; onSubscriptionChange?: (subscription: Subscription, failed: boolean) => void }) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription>(null);
  const [pending, setPending] = useState<PendingCheckout>(null);
  const [planId, setPlanId] = useState("");
  const selectedPlan = plans.find(p => p.id === planId);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [method, setMethod] = useState<""|"CARD"|"PIX">("");
  const [availability, setAvailability] = useState<PixAvailability>(unavailable);
  const [pix, setPix] = useState<PixPayment|null>(null);
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const busy = useRef(false);
  const [checking, setChecking] = useState(false);
  const [paymentPanelEnabled, setPaymentPanelEnabled] = useState(false);
  const [invoiceSwitch, setInvoiceSwitch] = useState(false);

  const load = useCallback(async (silent = false, afterMutation = false) => {
    if (busy.current && !afterMutation) return;
    busy.current = true;
    if (!silent) setLoading(true);
    setChecking(true); setError(""); setCopied(false);
    // Discard stale payment data before refreshing. Never reuse a QR from an earlier response.
    setPix(null); setLoaded(false);
    let baseLoaded = false;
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
      setPlans(available); setSubscription(current.subscription); setPending(checkout.checkout);
      onSubscriptionChange?.(current.subscription, false);
      baseLoaded = true;
      setPlanId(before => available.some(p => p.id === before) ? before : "");
      // Older production APIs have no availability endpoint. Card remains unchanged there.
      const response = await apiFetch("/billing/pix/availability", {method:"GET",cache:"no-store"});
      let next = unavailable;
      if (response.ok) {
        const data = await response.json() as Partial<PixAvailability>;
        next = {enabled:data.enabled===true,is_pix:data.is_pix===true,has_current_payment:data.has_current_payment===true};
      } else if (response.status !== 404 && response.status !== 403) {
        setError("PIX temporariamente indisponível. O checkout de cartão continua disponível quando elegível.");
      }
      setAvailability(next);
      if (!next.enabled) setMethod(before => before === "PIX" ? "" : before);
      setLoaded(true);
      if (next.enabled && next.is_pix && next.has_current_payment && !checkout.checkout) {
        const p = await apiFetch("/billing/pix/current", {method:"GET",cache:"no-store"});
        if (!p.ok) throw new Error(await getApiErrorMessage(p,"Não foi possível consultar a cobrança PIX"));
        const result = await p.json() as {payment:PixPayment};
        if (result.payment.subscription_id !== current.subscription?.id) throw new Error("Assinatura atualizada. Consulte novamente.");
        setPix(result.payment);
      }
    } catch(e) {
      setError(e instanceof Error ? e.message : "Erro ao consultar assinatura");
      // Keep checkout actions disabled if account state could not be verified.
      setLoaded(false);
      if (!baseLoaded) onSubscriptionChange?.(null,true);
    } finally { setLoading(false); setChecking(false); busy.current=false; }
  }, [onSubscriptionChange]);

  useEffect(() => { void load(); }, [load]);
  // Only GETs are repeated. No automatic POST or client-side access release.
  const shouldPoll = availability.enabled && availability.is_pix && (subscription?.status === "PENDING" || pix?.status === "AWAITING_CONFIRMATION" || pix?.status === "PAID" || pix?.status === "PENDING" || pix?.status === "OVERDUE");
  useEffect(() => {
    if (!shouldPoll) return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(true); }, 20000);
    return () => window.clearInterval(timer);
  }, [shouldPoll,load]);

  async function startPix() {
    if (method !== "PIX" || !loaded || busy.current || !availability.enabled || !planId || !restaurantId || pending || subscription) return;
    busy.current=true; setSubmitting(true); setError(""); setLoaded(false);
    let failure="";
    try {
      const response = await apiFetch("/billing/pix/checkout", {method:"POST",body:JSON.stringify({restaurant_id:restaurantId,plan_id:planId})});
      if (!response.ok) throw new Error(await getApiErrorMessage(response,"Não foi possível iniciar PIX"));
      // The subsequent authoritative GET restores the current charge, including on refresh.
      await response.json();
    } catch(e) { failure=e instanceof Error ? e.message : "Falha ao iniciar PIX"; }
    finally {
      await load(false,true);
      if (failure) setError(failure + ". Confira a situação antes de iniciar outro pagamento.");
      setSubmitting(false); busy.current=false;
    }
  }

  async function copyPix() {
    if (!pix?.qr_code?.payload) return;
    try { await navigator.clipboard.writeText(pix.qr_code.payload); setCopied(true); }
    catch { setError("Não foi possível copiar automaticamente. Selecione o código abaixo e copie manualmente."); }
  }

  async function startCheckout() {
    if (method !== "CARD" || !loaded || busy.current || !planId || !restaurantId || submitting || pending || subscription) return;
    busy.current=true;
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
      const message = e instanceof Error ? e.message : "Erro ao iniciar pagamento";
      setSubmitting(false); busy.current=false;
      await load();
      setError(message);
    }
  }

  async function cancelCheckout() {
    if (!loaded || busy.current || !pending || submitting) return;
    if (!window.confirm("Cancelar o checkout pendente? Você poderá escolher outro plano em seguida.")) return;
    busy.current=true; setSubmitting(true); setError("");
    try {
      const response = await apiFetch("/billing/pending-checkout/cancel", {method: "POST"});
      if (!response.ok) throw new Error(await getApiErrorMessage(response, "Não foi possível cancelar checkout no Asaas"));
      setPlanId(""); setMethod("");
      await load(false,true);
    } catch(e) {
      setError(e instanceof Error ? e.message : "Erro ao cancelar checkout");
    } finally { setSubmitting(false); busy.current=false; }
  }

  async function cancelPixCheckout() {
    if (!loaded || busy.current || submitting || subscription?.status !== "PENDING" || !pix?.can_cancel) return;
    if (!window.confirm("Cancelar esta contratação PIX? A cobrança será cancelada e você poderá escolher um novo plano ou meio de pagamento.")) return;
    const paymentId=pix.payment_id;
    busy.current=true; setSubmitting(true); setError(""); setLoaded(false); setPix(null);
    let failure="";
    try {
      const response=await apiFetch("/billing/pix/cancel", {method:"POST",body:JSON.stringify({payment_id:paymentId})});
      if(!response.ok) throw new Error(await getApiErrorMessage(response,"Não foi possível cancelar o PIX"));
      const result=await response.json() as {status?:string;payment_id?:string};
      if(result.status!=="CANCELED" || result.payment_id!==paymentId) throw new Error("Cancelamento ainda não confirmado");
      setPlanId(""); setMethod("");
    } catch(e) {
      failure=e instanceof Error ? e.message : "Falha ao cancelar o PIX";
    } finally {
      await load(false,true);
      if(failure) setError(failure + ". Confira a situação antes de iniciar outro pagamento.");
      setSubmitting(false); busy.current=false;
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6" aria-label="Contratação da assinatura">
      <h2 className="text-lg font-semibold">{subscription ? "Sua assinatura" : "Contratar assinatura"}</h2>
      {loading ? <p className="mt-3 text-sm text-muted-foreground">Consultando assinatura e checkout...</p>
         : !loaded && !subscription && !pending ? <p className="mt-3 text-sm text-muted-foreground">Atualize para conferir sua situação antes de contratar.</p>
        : subscription ? <div className="mt-3 space-y-3 text-sm">
          <p>Assinatura cadastrada: <strong>{subscription.plan_name || "Serviu"}</strong> ({subscription.status}).</p>
          <AlterarPagamento key={subscription.id} subscriptionId={subscription.id} onChanged={()=>void load(true)} onAvailability={setPaymentPanelEnabled} onInvoiceSwitch={setInvoiceSwitch} />
          {availability.enabled && availability.is_pix && !invoiceSwitch ? <div className="rounded-xl border border-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">PIX mensal</h3>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={checking || submitting} onClick={() => void load()} className="rounded-lg border border-border px-3 py-2 font-medium disabled:opacity-50">{checking ? "Consultando..." : "Atualizar pagamento"}</button>
                {subscription.status === "PENDING" && pix?.can_cancel === true && (
                  <button type="button" disabled={checking || submitting || !loaded} onClick={() => void cancelPixCheckout()} className="rounded-lg border border-red-200 px-3 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">Cancelar contratação</button>
                )}
              </div>
            </div>
            {pix ? <>
              <p>Valor: <strong>{currency(pix.amount)}</strong> · Vencimento: {formatDue(pix.due_date)}</p>
              {pix.status === "PAID" || pix.status === "AWAITING_CONFIRMATION" ? <p role="status">Pagamento identificado. Aguarde a atualização da assinatura e do acesso pelo Serviu.</p>
                : pix.status === "REVIEW" ? <p role="status">Cobrança em revisão. Não efetue outro pagamento. {pix.can_cancel ? "Você pode concluir o cancelamento da contratação." : "Atualize ou consulte o suporte."}</p>
                : pix.qr_code && ["PENDING","OVERDUE"].includes(pix.status) ? <div className="space-y-3">
                  <p>{pix.status === "OVERDUE" ? "Mensalidade vencida" : "Aguardando pagamento"}. Abra seu aplicativo bancário para pagar.</p>
                  {/^[A-Za-z0-9+/=\s]+$/.test(pix.qr_code.encoded_image) && <Image unoptimized src={`data:image/png;base64,${pix.qr_code.encoded_image}`} alt="QR Code PIX da cobrança atual" width={224} height={224} className="mx-auto rounded-lg bg-white p-2" />}
                  <label className="block font-medium" htmlFor="pix-copia-cola">PIX copia e cola</label>
                  <textarea id="pix-copia-cola" readOnly rows={3} value={pix.qr_code.payload} onFocus={e=>e.currentTarget.select()} className="w-full rounded-lg border border-border bg-background p-3 text-xs break-all" />
                  <button type="button" onClick={()=>void copyPix()} className="rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground">{copied ? "Código copiado" : "Copiar código PIX"}</button>
                  {pix.qr_code.expiration_date && <p className="text-xs text-muted-foreground">Validade informada pelo Asaas: {pix.qr_code.expiration_date}</p>}
                  <p className="text-xs text-muted-foreground">A confirmação é automática. Não é necessário gerar outro PIX.</p>
                </div> : <p>QR Code indisponível. Atualize a cobrança.</p>}
            </> : <p className="text-muted-foreground">{checking ? "Consultando cobrança atual..." : availability.has_current_payment ? "Não foi possível apresentar a cobrança atual. Atualize ou consulte o suporte." : subscription.status === "ACTIVE" ? "Nenhuma cobrança PIX da competência atual disponível no momento. As mensalidades são programadas para emissão dez dias antes do vencimento." : "Cobrança ainda indisponível. Atualize ou fale com o suporte."}</p>}
          </div> : !paymentPanelEnabled && <p className="text-muted-foreground">Para alterar uma assinatura já contratada, use o suporte. Cancelar checkout é diferente de cancelar assinatura.</p>}
        </div>
        : pending ? <div className="mt-4 space-y-3 text-sm">
          <p>Você tem um <strong>checkout aguardando pagamento</strong>. Pode continuar ou cancelá-lo para escolher outro plano.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={submitting || !loaded || checking} onClick={() => { try {openAsaasCheckout(pending.checkout_url);} catch(e) {setError(e instanceof Error ? e.message : "Link inválido");} }} className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">Continuar pagamento</button>
            <button type="button" disabled={submitting || !loaded || checking} onClick={() => void cancelCheckout()} className="rounded-lg border border-border px-5 py-3 font-semibold disabled:opacity-50">{submitting ? "Cancelando..." : "Cancelar checkout"}</button>
          </div>
        </div> : <div className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">Escolha seu plano mensal e depois a forma de pagamento.</p>
          {plans.length === 0 ? <p className="text-sm">Nenhum plano ativo disponível no momento.</p> : <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Escolha seu plano">
              {plans.map(p => (
                <button key={p.id} type="button" role="radio" aria-checked={planId === p.id}
                  disabled={submitting || checking || !loaded} onClick={() => { if (p.id !== planId) { setPlanId(p.id); setMethod(""); } }}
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
            {selectedPlan && (
              <div className="space-y-4 rounded-xl border border-border p-4 sm:p-5">
                <p className="text-sm text-muted-foreground">Plano selecionado: <strong>{selectedPlan.name}</strong> — {currency(selectedPlan.monthly_price)}/mês</p>
                <fieldset disabled={submitting || checking || !loaded} className="grid gap-3 sm:grid-cols-2">
                  <legend className="mb-2 text-sm font-semibold">Escolha a forma de pagamento</legend>
                  <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${method === "CARD" ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
                    <input type="radio" name="payment-method" value="CARD" required checked={method === "CARD"} onChange={()=>setMethod("CARD")} />
                    <span><strong className="block">Cartão de crédito</strong><span className="text-sm text-muted-foreground">Cobrança automática mensal.</span></span>
                  </label>
                  {availability.enabled && (
                    <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${method === "PIX" ? "border-primary ring-2 ring-primary/20" : "border-border"}`}>
                      <input type="radio" name="payment-method" value="PIX" required checked={method === "PIX"} onChange={()=>setMethod("PIX")} />
                      <span><strong className="block">PIX mensal</strong><span className="text-sm text-muted-foreground">Pague a cada mês por QR Code ou copia e cola.</span></span>
                    </label>
                  )}
                </fieldset>
                <button type="button"
                  disabled={!selectedPlan || !method || (method === "PIX" && !availability.enabled) || submitting || checking || !loaded}
                  onClick={() => { if(method === "PIX" && availability.enabled) void startPix(); else if(method === "CARD") void startCheckout(); }}
                  className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-50">
                  {submitting ? "Preparando pagamento..." : method === "PIX" ? "Gerar PIX" : method === "CARD" ? "Continuar para o cartão" : "Continuar"}
                </button>
              </div>
            )}
          </>}
        </div>}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error} <button type="button" className="underline" onClick={() => void load()}>Atualizar</button></p>}
    </section>
  );
}
