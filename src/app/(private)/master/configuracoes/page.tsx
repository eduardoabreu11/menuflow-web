"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, Save, UserRound } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useFeedback } from "@/context/FeedbackContext";
import { changePassword, updateMe } from "@/services/authService";
import { EmailVerification } from "../_components/masterEmailAccess";

function PasswordField({ label, field, disabled }: {
  label: string;
  field: "current_password" | "new_password" | "confirm_password";
  disabled: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="sv-master-field">
      <label htmlFor={field}>{label}</label>
      <div className="relative">
        <Input id={field} name={field} type={visible ? "text" : "password"}
          autoComplete={field === "current_password" ? "current-password" : "new-password"}
          minLength={field === "current_password" ? 1 : 6} maxLength={100}
          className="pr-12" disabled={disabled} required />
        <button type="button" className="sv-master-visibility"
          aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLowerCase()}`}
          aria-controls={field} disabled={disabled} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function MasterSettings() {
  const { user, refreshUser } = useAuth();
  const feedback = useFeedback();
  const [pending, setPending] = useState<"name" | "password" | "email" | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const name = draft ?? user?.name ?? "";

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !user) return;
    const value = name.trim();
    if (value.length < 3 || value.length > 100) {
      feedback.warning("Confira o nome", "Use de 3 a 100 caracteres.");
      return;
    }
    if (value === user.name) return;
    setPending("name");
    try {
      await updateMe({ name: value });
      try {
        await refreshUser();
        setDraft(null);
        feedback.success("Nome atualizado", "O novo nome aparece no topo do painel.");
      } catch {
        feedback.warning("Nome salvo", "Recarregue a página para atualizar o nome no painel.");
      }
    } catch (error) {
      feedback.reportError(error, "salvar o nome");
    } finally {
      setPending(null);
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !user) return;
    const form = new FormData(event.currentTarget);
    const current_password = String(form.get("current_password") ?? "");
    const new_password = String(form.get("new_password") ?? "");
    const confirm_password = String(form.get("confirm_password") ?? "");
    if (new_password !== confirm_password) {
      feedback.warning("As senhas não coincidem", "Digite a mesma nova senha nos dois campos.");
      return;
    }
    if (new_password === current_password) {
      feedback.warning("Escolha outra senha", "A nova senha deve ser diferente da atual.");
      return;
    }
    setPending("password");
    try {
      await changePassword({ current_password, new_password, confirm_password });
      setResetKey((key) => key + 1);
      feedback.success("Senha atualizada", "Use a nova senha no próximo acesso.");
    } catch (error) {
      feedback.reportError(error, "atualizar a senha");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <PageHeader title="Configurações" description="Gerencie sua conta de administrador." />
      <div className="sv-master-settings">
        <section className="sv-surface sv-master-form" aria-label="Perfil">
          <form className="grid min-w-0 gap-5" onSubmit={saveName}>
            <h2 className="sv-section-title"><UserRound size={20} /> Perfil</h2>
            <div className="sv-master-field">
              <label htmlFor="master-name">Nome</label>
              <Input id="master-name" name="name" autoComplete="name" required minLength={3}
                maxLength={100} disabled={!!pending || !user} value={name}
                onChange={(event) => setDraft(event.target.value)} />
            </div>
            <div className="sv-master-field">
              <span>E-mail da conta</span>
              <p className="break-words font-normal">{user?.email || "Não disponível"}</p>
            </div>
            <Button className="justify-self-start" type="submit" disabled={!!pending || !user || name.trim() === user.name}>
              <Save size={16} /> {pending === "name" ? "Salvando…" : "Salvar nome"}
            </Button>
          </form>
          {user?.role === "MASTER" && (
            <EmailVerification key={user.id + ":" + user.email} account={user}
              busy={!!pending} onBusy={(value) => setPending(value ? "email" : null)} />
          )}
        </section>
        <form key={resetKey} className="sv-surface sv-master-form" onSubmit={savePassword}>
          <h2 className="sv-section-title"><KeyRound size={20} /> Segurança</h2>
          <PasswordField label="Senha atual" field="current_password" disabled={!!pending || !user} />
          <PasswordField label="Nova senha" field="new_password" disabled={!!pending || !user} />
          <PasswordField label="Confirmar nova senha" field="confirm_password" disabled={!!pending || !user} />
          <p className="sv-caption">Use de 6 a 100 caracteres.</p>
          <div className="sv-page-actions">
            <Button type="submit" disabled={!!pending || !user}>
              {pending === "password" ? "Atualizando…" : "Atualizar senha"}
            </Button>
            <Link className="font-medium text-primary hover:underline" href="/admin/esqueci-senha">
              Esqueci minha senha
            </Link>
          </div>
        </form>
      </div>
    </>
  );
}
