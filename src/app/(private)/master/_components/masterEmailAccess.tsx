"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LogOut, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useLogout } from "@/hooks/useLogout";
import { confirmEmailVerification, requestEmailVerification, type AuthUser } from "@/services/authService";

export function EmailVerification({ account, busy, onBusy, onConfirmed }: {
  account: AuthUser;
  busy: boolean;
  onBusy: (value: boolean) => void;
  onConfirmed?: () => void;
}) {
  const { refreshUser } = useAuth();
  const feedback = useFeedback();
  const [requested, setRequested] = useState(false);
  const [code, setCode] = useState("");
  const [action, setAction] = useState<"send" | "confirm" | null>(null);
  const [needsReload, setNeedsReload] = useState(false);
  const verified = account.email_verified === true;
  const available = !!account.email && account.email_verified === false;
  const locked = busy || !!action;

  async function verify(step: "send" | "confirm") {
    if (!available || locked || needsReload) return;
    if (step === "confirm" && (!requested || !/^\d{6}$/.test(code))) {
      feedback.warning("Código incompleto", "Digite os 6 números do código que você recebeu.");
      return;
    }
    onBusy(true);
    setAction(step);
    try {
      if (step === "send") {
        const result = await requestEmailVerification();
        if (result.message === "Este e-mail já está verificado") {
          setNeedsReload(true);
          await refreshUser();
          onConfirmed?.();
          return;
        }
        setCode("");
        setRequested(true);
        feedback.info("Código enviado", "Confira a caixa de entrada e o spam. O código vale por 10 minutos.");
        return;
      }
      const { user } = await confirmEmailVerification(code);
      setCode("");
      setRequested(false);
      setNeedsReload(true);
      if (user?.email_verified !== true || user.id !== account.id || user.email !== account.email) {
        feedback.warning("Confira o status", "Recarregue a página para conferir a verificação do e-mail.");
        return;
      }
      try {
        await refreshUser();
        onConfirmed?.();
        feedback.success("E-mail verificado", "O e-mail da sua conta foi confirmado.");
      } catch {
        feedback.warning("E-mail verificado", "Recarregue a página para atualizar o status.");
      }
    } catch (error) {
      feedback.reportError(error, step === "send" ? "enviar o código" : "confirmar o e-mail");
    } finally {
      setAction(null);
      onBusy(false);
    }
  }

  return (
    <form className="sv-master-field border-t pt-5" onSubmit={(event) => {
      event.preventDefault();
      if (requested) void verify("confirm");
    }}>
      <div className="flex flex-wrap items-center gap-2">
        <span>Verificação do e-mail</span>
        <span role="status" className={`rounded-full px-3 py-1 sv-caption ${verified
          ? "sv-master-tone-ok" : available && !needsReload ? "sv-master-tone-warning" : "sv-master-tone-neutral"}`}>
          {verified ? "Verificado" : needsReload ? "Recarregue a página" : available ? "Não verificado" : "Indisponível"}
        </span>
      </div>
      {available && !needsReload && (
        <>
          {requested && (
            <>
              <label htmlFor="master-email-code">Código de verificação</label>
              <Input id="master-email-code" inputMode="numeric" autoComplete="one-time-code"
                maxLength={6} value={code} disabled={locked} required
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
              <p className="sv-caption">Use o último código recebido. Aguarde 60 segundos para reenviar.</p>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {requested && (
              <Button type="submit" disabled={locked || code.length !== 6}>
                {action === "confirm" ? "Confirmando…" : "Confirmar e-mail"}
              </Button>
            )}
            <Button type="button" variant="outline" disabled={locked} onClick={() => void verify("send")}>
              {action === "send" ? "Enviando…" : requested ? "Reenviar código" : "Enviar código"}
            </Button>
            {requested && (
              <Button type="button" variant="ghost" disabled={locked} onClick={() => {
                setCode("");
                setRequested(false);
              }}>Cancelar</Button>
            )}
          </div>
        </>
      )}
    </form>
  );
}

export function MasterEmailAccess({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const { handleLogout, loading } = useLogout();
  const [busy, setBusy] = useState(false);

  if (!user || user.role !== "MASTER") return null;
  if (user.email_verified === true) return children;

  return (
    <main className="sv-panel sv-master grid place-items-center bg-background p-4">
      <section className="sv-surface sv-master-form w-full max-w-md" aria-labelledby="master-access-title">
        <div className="sv-master-summary-icon"><MailCheck size={22} aria-hidden="true" /></div>
        <div>
          <h1 id="master-access-title" className="sv-page-title">Verifique seu e-mail</h1>
          <p className="sv-page-description">Confirme o e-mail da sua conta para acessar o painel Master.</p>
        </div>
        <div className="sv-master-field">
          <span>E-mail da conta</span>
          <p className="break-words font-normal">{user.email || "Não disponível"}</p>
        </div>
        <EmailVerification key={user.id + ":" + user.email} account={user} busy={loading || busy}
          onBusy={setBusy} onConfirmed={() => router.replace("/master")} />
        {(!user.email || typeof user.email_verified !== "boolean") && (
          <p className="sv-caption">Não foi possível consultar a verificação. Recarregue a página.</p>
        )}
        <Button type="button" variant="outline" disabled={busy || loading} onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" /> {loading ? "Saindo…" : "Sair"}
        </Button>
      </section>
    </main>
  );
}
