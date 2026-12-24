"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CreditCard, ExternalLink, RefreshCw, Receipt } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SkeletonLines } from "@/components/LoadingState";
import { apiFetch, getApiErrorMessage } from "@/services/api";

type BillingPayment = {
  id: string;
  entry_type?: "CHECKOUT" | "RECURRING" | "PIX_INITIAL" | "PIX_MONTHLY";
  restaurant_id: string;
  restaurant_name: string;
  subscription_id: string;
  amount: string | number;
  due_date: string;
  status: string;
  gateway_status: string | null;
  paid_at: string | null;
  payment_url: string | null;
};

type BillingResponse = { total: number; payments: BillingPayment[] };

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function formatDate(value: string | null): string {
  if (!value) return "—";
  // Datas de vencimento são DATE, não instantes em UTC.
  const datePart = value.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("pt-BR");
}

function statusInfo(payment: BillingPayment) {
  const status = payment.status.toUpperCase();
  const gateway = (payment.gateway_status || "").toUpperCase();
  // Keep refunds visible as financial movements, distinct from unpaid cancellations.
  if ([status, gateway].includes("REFUNDED")) return {label:"Estornado",style:"bg-slate-100 text-slate-600"};
  if ([status, gateway].includes("PARTIALLY_REFUNDED")) return {label:"Estorno parcial",style:"bg-slate-100 text-slate-600"};
  if ([status, gateway].some((value) => ["REFUND_REQUESTED","REFUND_IN_PROGRESS"].includes(value))) return {label:"Em revisão",style:"bg-amber-100 text-amber-700"};
  if (payment.entry_type === "PIX_INITIAL" || payment.entry_type === "PIX_MONTHLY") {
    if (["REFUNDED","REFUND_REQUESTED","REFUND_IN_PROGRESS","CHARGEBACK_REQUESTED","CHARGEBACK_DISPUTE","AWAITING_CHARGEBACK_REVERSAL"].includes(gateway)) return {label:"Em revisão",style:"bg-amber-100 text-amber-700"};
    if (status === "PAID") return {label:"Pago",style:"bg-emerald-100 text-emerald-700"};
    if (status === "CANCELED" || gateway === "DELETED") return {label:"Cancelado",style:"bg-slate-100 text-slate-600"};
    if (["CONFIRMED","RECEIVED"].includes(gateway)) return {label:"Em confirmação",style:"bg-amber-100 text-amber-700"};
    if (status === "OVERDUE" || gateway === "OVERDUE") return {label:"Vencido",style:"bg-red-100 text-red-700"};
    return {label:"Pendente",style:"bg-amber-100 text-amber-700"};
  }
  if (["PAID", "CONFIRMED", "RECEIVED"].includes(status) || ["RECEIVED", "CONFIRMED"].includes(gateway)) {
    return { label: "Pago", style: "bg-emerald-100 text-emerald-700" };
  }
  if (["CANCELED", "CANCELLED", "REFUNDED", "REFUND_REQUESTED"].includes(status) || ["DELETED", "REFUNDED"].includes(gateway)) {
    return { label: "Cancelado", style: "bg-slate-100 text-slate-600" };
  }
  if (status === "OVERDUE" || gateway === "OVERDUE") {
    return { label: "Vencido", style: "bg-red-100 text-red-700" };
  }
  return { label: "Pendente", style: "bg-amber-100 text-amber-700" };
}

export default function HistoricoFinanceiro({ onSummaryChange, refreshKey }: { refreshKey: string; onSummaryChange?: (summary: { total: number; paid: number; pending: number } | null) => void }) {
  const { viewCache } = useAuth();
  const [payments, setPayments] = useState<BillingPayment[]>(() => (viewCache.get("billing:history") as BillingPayment[] | undefined) ?? []);
  const [hasData, setHasData] = useState(() => viewCache.has("billing:history"));
  const generation=useRef(0);
  const [loading, setLoading] = useState(true);
  const [verifiedKey,setVerifiedKey]=useState<string|null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const request=++generation.current;
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/billing/my-payments", {method:"GET",cache:"no-store"});
      if (!response.ok) {
        throw new Error(await getApiErrorMessage(response, "Não foi possível carregar o histórico de pagamentos"));
      }
      const result: BillingResponse = await response.json();
      const nextPayments = Array.isArray(result.payments) ? result.payments : [];
      if(request!==generation.current) return;
      setPayments(nextPayments); setHasData(true); setVerifiedKey(refreshKey);
      viewCache.set("billing:history",nextPayments.map(payment=>({...payment,payment_url:null})));
      onSummaryChange?.({
        total: nextPayments.length,
        paid: nextPayments.filter((payment) => statusInfo(payment).label === "Pago").length,
        pending: nextPayments.filter((payment) => ["Pendente", "Vencido", "Em confirmação", "Em revisão"].includes(statusInfo(payment).label)).length,
      });
    } catch (cause) {
      if(request!==generation.current) return;
      viewCache.delete("billing:history"); setHasData(false); setPayments([]);
      setError(cause instanceof Error ? cause.message : "Falha ao consultar pagamentos.");
      onSummaryChange?.(null);
    } finally {
      if(request===generation.current) setLoading(false);
    }
  }, [onSummaryChange, viewCache, refreshKey]);

  useEffect(() => { void load(); return () => { generation.current++; }; }, [load,refreshKey]);

  const summary = useMemo(() => ({
    paid: payments.filter((payment) => statusInfo(payment).label === "Pago").length,
    pending: payments.filter((payment) => ["Pendente", "Vencido", "Em confirmação", "Em revisão"].includes(statusInfo(payment).label)).length,
  }), [payments]);

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:mt-8 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Receipt size={20} className="text-primary" /> Histórico financeiro
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Contratações e mensalidades registradas pelo Serviu.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Atualizar
        </button>
      </div>

      {loading && hasData && <p role="status" className="mb-3 text-xs text-muted-foreground">Atualizando histórico...</p>}
      {hasData && !error && payments.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span className="rounded-lg bg-muted px-3 py-2">{payments.length} registro(s)</span>
          <span className="rounded-lg bg-muted px-3 py-2">{summary.paid} paga(s)</span>
          <span className="rounded-lg bg-muted px-3 py-2">{summary.pending} pendente(s) ou vencida(s)</span>
        </div>
      )}

      {loading && (!hasData || payments.length === 0) ? (
        <SkeletonLines label="Carregando histórico financeiro" />
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : payments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <CreditCard size={30} className="mx-auto mb-3 text-muted-foreground" />
          <p className="font-medium">Nenhum registro financeiro encontrado</p>
          <p className="mt-1 text-sm text-muted-foreground">Contratações confirmadas e cobranças vinculadas à sua conta aparecerão aqui.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => {
            const status = statusInfo(payment);
            const amount = Number(payment.amount);
            const isPix = payment.entry_type === "PIX_INITIAL" || payment.entry_type === "PIX_MONTHLY";
            const validLink = !loading && verifiedKey===refreshKey && !isPix && payment.payment_url && /^https:\/\//i.test(payment.payment_url) ? payment.payment_url : null;
            return (
              <div key={payment.id} className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{Number.isFinite(amount) ? money.format(amount) : "Valor indisponível"}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.style}`}>{status.label}</span>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">{payment.entry_type === "CHECKOUT" ? "Contratação inicial" : payment.entry_type === "PIX_INITIAL" ? "Contratação PIX" : payment.entry_type === "PIX_MONTHLY" ? "Mensalidade PIX" : "Mensalidade"}</span>
                  </div>
                  {status.label === "Pendente" && payment.due_date?.slice(0,10) < new Date().toLocaleDateString("en-CA") && (
                    <p className="text-xs text-amber-700">Vencimento anterior a hoje; status registrado ainda pendente. Confira a cobrança no Asaas.</p>
                  )}
                  <p className="truncate text-sm text-muted-foreground">{payment.restaurant_name || "Restaurante"}</p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays size={13} /> {payment.entry_type === "CHECKOUT" ? `Checkout confirmado: ${formatDate(payment.paid_at)}` : `Vencimento: ${formatDate(payment.due_date)}${payment.paid_at ? ` · Pagamento: ${formatDate(payment.paid_at)}` : ""}`}</p>
                </div>
                {validLink && (
                  <a href={validLink} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
                    <ExternalLink size={15} /> Ver cobrança
                  </a>
                )}
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">Exibindo até 100 registros recentes. O cartão inicial é confirmado pelo checkout; os pagamentos PIX acompanham o status registrado pelo Serviu. Para pagar PIX, consulte a cobrança atual acima.</p>
        </div>
      )}
    </section>
  );
}
